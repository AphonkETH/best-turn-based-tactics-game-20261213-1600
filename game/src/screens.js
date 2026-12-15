// screens.js — title/campaign chart, codex, victory spoils, defeat, help overlay.
import { VIEW_W, VIEW_H, BIOMES, STATUS_DEFS, TERRAIN, UI } from './config.js';
import { ALL_CLASSES, ENEMIES, FEATURE_LINE, MISSIONS, MODES, ABILITIES } from './data.js';
const abilityByIdSafe = (id) => ABILITIES[id];
import { createEnemy, createHero } from './units.js';
import { drawPortrait, drawUnitFigure, shade } from './sprites.js';
import { badge, button, panel, roundRect, starfield, text, titleText, wrapText } from './ui.js';

const previewHeroes = ALL_CLASSES.map((c, i) => createHero(c.id, i, 0, 5));
const previewFoes = ENEMIES.map((e, i) => createEnemy(e.id, i, 0, 3));

function skyBackdrop(game, ctx, biomeId = 'sky') {
  const biome = BIOMES[biomeId];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a1030'); grad.addColorStop(0.55, biome.sky[1]); grad.addColorStop(1, '#0d2b33');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  starfield(ctx, VIEW_W, VIEW_H, game.time, 13);
  // moon + meridian arcs
  ctx.fillStyle = '#f4ecd2'; ctx.beginPath(); ctx.arc(1160, 84, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,16,48,0.85)'; ctx.beginPath(); ctx.arc(1176, 74, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(232,193,90,0.20)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.ellipse(640, 760, 240 + i * 190, 130 + i * 90, 0, Math.PI, Math.PI * 2); ctx.stroke();
  }
  // floating sky-islands
  for (const [ix, iy, s] of [[90, 120, 1], [1120, 210, 0.8], [180, 620, 0.7], [1080, 640, 0.9], [640, 60, 0.55]]) {
    const bobY = iy + Math.sin(game.time * 0.8 + ix) * 4;
    ctx.fillStyle = '#3a4a7a';
    ctx.beginPath(); ctx.moveTo(ix - 60 * s, bobY); ctx.lineTo(ix + 60 * s, bobY);
    ctx.lineTo(ix + 14 * s, bobY + 42 * s); ctx.lineTo(ix - 10 * s, bobY + 52 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a8a5c';
    ctx.beginPath(); ctx.ellipse(ix, bobY, 62 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c5a38';
    ctx.beginPath(); ctx.moveTo(ix - 16 * s, bobY - 6 * s); ctx.lineTo(ix - 6 * s, bobY - 34 * s);
    ctx.lineTo(ix + 4 * s, bobY - 6 * s); ctx.closePath(); ctx.fill();
  }
}
export function drawTitle(game, ctx) {
  skyBackdrop(game, ctx);
  titleText(ctx, 'THE NINTH MERIDIAN', VIEW_W / 2, 66, 54);
  text(ctx, 'A turn-based tactics campaign of sky-cartographers against the Unmapped',
    VIEW_W / 2, 94, 16.5, UI.parchment, 'center');
  let bx = VIEW_W / 2 - 330;
  for (const [label, color] of [['11 CLASSES', UI.cyan], ['33 ABILITIES', UI.purple],
      ['14 ENEMY KINDS', UI.red], ['8 MISSIONS', UI.gold], ['4 MODES', UI.green], ['BOSS FINALE', '#e0b3ff']])
    bx += badge(ctx, bx, 106, label, color) + 8;
  // campaign chart (left)
  panel(ctx, 24, 142, 716, 424);
  text(ctx, '🗺  CAMPAIGN — 8 MISSIONS', 44, 170, 17, UI.gold, 'left', true);
  text(ctx, `Gold ${game.gold} · unlocked ${game.unlocked}/8 · progress saves in your browser`,
    720, 170, 12.5, UI.muted, 'right');
  MISSIONS.forEach((mission, i) => {
    const cx = 40 + (i % 2) * 356, cy = 184 + Math.floor(i / 2) * 94;
    const locked = i + 1 > game.unlocked;
    const done = i + 1 < game.unlocked || game.completed.includes(i);
    const biome = BIOMES[mission.biome];
    panel(ctx, cx, cy, 344, 86, locked ? 'rgba(18,24,44,0.85)' : 'rgba(24,38,72,0.94)',
      done ? 'rgba(110,232,138,0.7)' : 'rgba(232,193,90,0.5)');
    // biome swatch with mini terrain
    ctx.save(); roundRect(ctx, cx + 10, cy + 10, 74, 66, 7); ctx.clip();
    ctx.fillStyle = biome.ground[0]; ctx.fillRect(cx + 10, cy + 10, 74, 66);
    ctx.fillStyle = biome.water; ctx.fillRect(cx + 40, cy + 10, 14, 66);
    ctx.fillStyle = biome.tree;
    ctx.beginPath(); ctx.moveTo(cx + 14, cy + 62); ctx.lineTo(cx + 27, cy + 26); ctx.lineTo(cx + 40, cy + 62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = biome.accent; ctx.beginPath(); ctx.arc(cx + 66, cy + 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    text(ctx, mission.title, cx + 96, cy + 28, 15.5, locked ? UI.muted : UI.text, 'left', true);
    text(ctx, locked ? '🔒 Complete the previous mission' : '◎ ' + mission.objective.text,
      cx + 96, cy + 49, 12, locked ? '#6a7690' : UI.parchment);
    text(ctx, `${mission.deploy.length} heroes · ${mission.foes.length} foes · ${mission.reward} gold` +
      (done ? ' · ✓ charted' : ''), cx + 96, cy + 69, 11.5, done ? UI.green : UI.muted);
    if (!locked) game.buttons.push({ id: 'mission:' + i, x: cx, y: cy, w: 344, h: 86 });
  });
  // modes + roster (right)
  panel(ctx, 756, 142, 500, 424);
  text(ctx, '⚔  OTHER CHARTS', 776, 170, 17, UI.gold, 'left', true);
  MODES.slice(1).forEach((mode, i) => {
    const shortDesc = { skirmish: 'random battlefield, rout the foe',
      daily: 'today\'s chart, same for everyone', endless: 'wave after wave — hold the line' };
    button(game, ctx, 'mode:' + mode.id, 776, 184 + i * 62, 460, 54,
      `${mode.name} — ${shortDesc[mode.id]}`, { size: 15 });
  });
  button(game, ctx, 'codex', 776, 374, 148, 40, '📖 Codex', { size: 14 });
  button(game, ctx, 'help', 932, 374, 148, 40, '? How to play', { size: 14 });
  button(game, ctx, 'sound', 1088, 374, 148, 40, game.sound.enabled ? '🔊 Sound on' : '🔇 Sound off', { size: 14 });
  text(ctx, 'THE COMPANY — 11 CLASSES, 33 ABILITIES', 776, 442, 13, UI.cyan, 'left', true);
  previewHeroes.forEach((hero, i) => {
    const cx = 800 + i * 42;
    drawPortrait(ctx, hero, cx, 478, 19, game.time);
  });
  wrapText(ctx, 'Knight · Ranger · Stormcaller · Oracle · Alchemist · Cartographer · Lancer · Warden · Druid · Artificer · Star Seer', 776, 514, 462, 11.5, UI.muted, 15);
  text(ctx, 'Terrain cover · elevation · flanking · 11 status effects · enemy AI · loot & level-ups',
    776, 542, 12.5, UI.parchment);
  // enemy strip + controls
  panel(ctx, 24, 578, VIEW_W - 48, 126, 'rgba(10,16,34,0.88)');
  text(ctx, 'THE UNMAPPED HOST — 14 KINDS, FROM HOLLOW HUSK TO THE SOVEREIGN', 44, 604, 13.5, '#ff9aa8', 'left', true);
  previewFoes.forEach((foe, i) => {
    const cx = 76 + i * 84;
    drawUnitFigure(ctx, foe, cx, 682, foe.boss ? 0.72 : 0.78, game.time);
    text(ctx, foe.title.replace('The Unmapped ', ''), cx, 700, 10, UI.muted, 'center');
  });
  text(ctx, 'Click a mission to begin · Enter = continue campaign · H = help',
    VIEW_W - 44, 604, 12.5, UI.muted, 'right');
}
export function drawCodex(game, ctx) {
  skyBackdrop(game, ctx, 'void');
  titleText(ctx, 'CODEX OF THE NINTH MERIDIAN', VIEW_W / 2, 56, 36);
  text(ctx, FEATURE_LINE + ' · every ability below is usable in battle', VIEW_W / 2, 82, 15, UI.parchment, 'center');
  button(game, ctx, 'back', 24, 24, 120, 38, '← Back', { size: 15 });
  // classes grid
  panel(ctx, 24, 100, 560, 470);
  text(ctx, 'CLASSES — click to inspect', 44, 128, 16, UI.cyan, 'left', true);
  ALL_CLASSES.forEach((cls, i) => {
    const cx = 40 + (i % 3) * 180, cy = 142 + Math.floor(i / 3) * 104;
    const selected = game.codexClass === cls.id;
    panel(ctx, cx, cy, 168, 96, selected ? 'rgba(90,64,20,0.95)' : 'rgba(22,34,64,0.92)',
      selected ? '#ffe9a3' : 'rgba(120,150,220,0.4)');
    drawPortrait(ctx, previewHeroes[i], cx + 34, cy + 40, 26, game.time);
    text(ctx, cls.name, cx + 68, cy + 34, cls.name.length > 15 ? 11.5 : 13, UI.text, 'left', true);
    text(ctx, cls.hero, cx + 68, cy + 52, 11.5, UI.muted);
    text(ctx, `HP${cls.hp} ATK${cls.atk} MAG${cls.mag}`, cx + 12, cy + 84, 11.5, UI.parchment);
    game.buttons.push({ id: 'codexClass:' + cls.id, x: cx, y: cy, w: 168, h: 96 });
  });
  const cls = ALL_CLASSES.find(c => c.id === game.codexClass) || ALL_CLASSES[0];
  const hero = previewHeroes[ALL_CLASSES.indexOf(cls)];
  panel(ctx, 24, 582, 560, 122, 'rgba(24,20,48,0.94)', 'rgba(200,154,255,0.55)');
  drawPortrait(ctx, hero, 72, 642, 34, game.time);
  text(ctx, `${cls.name} — ${cls.hero} · ${cls.role}`, 118, 616, 16, UI.text, 'left', true);
  wrapText(ctx, cls.blurb, 118, 636, 440, 12.5, UI.muted, 16);
  cls.abilities.forEach((id, i) => {
    const ability = abilityByIdSafe(id);
    text(ctx, `${ability.icon} ${ability.name}`, 118 + i * 150, 676, 12.5, ability.color, 'left', true);
    text(ctx, `RNG ${ability.range.join('–')}${ability.radius ? ' AoE' : ''} · CD ${ability.cooldown}`,
      118 + i * 150, 693, 11, UI.muted);
  });
  // enemies
  panel(ctx, 600, 100, 656, 604);
  text(ctx, 'THE UNMAPPED HOST — 14 ENEMY KINDS', 620, 128, 16, '#ff9aa8', 'left', true);
  ENEMIES.forEach((foe, i) => {
    const cx = 616 + (i % 2) * 324, cy = 142 + Math.floor(i / 2) * 78;
    panel(ctx, cx, cy, 312, 70, 'rgba(34,20,40,0.92)', foe.boss ? '#e0b3ff' : 'rgba(255,94,110,0.35)');
    drawPortrait(ctx, previewFoes[i], cx + 34, cy + 35, 25, game.time);
    text(ctx, foe.name + (foe.boss ? ' ★ BOSS' : ''), cx + 68, cy + 26, 13.5, UI.text, 'left', true);
    text(ctx, `HP${foe.hp} ATK${foe.atk} MAG${foe.mag} MOV${foe.mov} RNG${foe.range.join('–')}`,
      cx + 68, cy + 44, 11.5, UI.parchment);
    text(ctx, 'Special: ' + foe.special.name, cx + 68, cy + 60, 11, '#ff9aa8');
  });
  text(ctx, 'Boss phases at 66% / 33% HP: summons, telegraphed map-erasure, enrage.',
    620, 692, 12.5, UI.muted);
}
export function drawVictory(game, ctx) {
  ctx.fillStyle = 'rgba(4,8,18,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 190, 66, 900, 588, 'rgba(14,24,44,0.97)', 'rgba(232,193,90,0.85)');
  titleText(ctx, '★ VICTORY — THE CHART GROWS', VIEW_W / 2, 122, 40);
  text(ctx, game.missionTitle, VIEW_W / 2, 150, 17, UI.parchment, 'center', true);
  const stats = [[`${game.round}`, 'rounds'], [`${game.kills}`, 'foes felled'],
    [`+${game.victoryGold}`, 'gold won'], [`${game.heroesStanding}`, 'heroes standing']];
  stats.forEach(([value, label], i) => {
    const cx = 300 + i * 180;
    panel(ctx, cx, 168, 160, 66, 'rgba(24,38,72,0.95)');
    text(ctx, value, cx + 80, 204, 26, UI.goldBright, 'center', true);
    text(ctx, label, cx + 80, 224, 12.5, UI.muted, 'center');
  });
  if (game.levelUpNotes.length)
    text(ctx, '⬆ ' + game.levelUpNotes.join('   ⬆ '), VIEW_W / 2, 262, 14.5, UI.green, 'center', true);
  text(ctx, game.lootChosen ? 'Spoils claimed: ' + game.lootChosen : 'CHOOSE YOUR SPOILS — one permanent boon',
    VIEW_W / 2, 296, 16, UI.cyan, 'center', true);
  game.lootChoices.forEach((loot, i) => {
    const cx = 250 + i * 270;
    const chosen = game.lootChosen === loot.name;
    panel(ctx, cx, 312, 250, 150, chosen ? 'rgba(90,64,20,0.97)' : 'rgba(22,34,64,0.95)',
      chosen ? '#ffe9a3' : 'rgba(120,150,220,0.45)');
    text(ctx, loot.icon, cx + 125, 366, 42, UI.gold, 'center', true);
    text(ctx, loot.name, cx + 125, 396, 16, UI.text, 'center', true);
    wrapText(ctx, loot.desc, cx + 125, 418, 216, 12.5, UI.muted, 16, 'center');
    if (!game.lootChosen) game.buttons.push({ id: 'loot:' + i, x: cx, y: 312, w: 250, h: 150 });
  });
  // roster progression strip
  text(ctx, 'COMPANY PROGRESSION (saved)', 250, 496, 13, UI.muted, 'left', true);
  previewHeroes.forEach((hero, i) => {
    const cx = 282 + i * 72;
    drawPortrait(ctx, hero, cx, 534, 24, game.time);
    const progress = game.roster[hero.kindId] || { level: 1 };
    text(ctx, 'Lv ' + progress.level, cx, 574, 12, UI.parchment, 'center', true);
  });
  if (game.mode === 'campaign' && game.missionIndex < MISSIONS.length - 1)
    button(game, ctx, 'nextMission', 380, 592, 240, 48, '▶ Next Mission', { size: 17 });
  else
    button(game, ctx, 'menu', 380, 592, 240, 48, '🗺 Campaign Chart', { size: 17 });
  button(game, ctx, 'replay', 640, 592, 200, 48, '↻ Replay', { size: 16 });
}
export function drawDefeat(game, ctx) {
  ctx.fillStyle = 'rgba(10,4,10,0.66)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 340, 170, 600, 380, 'rgba(30,14,26,0.97)', 'rgba(255,94,110,0.7)');
  titleText(ctx, 'THE MAP GOES BLANK', VIEW_W / 2, 250, 40, '#ff9aa8');
  text(ctx, game.missionTitle, VIEW_W / 2, 284, 17, UI.parchment, 'center', true);
  wrapText(ctx, 'The company falls, but a cartographer\'s first rule is simple: redraw, ' +
    'use the high ground, flank, focus fire — and never stand in the red tiles.',
    VIEW_W / 2, 322, 480, 15, UI.muted, 21, 'center');
  text(ctx, `Survived ${game.round} rounds · ${game.kills} foes felled`, VIEW_W / 2, 392, 15, UI.text, 'center', true);
  button(game, ctx, 'replay', 440, 428, 180, 50, '↻ Try Again', { size: 17 });
  button(game, ctx, 'menu', 640, 428, 180, 50, '🗺 Campaign', { size: 17 });
}
export function drawHelp(game, ctx) {
  ctx.fillStyle = 'rgba(4,6,14,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 90, 44, 1100, 632, 'rgba(12,20,40,0.98)', 'rgba(232,193,90,0.8)');
  titleText(ctx, 'HOW TO COMMAND THE COMPANY', VIEW_W / 2, 92, 32);
  button(game, ctx, 'help', 1060, 62, 100, 36, '✕ Close', { size: 14 });
  const lines = [
    ['Select & move', 'Click a hero (or Tab to cycle): cyan tiles are movement. Click one to move; U undoes a move.'],
    ['Attack & abilities', 'Red tiles = basic attack range. Cards [1–4] pick Attack / abilities; purple = ability targets, orange = blast area.'],
    ['Forecast', 'Hover any foe in range: damage, hit %, crit, flanking and height — the preview is exact.'],
    ['Turn flow', 'Each hero may move once and act once, in any order. E or END TURN hands over to the enemy AI.'],
    ['Keyboard', 'Arrows/WASD move the gold cursor · Enter/Space confirm · Tab cycle · Esc cancel · F wait · P pause · H help.'],
    ['Win / lose', 'Rout the foe, seize the shrine, survive, or fell the Sovereign — before your company falls.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 132 + i * 44;
    text(ctx, head, 130, y, 15, UI.gold, 'left', true);
    wrapText(ctx, body, 330, y, 800, 14, UI.text, 18);
  });
  text(ctx, 'TERRAIN', 130, 416, 15, UI.cyan, 'left', true);
  Object.values(TERRAIN).forEach((terrain, i) => {
    const cx = 130 + (i % 4) * 272, cy = 432 + Math.floor(i / 4) * 37;
    text(ctx, `${terrain.glyph} ${terrain.name}`, cx, cy, 13, UI.parchment, 'left', true);
    text(ctx, terrain.desc.length > 44 ? terrain.desc.slice(0, 43) + '…' : terrain.desc,
      cx, cy + 17, 11, UI.muted);
  });
  text(ctx, 'STATUS EFFECTS', 130, 562, 15, UI.purple, 'left', true);
  Object.values(STATUS_DEFS).forEach((status, i) => {
    const cx = 130 + (i % 4) * 272, cy = 584 + Math.floor(i / 4) * 31;
    text(ctx, `${status.icon} ${status.name}`, cx, cy, 13, status.color, 'left', true);
    text(ctx, status.desc, cx + 104, cy, 11.5, UI.muted);
  });
}
export { shade };
