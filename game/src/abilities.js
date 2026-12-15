// abilities.js — damage formula, forecasts, legal targets, ability resolution.
import { TERRAIN, clamp, dist } from './config.js';
import { ABILITIES } from './data.js';
import { aoeTiles, coverBonus, elevationAt, flankingAllies, hasLineOfSight, tilesInRange, unitAt } from './world.js';
import { applyStatus, cleanseStatuses, createSentry, dealDamage, healUnit } from './units.js';

export const abilityById = (id) => ABILITIES[id];
export function isMagic(unit, ability) {
  if (ability) return ability.stat === 'mag';
  return unit.mag > unit.atk + 3;
}
export function attackRangeFor(grid, unit, ability) {
  const [lo, hi] = ability ? ability.range : unit.range;
  const ranged = hi > 1;
  const heightBonus = ranged && elevationAt(grid, unit.x, unit.y) > 0 ? 1 : 0;
  return [lo, hi + heightBonus];
}
// The one damage formula every forecast and hit uses — what you see is what you get.
export function forecastAttack(grid, units, attacker, defender, ability = null) {
  const magic = isMagic(attacker, ability);
  const power = ability ? ability.power : 0;
  let atkStat = magic ? attacker.mag : attacker.atk;
  if (attacker.statuses.blessed) atkStat += 3;
  if (attacker.statuses.weakened) atkStat -= 3;
  const cover = coverBonus(grid, defender.x, defender.y);
  const heightDiff = elevationAt(grid, attacker.x, attacker.y) - elevationAt(grid, defender.x, defender.y);
  const flank = flankingAllies(units, attacker, defender);
  let dmg = atkStat + power - (magic ? defender.res : defender.def) - cover.def;
  dmg += flank * 2 + Math.max(0, heightDiff) * 2;
  if (defender.statuses.marked) dmg += 3;
  if (ability && grid[attacker.y][attacker.x] === 'crystal') dmg += 3;
  dmg = Math.max(1, Math.round(dmg));
  let hit = 92 + (attacker.spd - defender.spd) - cover.evade + heightDiff * 8;
  if (attacker.statuses.blessed) hit += 15;
  if (defender.flying && !magic && (ability ? ability.range[1] : attacker.range[1]) <= 1) hit -= 10;
  hit = clamp(Math.round(hit), 35, 100);
  const crit = clamp(8 + Math.max(0, attacker.spd - defender.spd) + flank * 4, 0, 45);
  return { dmg, hit, crit, flank, heightDiff, coverDef: cover.def, coverEvade: cover.evade,
    magic, kills: dmg >= defender.hp + defender.shield };
}
export function canCounter(grid, units, defender, attacker) {
  if (defender.hp <= 0 || defender.statuses.stun) return false;
  const [lo, hi] = attackRangeFor(grid, defender, null);
  const d = dist(defender.x, defender.y, attacker.x, attacker.y);
  return d >= lo && d <= hi && hasLineOfSight(grid, defender.x, defender.y, attacker.x, attacker.y);
}
export function legalTargetTiles(grid, units, unit, ability) {
  const [lo, hi] = attackRangeFor(grid, unit, ability);
  return tilesInRange(unit.x, unit.y, lo, hi).filter(t => {
    if (!hasLineOfSight(grid, unit.x, unit.y, t.x, t.y)) return false;
    const occupant = unitAt(units, t.x, t.y);
    if (ability.type === 'heal' || ability.type === 'buff')
      return occupant && occupant.side === unit.side || (ability.radius > 0 && !occupant);
    if (ability.type === 'summon') return !occupant && TERRAIN[grid[t.y][t.x]].passable;
    if (ability.type === 'dash') return !occupant && TERRAIN[grid[t.y][t.x]].passable;
    if (ability.type === 'aoe') return true;
    return occupant && occupant.side !== unit.side;
  });
}
export function basicAttackTargets(grid, units, unit) {
  const [lo, hi] = attackRangeFor(grid, unit, null);
  return tilesInRange(unit.x, unit.y, lo, hi).filter(t => {
    const occupant = unitAt(units, t.x, t.y);
    return occupant && occupant.side !== unit.side &&
      hasLineOfSight(grid, unit.x, unit.y, t.x, t.y);
  });
}
// ctx: {grid, units, rng, floater(x,y,text,color), burst(x,y,color,n), log(text), sound(name)}
export function strikeTarget(ctx, attacker, defender, ability = null, powerScale = 1) {
  const fc = forecastAttack(ctx.grid, ctx.units, attacker, defender, ability);
  const roll = ctx.rng() * 100;
  if (roll > fc.hit) {
    ctx.floater(defender.x, defender.y, 'MISS', '#b8c4d8');
    ctx.log(`${attacker.name} misses ${defender.name} (${fc.hit}% to hit).`);
    ctx.sound('miss');
    return { hit: false, died: false, dmg: 0 };
  }
  const crit = ctx.rng() * 100 < fc.crit;
  const dmg = Math.round(fc.dmg * powerScale * (crit ? 1.6 : 1));
  const result = dealDamage(defender, dmg);
  ctx.floater(defender.x, defender.y, (crit ? 'CRIT ' : '') + '-' + (result.lost + result.absorbed),
    crit ? '#ffe95e' : (defender.side === 'hero' ? '#ff8a9a' : '#ffffff'));
  ctx.burst(defender.x, defender.y, ability ? ability.color : attacker.accent, crit ? 22 : 12);
  ctx.sound(crit ? 'crit' : 'hit');
  ctx.log(`${attacker.name} hits ${defender.name} for ${result.lost + result.absorbed}${crit ? ' (critical!)' : ''}` +
    `${result.absorbed ? ` (${result.absorbed} absorbed by Aegis)` : ''}.`);
  if (result.died) {
    ctx.log(`${defender.name} falls!`);
    ctx.burst(defender.x, defender.y, '#ffffff', 30);
    ctx.sound('death');
  }
  return { hit: true, died: result.died, dmg: result.lost + result.absorbed, crit };
}
export function resolveBasicAttack(ctx, attacker, defender) {
  attacker.lunge = 1;
  const result = strikeTarget(ctx, attacker, defender, null);
  if (defender.hp > 0 && attacker.hp > 0 && canCounter(ctx.grid, ctx.units, defender, attacker)) {
    ctx.log(`${defender.name} counterattacks!`);
    strikeTarget(ctx, defender, attacker, null, 0.75);
  }
  return result;
}
export function resolveAbility(ctx, unit, ability, tx, ty) {
  unit.lunge = 1;
  ctx.log(`${unit.name} uses ${ability.name}!`);
  ctx.sound('ability');
  const kills = [];
  const hurt = (target, scale = 1) => {
    const r = strikeTarget(ctx, unit, target, ability, scale);
    if (r.hit && ability.status && target.hp > 0) {
      applyStatus(target, ability.status, ability.statusTurns);
      ctx.floater(target.x, target.y, ability.status.toUpperCase(), ability.color);
    }
    if (r.died) kills.push(target);
    return r;
  };
  if (ability.type === 'damage' || ability.type === 'drain') {
    const target = unitAt(ctx.units, tx, ty);
    if (target) {
      const r = hurt(target);
      if (ability.id === 'chainLightning') {
        const chained = ctx.units.find(u => u.hp > 0 && u.side !== unit.side && u !== target &&
          dist(u.x, u.y, target.x, target.y) === 1);
        if (chained) { ctx.log(`Lightning chains to ${chained.name}!`); hurt(chained, 0.5); }
      }
      if (ability.type === 'drain' && r.hit) {
        const healed = healUnit(unit, Math.ceil(r.dmg / 2));
        if (healed) ctx.floater(unit.x, unit.y, '+' + healed, '#8affc1');
      }
    }
  } else if (ability.type === 'aoe' || ability.type === 'debuff' && ability.radius > 0) {
    for (const t of aoeTiles(tx, ty, ability.radius)) {
      ctx.burst(t.x, t.y, ability.color, 8);
      const target = unitAt(ctx.units, t.x, t.y);
      if (target && target.side !== unit.side) hurt(target);
    }
  } else if (ability.type === 'debuff') {
    const target = unitAt(ctx.units, tx, ty);
    if (target) {
      if (ability.power > 0) hurt(target);
      else {
        applyStatus(target, ability.status, ability.statusTurns);
        ctx.floater(target.x, target.y, ability.status.toUpperCase(), ability.color);
        ctx.burst(target.x, target.y, ability.color, 14);
      }
    }
  } else if (ability.type === 'heal') {
    const targets = ability.radius > 0
      ? aoeTiles(tx, ty, ability.radius).map(t => unitAt(ctx.units, t.x, t.y))
          .filter(u => u && u.side === unit.side)
      : [unitAt(ctx.units, tx, ty)].filter(Boolean);
    for (const target of targets) {
      const healed = healUnit(target, ability.power + Math.floor(unit.mag / 2));
      ctx.floater(target.x, target.y, '+' + healed, '#8affc1');
      ctx.burst(target.x, target.y, '#8affc1', 12);
      if (ability.id === 'cleansingRain') cleanseStatuses(target, ['poison', 'burn']);
      if (ability.status) applyStatus(target, ability.status, ability.statusTurns);
      ctx.log(`${unit.name} mends ${target.name} for ${healed}.`);
    }
    ctx.sound('heal');
  } else if (ability.type === 'buff') {
    const targets = ability.radius > 0
      ? aoeTiles(tx, ty, ability.radius).map(t => unitAt(ctx.units, t.x, t.y))
          .filter(u => u && u.side === unit.side)
      : [unitAt(ctx.units, tx, ty) || unit];
    for (const target of targets) {
      if (ability.status === 'shield') {
        target.shield += ability.power;
        ctx.floater(target.x, target.y, 'AEGIS ' + target.shield, '#6ee7ff');
      } else if (ability.status) {
        applyStatus(target, ability.status, ability.statusTurns);
        ctx.floater(target.x, target.y, ability.status.toUpperCase(), ability.color);
      }
      if (ability.id === 'overcharge') applyStatus(target, 'blessed', 2);
      ctx.burst(target.x, target.y, ability.color, 10);
    }
    ctx.sound('buff');
  } else if (ability.type === 'summon') {
    const sentry = createSentry(unit, tx, ty);
    ctx.units.push(sentry);
    ctx.burst(tx, ty, '#ffe9a3', 24);
    ctx.log(`A Clockwork Sentry unfolds at ${unit.name}'s command.`);
    ctx.sound('summon');
  } else if (ability.type === 'dash') {
    unit.x = tx; unit.y = ty; unit.dispX = tx; unit.dispY = ty; unit.hasMoved = true;
    ctx.burst(tx, ty, ability.color, 20);
    for (const foe of ctx.units.filter(u => u.hp > 0 && u.side !== unit.side &&
        dist(u.x, u.y, tx, ty) === 1)) hurt(foe);
  }
  if (ability.cooldown > 0) unit.cooldowns[ability.id] = ability.cooldown + 1;
  return { kills };
}
export function abilityReady(unit, ability) {
  return !unit.cooldowns[ability.id];
}
export function describeForecast(attacker, defender, fc) {
  return `${attacker.name} → ${defender.name}: ${fc.dmg} dmg · ${fc.hit}% hit · ${fc.crit}% crit` +
    (fc.flank ? ` · flank ×${fc.flank}` : '') + (fc.kills ? ' · LETHAL' : '');
}
