// config.js — view geometry, terrain rules, biomes, statuses, shared helpers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GRID_W = 12;
export const GRID_H = 8;
export const BOARD_X = 16;
export const BOARD_Y = 100;
export const TILE_W = 68;
export const TILE_H = 56;
export const PANEL_X = 844;
export const PANEL_W = 420;
export const SAVE_KEY = 'ninth-meridian-save-v1';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const key = (x, y) => x + ',' + y;
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;
export function hash2(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
  h = (h ^ (h >> 13)) | 0; h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Terrain: moveCost Infinity = impassable on foot. def/evade protect the occupant,
// elev grants height advantage, hazard hurts at the start of the occupant's phase.
export const TERRAIN = {
  plain:   { name:'Meadow',    glyph:'.', moveCost:1, def:0, evade:0,  elev:0, passable:true,  desc:'Open ground.' },
  road:    { name:'Old Road',  glyph:'=', moveCost:1, def:0, evade:0,  elev:0, passable:true,  desc:'Swift footing.' },
  forest:  { name:'Pinewood',  glyph:'F', moveCost:2, def:2, evade:15, elev:0, passable:true,  desc:'+2 DEF, +15 evade. Costs 2 to enter.' },
  hill:    { name:'Highland',  glyph:'H', moveCost:2, def:1, evade:10, elev:1, passable:true,  desc:'Elevation 1: +1 range for ranged, +10% hit downhill.' },
  peak:    { name:'Spire',     glyph:'^', moveCost:3, def:2, evade:15, elev:2, passable:true,  desc:'Elevation 2: commanding height.' },
  water:   { name:'River',     glyph:'~', moveCost:Infinity, def:0, evade:0, elev:0, passable:false, desc:'Impassable except to fliers. Cross at bridges.' },
  bridge:  { name:'Bridge',    glyph:'B', moveCost:1, def:0, evade:0,  elev:0, passable:true,  desc:'A narrow crossing — hold the choke point.' },
  ruins:   { name:'Ruins',     glyph:'R', moveCost:2, def:3, evade:20, elev:0, passable:true,  desc:'Broken walls: +3 DEF, +20 evade (cover).' },
  wall:    { name:'Rampart',   glyph:'#', moveCost:Infinity, def:0, evade:0, elev:2, passable:false, desc:'Solid stone. Blocks movement.' },
  lava:    { name:'Emberflow', glyph:'L', moveCost:2, def:0, evade:0,  elev:0, passable:true,  hazard:5, desc:'Hazard: 5 burn damage each phase.' },
  bramble: { name:'Bramble',   glyph:'%', moveCost:2, def:1, evade:10, elev:0, passable:true,  hazard:3, desc:'Thorns: 3 damage each phase, +1 DEF.' },
  crystal: { name:'Aetherite', glyph:'C', moveCost:1, def:1, evade:5,  elev:1, passable:true,  desc:'Charged crystal: abilities deal +3 here.' },
  shrine:  { name:'Shrine',    glyph:'S', moveCost:1, def:2, evade:10, elev:1, passable:true,  heal:6, desc:'Restores 6 HP each phase. Seize objectives end here.' },
};
export const GLYPH_TO_TERRAIN = Object.fromEntries(
  Object.entries(TERRAIN).map(([id, t]) => [t.glyph, id]),
);

export const BIOMES = {
  verdant: { sky:['#0d2b33','#123f3a'], ground:['#3f7a4a','#356b40'], accent:'#9fd66e', water:'#2e7fa8', tree:'#1e5631', rock:'#8a8f7a', glow:'#ffe9a3' },
  river:   { sky:['#0c2a44','#14425e'], ground:['#4a8a5c','#3d7a4f'], accent:'#bfe3a0', water:'#35a3d8', tree:'#205c38', rock:'#93a08b', glow:'#fff3b0' },
  desert:  { sky:['#3a2410','#5e3a16'], ground:['#c99a55','#b88947'], accent:'#f4d58a', water:'#3f9db8', tree:'#7a7a35', rock:'#a67c4e', glow:'#ffe9a3' },
  frost:   { sky:['#12283f','#1d3d5c'], ground:['#b9d4e6','#a3c2da'], accent:'#ffffff', water:'#5fb6d9', tree:'#2c5a5e', rock:'#7e97ab', glow:'#c8f4ff' },
  ember:   { sky:['#2b0f14','#47181c'], ground:['#5c3a34','#4d2f2b'], accent:'#ff9a4d', water:'#ff6a2a', tree:'#33201e', rock:'#6e4a42', glow:'#ffc46b' },
  swamp:   { sky:['#14261c','#1e3a2a'], ground:['#4d6b3f','#415c35'], accent:'#c4e88a', water:'#3f8a7a', tree:'#274a2c', rock:'#77806a', glow:'#e8ffb0' },
  sky:     { sky:['#1a1e4a','#2c2f6e'], ground:['#6a7ab8','#5a6aa6'], accent:'#ffd76e', water:'#7ab8ff', tree:'#3a4a8a', rock:'#9aa6cc', glow:'#fff0b3' },
  void:    { sky:['#12081f','#241040'], ground:['#3d2b5c','#32234d'], accent:'#c89aff', water:'#7a3aff', tree:'#241638', rock:'#5c4a7a', glow:'#e0b3ff' },
};

export const STATUS_DEFS = {
  poison: { name:'Poison', icon:'☠', color:'#8ee63f', desc:'Loses 4 HP at phase start.' },
  burn:   { name:'Burn',   icon:'♨', color:'#ff8a3d', desc:'Loses 5 HP at phase start.' },
  stun:   { name:'Stunned',icon:'✦', color:'#ffe95e', desc:'Skips its next phase.' },
  shield: { name:'Aegis',  icon:'⬟', color:'#6ee7ff', desc:'Absorbs damage before HP.' },
  haste:  { name:'Haste',  icon:'»', color:'#7dffb0', desc:'+2 movement, +3 speed.' },
  slow:   { name:'Slow',   icon:'«', color:'#b8c4d8', desc:'-2 movement, -3 speed.' },
  regen:  { name:'Renewal',icon:'✚', color:'#8affc1', desc:'Restores 6 HP at phase start.' },
  marked: { name:'Marked', icon:'◎', color:'#ff5e7a', desc:'Takes +3 damage from every hit.' },
  rooted: { name:'Rooted', icon:'♧', color:'#a8d86e', desc:'Cannot move this phase.' },
  blessed:{ name:'Blessed',icon:'☀', color:'#ffe9a3', desc:'+3 ATK/MAG, +15% hit.' },
  weakened:{name:'Weakened',icon:'▽', color:'#c9a0ff', desc:'-3 ATK/MAG.' },
};
export const UI = {
  ink:'#0a0f1e', panel:'rgba(13,20,38,0.92)', panelSoft:'rgba(20,30,54,0.88)',
  gold:'#e8c15a', goldBright:'#ffe9a3', parchment:'#f2e6c8', text:'#eef2ff',
  muted:'#9fb0cc', cyan:'#53e0ff', red:'#ff5e6e', green:'#6ee88a', purple:'#c89aff',
};
export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Segoe UI", system-ui, -apple-system, sans-serif';
