// world.js — battlefield grid, terrain queries, Dijkstra movement, ranges, AoE shapes.
import { GRID_W, GRID_H, TERRAIN, GLYPH_TO_TERRAIN, inGrid, key, dist } from './config.js';

export function parseMap(rows) {
  const grid = [];
  for (let y = 0; y < GRID_H; y++) {
    const row = [];
    for (let x = 0; x < GRID_W; x++) {
      const glyph = (rows[y] || '')[x] || '.';
      row.push(GLYPH_TO_TERRAIN[glyph] || 'plain');
    }
    grid.push(row);
  }
  return grid;
}
export function generateSkirmishMap(rng, biome) {
  const glyphs = ['.','.','.','.','F','F','H','R','=','%','C'];
  const rows = [];
  for (let y = 0; y < GRID_H; y++) {
    let row = '';
    for (let x = 0; x < GRID_W; x++) {
      if (x === 5 || x === 6) row += (y === 3 || y === 4) ? 'B' : '~';
      else if (x <= 1 || x >= 10) row += rng() < 0.75 ? '.' : glyphs[(rng() * glyphs.length) | 0];
      else row += glyphs[(rng() * glyphs.length) | 0];
    }
    rows.push(row);
  }
  if (biome === 'ember') rows[0] = rows[0].replace(/./g, (c, i) => (i === 5 ? 'L' : c));
  return rows;
}
export const terrainAt = (grid, x, y) => TERRAIN[grid[y][x]];
export const elevationAt = (grid, x, y) => TERRAIN[grid[y][x]].elev;
export function coverBonus(grid, x, y) {
  const t = TERRAIN[grid[y][x]];
  return { def: t.def, evade: t.evade };
}
export function unitAt(units, x, y) {
  return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
export function isPassableFor(grid, unit, x, y) {
  if (!inGrid(x, y)) return false;
  if (unit.flying) return true;
  return TERRAIN[grid[y][x]].passable;
}
export function moveCostFor(grid, unit, x, y) {
  if (unit.flying) return 1;
  return TERRAIN[grid[y][x]].moveCost;
}
// Dijkstra over terrain costs; enemies block, allies may be passed through but not stopped on.
export function computeMoveRange(grid, units, unit, movePoints) {
  const result = new Map();
  const startK = key(unit.x, unit.y);
  result.set(startK, { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curEntry = result.get(key(cur.x, cur.y));
    if (!curEntry || cur.cost > curEntry.cost) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inGrid(nx, ny) || !isPassableFor(grid, unit, nx, ny)) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + moveCostFor(grid, unit, nx, ny);
      if (cost > movePoints) continue;
      const k = key(nx, ny);
      const prev = result.get(k);
      if (!prev || cost < prev.cost) {
        result.set(k, { x: nx, y: ny, cost, path: [...curEntry.path, { x: nx, y: ny }] });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  for (const [k, entry] of result) {
    const occupant = unitAt(units, entry.x, entry.y);
    if (occupant && occupant !== unit) result.delete(k);
  }
  return result;
}
export function tilesInRange(cx, cy, minRange, maxRange) {
  const tiles = [];
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const d = dist(cx, cy, x, y);
    if (d >= minRange && d <= maxRange) tiles.push({ x, y });
  }
  return tiles;
}
export function aoeTiles(cx, cy, radius) {
  const tiles = [];
  for (let y = cy - radius; y <= cy + radius; y++)
    for (let x = cx - radius; x <= cx + radius; x++)
      if (inGrid(x, y)) tiles.push({ x, y });
  return tiles;
}
export function adjacentTiles(x, y) {
  return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
    .filter(t => inGrid(t.x, t.y));
}
// Flanking: allies of the attacker standing beside the defender (other than attacker).
export function flankingAllies(units, attacker, defender) {
  return units.filter(u => u.hp > 0 && u.side === attacker.side && u !== attacker &&
    dist(u.x, u.y, defender.x, defender.y) === 1).length;
}
export function hasLineOfSight(grid, ax, ay, bx, by) {
  // Ramparts block sight; everything else is low enough to shoot over.
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(ax + (bx - ax) * i / steps);
    const y = Math.round(ay + (by - ay) * i / steps);
    if ((x !== ax || y !== ay) && (x !== bx || y !== by) && grid[y][x] === 'wall') return false;
  }
  return true;
}
export function findShrine(grid) {
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++)
    if (grid[y][x] === 'shrine') return { x, y };
  return null;
}
export function nearestFreeTile(grid, units, unit, tx, ty) {
  let best = null, bestScore = Infinity;
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    if (!isPassableFor(grid, unit, x, y) || unitAt(units, x, y)) continue;
    const score = dist(x, y, tx, ty);
    if (score < bestScore) { bestScore = score; best = { x, y }; }
  }
  return best;
}
export function initiativeOrder(units) {
  return units.filter(u => u.hp > 0).slice()
    .sort((a, b) => effectiveSpeed(b) - effectiveSpeed(a) || a.id - b.id);
}
export function effectiveSpeed(unit) {
  let spd = unit.spd;
  if (unit.statuses.haste) spd += 3;
  if (unit.statuses.slow) spd -= 3;
  return spd;
}
export function effectiveMove(unit) {
  if (unit.statuses.rooted || unit.statuses.stun) return 0;
  let mov = unit.mov;
  if (unit.statuses.haste) mov += 2;
  if (unit.statuses.slow) mov -= 2;
  return Math.max(1, mov);
}
