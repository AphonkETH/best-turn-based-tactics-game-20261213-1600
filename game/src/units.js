// units.js — unit factories, stat scaling, statuses, XP and level-ups.
import { CLASS_BY_ID, ENEMY_BY_ID } from './data.js';

let nextUnitId = 1;
export function resetUnitIds() { nextUnitId = 1; }

function baseUnit(def, side, x, y, level) {
  const scale = level - 1;
  const maxHp = def.hp + scale * 4;
  return {
    id: nextUnitId++, side, kindId: def.id, name: def.hero || def.name,
    title: def.name, role: def.role || 'Foe', x, y, dispX: x, dispY: y,
    hp: maxHp, maxHp,
    atk: def.atk + Math.floor(scale * 1.2), def: def.def + Math.floor(scale * 0.5),
    mag: def.mag + Math.floor(scale * 1.2), res: def.res + Math.floor(scale * 0.5),
    spd: def.spd, mov: def.mov, range: def.range.slice(),
    level, xp: 0, color: def.color, accent: def.accent, weapon: def.weapon, body: def.body,
    flying: !!def.flying, boss: !!def.boss, healer: !!def.healer, summon: false,
    abilities: (def.abilities || []).slice(), special: def.special || null,
    statuses: {}, shield: 0, cooldowns: {}, hasMoved: false, hasActed: false,
    facing: side === 'hero' ? 1 : -1, flash: 0, lunge: 0, bossPhase: 0,
    xpReward: def.xp || 0, goldReward: def.gold || 0, blurb: def.blurb || '',
  };
}
export function createHero(classId, x, y, level = 1, bonuses = {}) {
  const unit = baseUnit(CLASS_BY_ID[classId], 'hero', x, y, level);
  unit.atk += bonuses.atk || 0; unit.mag += bonuses.mag || 0;
  unit.mov += bonuses.mov || 0; unit.maxHp += bonuses.hp || 0; unit.hp = unit.maxHp;
  unit.shield = bonuses.shield || 0;
  return unit;
}
export function createEnemy(enemyId, x, y, level = 1) {
  return baseUnit(ENEMY_BY_ID[enemyId], 'enemy', x, y, level);
}
export function createSentry(owner, x, y) {
  const unit = baseUnit({ id:'sentry', name:'Clockwork Sentry', hp:22, atk:12, def:5, mag:4, res:4,
    spd:7, mov:3, range:[1,3], color:'#b8862a', accent:'#ffe9a3', weapon:'mortar', body:'sentry',
    blurb:'Punctual. Armed. Polite.' }, owner.side, x, y, owner.level);
  unit.summon = true; unit.name = 'Clockwork Sentry'; unit.title = 'Summoned Sentry';
  return unit;
}
export const isAlive = (unit) => unit.hp > 0;
export function applyStatus(unit, status, turns) {
  if (!status || unit.hp <= 0) return;
  if (status === 'shield') return; // shield is a pool, set directly by abilities
  unit.statuses[status] = Math.max(unit.statuses[status] || 0, turns);
}
export function cleanseStatuses(unit, list) {
  for (const s of list) delete unit.statuses[s];
}
export function statusList(unit) {
  const list = Object.entries(unit.statuses).map(([id, turns]) => ({ id, turns }));
  if (unit.shield > 0) list.unshift({ id: 'shield', turns: unit.shield });
  return list;
}
// Damage goes through the Aegis shield first. Returns HP actually lost.
export function dealDamage(unit, amount) {
  let remaining = Math.max(0, Math.round(amount));
  const absorbed = Math.min(unit.shield, remaining);
  unit.shield -= absorbed; remaining -= absorbed;
  const lost = Math.min(unit.hp, remaining);
  unit.hp -= lost; unit.flash = 1;
  return { lost, absorbed, died: unit.hp <= 0 };
}
export function healUnit(unit, amount) {
  const healed = Math.min(unit.maxHp - unit.hp, Math.max(0, Math.round(amount)));
  unit.hp += healed;
  return healed;
}
// Start-of-phase ticks: poison/burn/hazard damage, regen/shrine healing, duration decay.
// Returns event strings for the combat log.
export function tickStatusesAtPhaseStart(unit, terrain) {
  const events = [];
  if (unit.hp <= 0) return events;
  if (unit.statuses.poison) { const r = dealDamage(unit, 4); events.push(`${unit.name} suffers ${r.lost} poison`); }
  if (unit.statuses.burn) { const r = dealDamage(unit, 5); events.push(`${unit.name} burns for ${r.lost}`); }
  if (terrain && terrain.hazard && !unit.flying) {
    const r = dealDamage(unit, terrain.hazard);
    events.push(`${unit.name} takes ${r.lost} from the ${terrain.name.toLowerCase()}`);
  }
  if (unit.hp > 0 && unit.statuses.regen) {
    const h = healUnit(unit, 6); if (h) events.push(`${unit.name} renews ${h} HP`);
  }
  if (unit.hp > 0 && terrain && terrain.heal) {
    const h = healUnit(unit, terrain.heal); if (h) events.push(`${unit.name} is mended by the shrine (+${h})`);
  }
  for (const id of Object.keys(unit.statuses)) {
    unit.statuses[id] -= 1;
    if (unit.statuses[id] <= 0) delete unit.statuses[id];
  }
  for (const id of Object.keys(unit.cooldowns)) {
    unit.cooldowns[id] -= 1;
    if (unit.cooldowns[id] <= 0) delete unit.cooldowns[id];
  }
  return events;
}
export function xpForNextLevel(level) { return 60 + level * 40; }
// Grants XP; returns level-up descriptions (stats grow automatically).
export function gainXp(unit, amount) {
  const notes = [];
  if (unit.side !== 'hero' || unit.summon) return notes;
  unit.xp += amount;
  while (unit.xp >= xpForNextLevel(unit.level)) {
    unit.xp -= xpForNextLevel(unit.level);
    unit.level += 1;
    unit.maxHp += 4; unit.hp = Math.min(unit.maxHp, unit.hp + 10);
    unit.atk += 1; unit.mag += 1;
    if (unit.level % 2 === 0) { unit.def += 1; unit.res += 1; }
    if (unit.level % 3 === 0) unit.spd += 1;
    notes.push(`${unit.name} reached level ${unit.level}!`);
  }
  return notes;
}
export function describeUnit(unit) {
  return `${unit.name} — ${unit.title} Lv${unit.level} · HP ${unit.hp}/${unit.maxHp}`;
}
