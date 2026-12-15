// shots.js — staged screenshot scenes (?shot=cover|battle|boss|victory&seed=N).
// Each scene plays the real setup code, then poses a dense mid-game moment:
// highlights, forecasts, statuses, telegraphs and chronicle all visible.
import { mulberry32 } from './config.js';
import { LOOT_TABLE } from './data.js';

function place(game, kindId, x, y, hpFrac = 1) {
  const unit = game.units.find(u => u.kindId === kindId && u.hp > 0 && !u.placed);
  if (!unit) return null;
  unit.x = x; unit.y = y; unit.dispX = x; unit.dispY = y; unit.placed = true;
  unit.hp = Math.max(1, Math.round(unit.maxHp * hpFrac));
  return unit;
}
function clearStaging(game) {
  game.banner = null;
  game.units.forEach(u => { delete u.placed; });
}
export function stageCover(game) {
  game.screen = 'title';
  game.unlocked = 7;
  game.completed = [0, 1, 2, 3, 4, 5];
  game.gold = 1480;
  Object.keys(game.roster).forEach((id, i) => { game.roster[id] = { level: 4 + (i % 4), xp: 30 }; });
  game.time = 2.4;
}
export function stageBattle(game) {
  game.startMission(1); // II · Bridge of Reeds
  game.round = 3; game.kills = 2; game.gold = 640;
  place(game, 'knight', 4, 3, 0.82);
  const ranger = place(game, 'ranger', 3, 2, 0.91);
  place(game, 'storm', 2, 4, 1);
  place(game, 'oracle', 1, 3, 0.76);
  place(game, 'assassin', 4, 5, 0.68);
  place(game, 'lancer', 6, 3, 0.88);
  const husk = place(game, 'husk', 7, 3, 0.54);
  place(game, 'gloomArcher', 9, 2, 0.8);
  place(game, 'cultist', 8, 5, 1);
  place(game, 'serpent', 7, 6, 0.63);
  place(game, 'husk', 9, 4, 1);
  place(game, 'imp', 8, 1, 0.7);
  const knight = game.units.find(u => u.kindId === 'knight');
  knight.shield = 12; knight.statuses.blessed = 2;
  ranger.statuses.haste = 2;
  husk.statuses.marked = 2; husk.statuses.poison = 2;
  game.units.find(u => u.kindId === 'assassin').statuses.regen = 2;
  game.units.find(u => u.kindId === 'cultist').statuses.weakened = 1;
  game.log = [
    '— II · Bridge of Reeds —',
    'Ser Alden holds the bridge choke point (Aegis 12).',
    'Wren Halloway marks the Hollow Husk — +3 from every hit.',
    'ϟ Kael Voss chains lightning into the Gloom Archer for 11.',
    'Mother Sef mends Ivo Quill for 14. Renewal is growing.',
    '◎ Hold the bridge — rout all foes. Cyan = move, red = attack.',
  ];
  game.selectUnit(ranger); // move mode: cyan movement tiles
  game.hoverTile = { x: 7, y: 3 };
  game.cursor = { x: 7, y: 3 };
  const pathEntry = game.moveTiles.get('4,2');
  if (pathEntry) game.pathPreview = pathEntry.path;
  game.updateForecast();
  game.inspected = ranger;
  game.floater(7, 3, '-14', '#ffffff');
  game.floater(9, 2, 'CRIT -17', '#ffe95e');
  game.floater(4, 5, '+14', '#8affc1');
  game.burst(7, 3, '#a8d86e', 16);
  game.burst(6, 3, '#ffd76e', 10);
  clearStaging(game);
  game.time = 2.4;
}
export function stageBoss(game) {
  game.startMission(7); // VIII · Throne of the Unmapped
  game.round = 6; game.kills = 4; game.gold = 1120;
  place(game, 'knight', 5, 3, 0.64);
  place(game, 'ranger', 3, 2, 0.72);
  place(game, 'storm', 2, 4, 0.58);
  place(game, 'oracle', 1, 3, 0.85);
  place(game, 'assassin', 7, 4, 0.49);
  const seer = place(game, 'seer', 7, 6, 0.8);
  place(game, 'warden', 4, 6, 0.77);
  const boss = place(game, 'sovereign', 9, 3, 0.59);
  place(game, 'wraith', 8, 1, 0.66);
  place(game, 'duelist', 8, 5, 0.83);
  place(game, 'cultist', 10, 1, 1);
  place(game, 'acolyte', 10, 6, 0.9);
  place(game, 'mortar', 11, 4, 1);
  place(game, 'bat', 7, 2, 0.57);
  boss.bossPhase = 1; boss.shield = 20;
  boss.statuses.marked = 3; boss.statuses.burn = 2;
  game.units.find(u => u.kindId === 'knight').statuses.shield = undefined;
  game.units.find(u => u.kindId === 'knight').shield = 14;
  game.units.find(u => u.kindId === 'assassin').statuses.poison = 2;
  seer.statuses.blessed = 3;
  game.telegraphs = [{ x: 5, y: 3, dmg: 14 }, { x: 3, y: 2, dmg: 14 }, { x: 7, y: 4, dmg: 14 }];
  game.log = [
    '★ The Unmapped Sovereign enters phase 2! Summons answer.',
    '⚠ Red tiles will be erased next enemy phase — move!',
    'Ivo Quill lands Inkblade for 19. The Sovereign is Marked.',
    'Berta\'s ember flask keeps burning: 5 a phase.',
    'Nocturne Vale calls Starfall — orange tiles are the blast.',
    '◎ Defeat the Unmapped Sovereign (150 HP, three phases).',
  ];
  game.selectUnit(seer);
  game.chooseAction('act:ability:starfall');
  game.hoverTile = { x: 9, y: 3 };
  game.cursor = { x: 9, y: 3 };
  game.updateForecast();
  game.inspected = seer;
  game.floater(10, 3, '-19', '#ffe95e');
  game.floater(7, 4, '☠ POISON', '#8ee63f');
  game.floater(5, 3, 'AEGIS 14', '#6ee7ff');
  game.burst(9, 3, '#c89aff', 26);
  game.burst(8, 1, '#8ad8ff', 14);
  clearStaging(game);
  game.time = 2.4;
}
export function stageVictory(game) {
  Object.keys(game.roster).forEach((id, i) => { game.roster[id] = { level: 5 + (i % 3), xp: 45 }; });
  game.startMission(6); // VII · Sky-Isle of Bells, behind the spoils panel
  game.round = 7; game.kills = 7; game.gold = 1730;
  game.screen = 'victory';
  game.victoryGold = 415;
  game.heroesStanding = 6;
  game.levelUpNotes = ['Ser Alden reached level 7!', 'Nocturne Vale reached level 7!'];
  game.lootChoices = [LOOT_TABLE[0], LOOT_TABLE[2], LOOT_TABLE[3]];
  game.lootChosen = null;
  clearStaging(game);
  game.time = 2.4;
}
export function stageShot(game, name, seed = 1) {
  game.rng = mulberry32(seed * 7919 + 13);
  game.seed = seed;
  if (name === 'battle') stageBattle(game);
  else if (name === 'boss') stageBoss(game);
  else if (name === 'victory') stageVictory(game);
  else stageCover(game);
  game.frozen = true;
}
