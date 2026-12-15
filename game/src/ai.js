// ai.js — enemy planning: target scoring, positioning, retreats, heals, boss phases.
import { dist, key } from './config.js';
import { forecastAttack, attackRangeFor } from './abilities.js';
import { computeMoveRange, coverBonus, effectiveMove, elevationAt, tilesInRange, unitAt } from './world.js';

// How much an enemy wants to hit this hero: kills first, then the wounded,
// the marked, healers and mages, minus anyone behind heavy cover.
export function scoreTarget(grid, units, enemy, hero, fromX, fromY) {
  const ghost = { ...enemy, x: fromX, y: fromY };
  const fc = forecastAttack(grid, units, ghost, hero, null);
  let score = fc.dmg * (fc.hit / 100) * 2;
  if (fc.kills) score += 120;
  score += (1 - hero.hp / hero.maxHp) * 30;
  if (hero.statuses.marked) score += 18;
  if (hero.title.includes('Oracle') || hero.title.includes('Druid')) score += 16;
  if (hero.mag >= 13) score += 10;
  if (hero.shield > 0) score -= 8;
  score -= coverBonus(grid, hero.x, hero.y).def * 2;
  return { score, forecast: fc };
}
export function wantsToRetreat(enemy) {
  const ranged = enemy.range[1] > 1;
  return (ranged || enemy.healer) && enemy.hp <= enemy.maxHp * 0.35;
}
export function bestRetreatTile(grid, units, enemy, moveTiles) {
  const heroes = units.filter(u => u.hp > 0 && u.side === 'hero');
  let best = { x: enemy.x, y: enemy.y }, bestScore = -Infinity;
  for (const entry of moveTiles.values()) {
    const nearest = Math.min(...heroes.map(h => dist(entry.x, entry.y, h.x, h.y)), 99);
    const cover = coverBonus(grid, entry.x, entry.y);
    const score = nearest * 6 + cover.def * 3 + cover.evade / 5 + elevationAt(grid, entry.x, entry.y) * 2;
    if (score > bestScore) { bestScore = score; best = entry; }
  }
  return best;
}
// One enemy's whole turn as a plan: optional move, then attack / special / heal / wait.
export function planEnemyTurn(grid, units, enemy) {
  if (enemy.statuses.stun) return { type: 'stunned' };
  const heroes = units.filter(u => u.hp > 0 && u.side === 'hero');
  if (!heroes.length) return { type: 'wait' };
  const moveTiles = computeMoveRange(grid, units, enemy, effectiveMove(enemy));
  // Healers mend the most wounded ally in reach before anything else.
  if (enemy.healer) {
    const wounded = units.filter(u => u.hp > 0 && u.side === 'enemy' && u !== enemy &&
      u.hp <= u.maxHp * 0.55).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded) {
      for (const entry of moveTiles.values()) {
        if (dist(entry.x, entry.y, wounded.x, wounded.y) <= 3)
          return { type: 'heal', moveTo: entry, target: wounded, amount: 14 };
      }
    }
  }
  // Search every reachable tile × every hero in range for the best strike.
  let best = null;
  for (const entry of moveTiles.values()) {
    const [lo, hi] = attackRangeFor(grid, { ...enemy, x: entry.x, y: entry.y }, null);
    for (const hero of heroes) {
      const d = dist(entry.x, entry.y, hero.x, hero.y);
      if (d < lo || d > hi) continue;
      const { score } = scoreTarget(grid, units, enemy, hero, entry.x, entry.y);
      const cover = coverBonus(grid, entry.x, entry.y);
      const total = score + cover.def * 1.5 + elevationAt(grid, entry.x, entry.y) * 3 - entry.cost * 0.4;
      if (!best || total > best.score) best = { score: total, moveTo: entry, target: hero };
    }
  }
  const useSpecial = enemy.special && (enemy.hp <= enemy.maxHp * 0.6 || best && best.score > 55);
  if (best) return { type: useSpecial ? 'special' : 'attack', moveTo: best.moveTo, target: best.target };
  if (wantsToRetreat(enemy))
    return { type: 'retreat', moveTo: bestRetreatTile(grid, units, enemy, moveTiles) };
  // Otherwise advance on the nearest hero, preferring cover and high ground.
  const nearestHero = heroes.slice().sort((a, b) =>
    dist(enemy.x, enemy.y, a.x, a.y) - dist(enemy.x, enemy.y, b.x, b.y))[0];
  let bestTile = { x: enemy.x, y: enemy.y, cost: 0 }, bestScore = -Infinity;
  for (const entry of moveTiles.values()) {
    const cover = coverBonus(grid, entry.x, entry.y);
    const score = -dist(entry.x, entry.y, nearestHero.x, nearestHero.y) * 8 +
      cover.def * 2 + cover.evade / 6 + elevationAt(grid, entry.x, entry.y) * 3;
    if (score > bestScore) { bestScore = score; bestTile = entry; }
  }
  return { type: 'advance', moveTo: bestTile };
}
// Boss phase transitions at 66% / 33%: returns 0, 1 or 2 when a new phase begins.
export function bossPhaseFor(boss) {
  const frac = boss.hp / boss.maxHp;
  return frac <= 0.33 ? 2 : frac <= 0.66 ? 1 : 0;
}
export function bossTelegraphTiles(units, rng) {
  const heroes = units.filter(u => u.hp > 0 && u.side === 'hero');
  const tiles = [];
  const seen = new Set();
  for (const hero of heroes) {
    if (rng() < 0.75) {
      for (const t of tilesInRange(hero.x, hero.y, 0, 0)) {
        const k = key(t.x, t.y);
        if (!seen.has(k)) { seen.add(k); tiles.push({ x: t.x, y: t.y, dmg: 14 }); }
      }
    }
  }
  return tiles;
}
export function sentryTarget(grid, units, sentry) {
  const foes = units.filter(u => u.hp > 0 && u.side !== sentry.side &&
    dist(u.x, u.y, sentry.x, sentry.y) >= sentry.range[0] &&
    dist(u.x, u.y, sentry.x, sentry.y) <= sentry.range[1]);
  if (!foes.length) return null;
  return foes.sort((a, b) => a.hp - b.hp)[0];
}
export { unitAt };
