// render.js — the battlefield: terrain painting, highlights, HUD, turn-order
// ribbon, selected-unit card, forecast, minimap, ability cards and combat log.
import { BOARD_X, BOARD_Y, TILE_W, TILE_H, GRID_W, GRID_H, PANEL_X, PANEL_W,
  VIEW_W, VIEW_H, BIOMES, TERRAIN, STATUS_DEFS, UI, hash2 } from './config.js';
import { abilityById } from './abilities.js';
import { initiativeOrder, unitAt } from './world.js';
import { statusList } from './units.js';
import { drawPortrait, drawUnitFigure, shade } from './sprites.js';
import { badge, button, hpBar, panel, roundRect, starfield, text, tileCenter, titleText, wrapText } from './ui.js';
import { drawCodex, drawDefeat, drawHelp, drawTitle, drawVictory } from './screens.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.view = { scale: 1, x: 0, y: 0 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(window.innerWidth * ratio);
    this.canvas.height = Math.round(window.innerHeight * ratio);
    this.view.scale = Math.min(this.canvas.width / VIEW_W, this.canvas.height / VIEW_H);
    this.view.x = (this.canvas.width - VIEW_W * this.view.scale) / 2;
    this.view.y = (this.canvas.height - VIEW_H * this.view.scale) / 2;
  }
  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = this.canvas.width / rect.width;
    return {
      px: ((clientX - rect.left) * ratio - this.view.x) / this.view.scale,
      py: ((clientY - rect.top) * ratio - this.view.y) / this.view.scale,
    };
  }
  draw(game) {
    const ctx = this.ctx;
    game.buttons = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 10 : 0;
    const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 8 : 0;
    ctx.setTransform(this.view.scale, 0, 0, this.view.scale,
      this.view.x + shakeX * this.view.scale, this.view.y + shakeY * this.view.scale);
    if (game.screen === 'title') drawTitle(game, ctx);
    else if (game.screen === 'codex') drawCodex(game, ctx);
    else {
      this.drawBattle(game, ctx);
      if (game.screen === 'victory') drawVictory(game, ctx);
      if (game.screen === 'defeat') drawDefeat(game, ctx);
    }
    if (game.showHelp) drawHelp(game, ctx);
    if (game.banner && game.banner.t > 0) this.drawBanner(game, ctx);
  }
  drawBanner(game, ctx) {
    const a = Math.min(1, game.banner.t);
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, VIEW_W / 2 - 300, 300, 600, 92, 'rgba(10,16,34,0.88)');
    titleText(ctx, game.banner.title, VIEW_W / 2, 348, 40);
    if (game.banner.sub) text(ctx, game.banner.sub, VIEW_W / 2, 376, 16, UI.muted, 'center');
    ctx.restore();
  }
  drawBattle(game, ctx) {
    const biome = BIOMES[game.biome] || BIOMES.verdant;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, biome.sky[0]); grad.addColorStop(1, biome.sky[1]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    starfield(ctx, VIEW_W, VIEW_H, game.time, game.missionIndex + 3);
    this.drawTopBar(game, ctx);
    this.drawTurnRibbon(game, ctx);
    this.drawBoard(game, ctx, biome);
    this.drawSidePanel(game, ctx, biome);
    this.drawBottomBar(game, ctx);
  }
  drawTopBar(game, ctx) {
    panel(ctx, 10, 8, VIEW_W - 20, 44, 'rgba(10,16,34,0.9)');
    titleText(ctx, 'THE NINTH MERIDIAN', 24, 38, 21, UI.goldBright, 'left');
    text(ctx, game.missionTitle, 268, 37, 16, UI.text, 'left', true);
    const phaseLabel = game.phase === 'player' ? 'PLAYER PHASE' : game.phase === 'enemy' ? 'ENEMY PHASE' : '…';
    badge(ctx, 640, 19, `ROUND ${game.round}`, UI.cyan);
    badge(ctx, 736, 19, phaseLabel, game.phase === 'player' ? UI.green : UI.red);
    text(ctx, `◎ ${game.objectiveText}`, 906, 37, 14, UI.parchment, 'left', true);
    text(ctx, `⬢ ${game.gold} gold`, 1264, 37, 14, UI.gold, 'right', true);
  }
  drawTurnRibbon(game, ctx) {
    panel(ctx, BOARD_X, 58, GRID_W * TILE_W, 38, 'rgba(10,16,34,0.82)');
    text(ctx, 'TURN', BOARD_X + 8, 74, 10, UI.muted, 'left', true);
    text(ctx, 'ORDER', BOARD_X + 8, 88, 10, UI.muted, 'left', true);
    const order = initiativeOrder(game.units);
    order.slice(0, 19).forEach((unit, i) => {
      const cx = BOARD_X + 74 + i * 39, cy = 77;
      const acted = unit.side === 'hero' ? (unit.hasMoved && unit.hasActed) : game.phase === 'player';
      ctx.save(); if (acted && unit.side === 'hero') ctx.globalAlpha = 0.45;
      drawPortrait(ctx, unit, cx, cy, 15, game.time);
      ctx.restore();
      if (game.selected && game.selected.id === unit.id) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, 17.5, 0, Math.PI * 2); ctx.stroke();
      }
      hpBar(ctx, cx - 14, cy + 15, 28, 4, unit.hp / unit.maxHp);
    });
    text(ctx, 'initiative by SPD', BOARD_X + GRID_W * TILE_W - 8, 72, 10, UI.muted, 'right');
  }
  drawBoard(game, ctx, biome) {
    // board frame + drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, BOARD_X - 4, BOARD_Y - 2, GRID_W * TILE_W + 10, GRID_H * TILE_H + 12, 12); ctx.fill();
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++)
      this.drawTile(game, ctx, biome, x, y);
    this.drawHighlights(game, ctx);
    // units back-to-front
    const units = game.units.filter(u => u.hp > 0).slice().sort((a, b) => a.dispY - b.dispY);
    for (const unit of units) this.drawUnitOnBoard(game, ctx, unit);
    this.drawParticles(game, ctx);
    this.drawFloaters(game, ctx);
    ctx.strokeStyle = 'rgba(232,193,90,0.7)'; ctx.lineWidth = 2;
    roundRect(ctx, BOARD_X - 2, BOARD_Y - 2, GRID_W * TILE_W + 4, GRID_H * TILE_H + 4, 8); ctx.stroke();
  }
  drawTile(game, ctx, biome, x, y) {
    const px = BOARD_X + x * TILE_W, py = BOARD_Y + y * TILE_H;
    const terrainId = game.grid[y][x];
    const h = hash2(x, y, game.seed);
    const base = (x + y) % 2 ? biome.ground[0] : biome.ground[1];
    const grad = ctx.createLinearGradient(px, py, px, py + TILE_H);
    grad.addColorStop(0, shade(base, 14)); grad.addColorStop(1, shade(base, -16));
    ctx.fillStyle = grad; ctx.fillRect(px, py, TILE_W, TILE_H);
    // speckles / grass tufts
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 3; i++)
      ctx.fillRect(px + 6 + hash2(x, y, i + 11) * (TILE_W - 12), py + 6 + hash2(y, x, i + 23) * (TILE_H - 12), 2.5, 2.5);
    const cx = px + TILE_W / 2, cy = py + TILE_H / 2;
    if (terrainId === 'water' || terrainId === 'lava') {
      const wgrad = ctx.createLinearGradient(px, py, px, py + TILE_H);
      if (terrainId === 'lava') { wgrad.addColorStop(0, '#c83a14'); wgrad.addColorStop(1, '#7a1c08'); }
      else { wgrad.addColorStop(0, shade(biome.water, 12)); wgrad.addColorStop(1, shade(biome.water, -34)); }
      ctx.fillStyle = wgrad; ctx.fillRect(px, py, TILE_W, TILE_H);
      ctx.strokeStyle = terrainId === 'lava' ? 'rgba(255,190,90,0.75)' : 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const wy = py + 12 + i * 16 + Math.sin(game.time * 2 + x + i) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 8, wy);
        ctx.quadraticCurveTo(px + TILE_W / 2, wy - 5, px + TILE_W - 8, wy);
        ctx.stroke();
      }
      if (terrainId === 'lava') { ctx.fillStyle = 'rgba(255,200,90,0.5)'; ctx.beginPath();
        ctx.arc(cx, cy, 9 + Math.sin(game.time * 3 + x) * 2, 0, Math.PI * 2); ctx.fill(); }
    } else if (terrainId === 'forest') {
      for (const [ox, oy, s] of [[-16, 6, 1], [12, 2, 1.2], [0, 14, 0.85]]) {
        ctx.fillStyle = '#4a3520'; ctx.fillRect(cx + ox - 2, py + oy + 22, 4, 9);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = shade(biome.tree, i * 16);
          ctx.beginPath();
          ctx.moveTo(cx + ox - (15 - i * 3.5) * s, py + oy + 26 - i * 9);
          ctx.lineTo(cx + ox, py + oy + 2 - i * 7);
          ctx.lineTo(cx + ox + (15 - i * 3.5) * s, py + oy + 26 - i * 9);
          ctx.closePath(); ctx.fill();
        }
      }
    } else if (terrainId === 'hill' || terrainId === 'peak') {
      ctx.fillStyle = shade(biome.rock, terrainId === 'peak' ? 26 : 6);
      ctx.beginPath();
      ctx.moveTo(px + 6, py + TILE_H - 6); ctx.lineTo(cx, py + (terrainId === 'peak' ? 2 : 12));
      ctx.lineTo(px + TILE_W - 6, py + TILE_H - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.moveTo(cx - 8, py + (terrainId === 'peak' ? 12 : 20));
      ctx.lineTo(cx, py + (terrainId === 'peak' ? 2 : 12)); ctx.lineTo(cx + 8, py + (terrainId === 'peak' ? 12 : 20));
      ctx.lineTo(cx, py + (terrainId === 'peak' ? 17 : 24)); ctx.closePath(); ctx.fill();
      text(ctx, '▲'.repeat(TERRAIN[terrainId].elev), px + TILE_W - 6, py + 14, 11, '#ffffff', 'right', true);
    } else if (terrainId === 'ruins') {
      ctx.fillStyle = biome.rock;
      ctx.fillRect(px + 8, py + 14, 10, 34); ctx.fillRect(px + TILE_W - 20, py + 8, 10, 28);
      ctx.fillRect(px + 6, py + 10, 14, 6); ctx.fillRect(px + TILE_W - 22, py + 4, 14, 6);
      ctx.fillStyle = shade(biome.rock, -30);
      ctx.fillRect(px + 24, py + 38, 22, 9); ctx.fillRect(px + 30, py + 30, 12, 8);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + 13, py + 16); ctx.lineTo(px + 11, py + 44); ctx.stroke();
    } else if (terrainId === 'bridge') {
      ctx.fillStyle = biome.water; ctx.fillRect(px, py, TILE_W, TILE_H);
      ctx.fillStyle = '#8a6238'; ctx.fillRect(px, py + 8, TILE_W, TILE_H - 16);
      ctx.strokeStyle = '#5c3f22'; ctx.lineWidth = 2;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + i * TILE_W / 5, py + 8);
        ctx.lineTo(px + i * TILE_W / 5, py + TILE_H - 8); ctx.stroke(); }
      ctx.fillStyle = '#6e4c2a'; ctx.fillRect(px, py + 5, TILE_W, 5); ctx.fillRect(px, py + TILE_H - 10, TILE_W, 5);
    } else if (terrainId === 'road') {
      ctx.fillStyle = 'rgba(214,192,150,0.55)'; ctx.fillRect(px, py + 12, TILE_W, TILE_H - 24);
      ctx.fillStyle = 'rgba(120,100,70,0.6)';
      for (let i = 0; i < 4; i++) ctx.beginPath();
      ctx.beginPath(); ctx.ellipse(cx - 14, cy + 4, 7, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 12, cy - 5, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    } else if (terrainId === 'wall') {
      ctx.fillStyle = shade(biome.rock, -18); ctx.fillRect(px + 2, py + 4, TILE_W - 4, TILE_H - 6);
      ctx.fillStyle = shade(biome.rock, 22);
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 16, py + 2, 11, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px + 2, py + 26); ctx.lineTo(px + TILE_W - 2, py + 26);
      ctx.moveTo(px + 20, py + 12); ctx.lineTo(px + 20, py + 26);
      ctx.moveTo(px + 44, py + 26); ctx.lineTo(px + 44, py + TILE_H - 4); ctx.stroke();
    } else if (terrainId === 'crystal') {
      for (const [ox, s, c] of [[-13, 0.8, '#8ad8ff'], [2, 1.25, '#c89aff'], [15, 0.65, '#6ee7ff']]) {
        ctx.fillStyle = c; ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(cx + ox - 7 * s, py + TILE_H - 8); ctx.lineTo(cx + ox, py + 8 - 6 * s);
        ctx.lineTo(cx + ox + 7 * s, py + TILE_H - 8); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = `rgba(200,154,255,${0.16 + 0.08 * Math.sin(game.time * 3 + x)})`;
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    } else if (terrainId === 'shrine') {
      ctx.fillStyle = 'rgba(255,233,163,0.22)';
      ctx.beginPath(); ctx.arc(cx, cy, 26 + Math.sin(game.time * 2.4) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(cx - 16, py + TILE_H - 14, 32, 8);
      ctx.fillRect(cx - 13, py + 16, 6, 28); ctx.fillRect(cx + 7, py + 16, 6, 28);
      poly2(ctx, [[cx-19,py+16],[cx,py+2],[cx+19,py+16]], '#c8a83a');
      circ2(ctx, cx, py + 28, 6, '#ffe9a3');
      text(ctx, '✦ SEIZE', cx, py + TILE_H - 1, 10, '#ffe9a3', 'center', true);
    } else if (terrainId === 'bramble') {
      ctx.strokeStyle = '#2c4a24'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(px + 12 + i * 11, py + 18 + (i % 2) * 18, 9, 0.4, 4.6); ctx.stroke();
      }
      ctx.fillStyle = '#ff8ab0';
      for (let i = 0; i < 4; i++) { ctx.beginPath();
        ctx.arc(px + 14 + hash2(x, y, i + 40) * 40, py + 12 + hash2(y, x, i + 50) * 32, 2.6, 0, Math.PI * 2); ctx.fill(); }
    } else if (h > 0.72) {
      ctx.strokeStyle = biome.accent; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * 7, py + TILE_H - 10);
        ctx.quadraticCurveTo(cx + i * 9, py + TILE_H - 22, cx + i * 12, py + TILE_H - 28); ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(6,10,20,0.28)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
  }
  drawHighlights(game, ctx) {
    const pulse = 0.55 + 0.25 * Math.sin(game.time * 5);
    const fillTile = (x, y, color, alpha) => {
      ctx.fillStyle = color; ctx.globalAlpha = alpha;
      ctx.fillRect(BOARD_X + x * TILE_W + 2, BOARD_Y + y * TILE_H + 2, TILE_W - 4, TILE_H - 4);
      ctx.globalAlpha = Math.min(1, alpha + 0.45);
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.strokeRect(BOARD_X + x * TILE_W + 3, BOARD_Y + y * TILE_H + 3, TILE_W - 6, TILE_H - 6);
      ctx.globalAlpha = 1;
    };
    for (const t of game.telegraphs || []) {
      fillTile(t.x, t.y, '#ff2a3a', pulse * 0.72);
      const c = tileCenter(t.x, t.y);
      text(ctx, '⚠ ' + t.dmg, c.px, c.py - 14, 13, '#ffffff', 'center', true);
    }
    if (game.phase === 'player' && game.selected && game.selected.side === 'hero') {
      if (game.actionMode === 'move')
        for (const entry of game.moveTiles.values())
          if (!(entry.x === game.selected.x && entry.y === game.selected.y))
            fillTile(entry.x, entry.y, '#2ad8ff', 0.42);
      const targetColor = game.actionMode === 'attack' ? '#ff3a4a' : '#c89aff';
      if (game.actionMode === 'attack' || game.actionMode === 'ability')
        for (const t of game.targetTiles) fillTile(t.x, t.y, targetColor, 0.44);
      for (const t of game.aoePreview || []) fillTile(t.x, t.y, '#ffb03a', 0.58);
      // path preview dots
      if (game.pathPreview && game.pathPreview.length > 1) {
        ctx.fillStyle = '#ffffff';
        for (const step of game.pathPreview) {
          const c = tileCenter(step.x, step.y);
          ctx.beginPath(); ctx.arc(c.px, c.py, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    if (game.hoverTile) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      ctx.strokeRect(BOARD_X + game.hoverTile.x * TILE_W + 1.5,
        BOARD_Y + game.hoverTile.y * TILE_H + 1.5, TILE_W - 3, TILE_H - 3);
    }
    if (game.cursor) {
      ctx.strokeStyle = UI.gold; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(BOARD_X + game.cursor.x * TILE_W + 4,
        BOARD_Y + game.cursor.y * TILE_H + 4, TILE_W - 8, TILE_H - 8);
      ctx.setLineDash([]);
    }
  }
  drawUnitOnBoard(game, ctx, unit) {
    const cx = BOARD_X + unit.dispX * TILE_W + TILE_W / 2;
    const feetY = BOARD_Y + unit.dispY * TILE_H + TILE_H - 4;
    const isSelected = game.selected && game.selected.id === unit.id;
    const done = unit.side === 'hero' && unit.hasMoved && unit.hasActed && game.phase === 'player';
    // team ring
    ctx.strokeStyle = isSelected ? '#ffffff' : unit.side === 'hero' ? 'rgba(83,224,255,0.9)' : 'rgba(255,94,110,0.9)';
    ctx.lineWidth = isSelected ? 3.5 : 2.5;
    ctx.beginPath(); ctx.ellipse(cx, feetY + 2, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
    if (isSelected) {
      ctx.strokeStyle = 'rgba(255,233,163,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, feetY + 2, 29 + Math.sin(game.time * 5) * 2, 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    if (done) ctx.globalAlpha = 0.55;
    const lungeX = unit.lunge > 0 ? unit.facing * unit.lunge * 9 : 0;
    drawUnitFigure(ctx, unit, cx + lungeX, feetY, unit.boss ? 0.95 : 0.92, game.time);
    ctx.restore();
    // name + level
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 3;
    text(ctx, `${unit.name}${unit.side === 'hero' ? ' Lv' + unit.level : ''}`,
      cx, BOARD_Y + unit.dispY * TILE_H + 11, 10.5, '#ffffff', 'center', true);
    ctx.restore();
    // HP bar + shield segment
    const bw = unit.boss ? 64 : 46;
    hpBar(ctx, cx - bw / 2, feetY + 6, bw, 6, unit.hp / unit.maxHp,
      unit.side === 'hero' ? null : '#ff7a5e');
    if (unit.shield > 0) {
      ctx.fillStyle = '#6ee7ff';
      ctx.fillRect(cx - bw / 2, feetY + 4, Math.min(bw, unit.shield * 1.6), 2.5);
    }
    text(ctx, `${unit.hp}`, cx + bw / 2 + 3, feetY + 12, 10, '#ffffff', 'left', true);
    // status icons
    statusList(unit).slice(0, 5).forEach((st, i) => {
      const def = STATUS_DEFS[st.id];
      const ix = cx - bw / 2 + i * 15, iy = BOARD_Y + unit.dispY * TILE_H + 15;
      ctx.fillStyle = 'rgba(8,12,26,0.85)';
      ctx.beginPath(); ctx.arc(ix + 6, iy + 6, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.color; ctx.lineWidth = 1.2; ctx.stroke();
      text(ctx, def.icon, ix + 6, iy + 10.5, 10, def.color, 'center', true);
    });
    if (done) text(ctx, '✓', cx + 20, feetY - 38, 17, UI.green, 'center', true);
    if (unit.boss) badge(ctx, cx - 34, BOARD_Y + unit.dispY * TILE_H - 14, '★ BOSS', '#e0b3ff');
  }
  drawParticles(game, ctx) {
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  drawFloaters(game, ctx) {
    for (const f of game.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.6);
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4;
      text(ctx, f.text, f.px, f.py, f.size || 19, f.color, 'center', true);
      ctx.restore();
    }
  }
  drawSidePanel(game, ctx, biome) {
    const x = PANEL_X, w = PANEL_W;
    panel(ctx, x, 58, w, 490);
    const unit = game.inspected || game.selected;
    if (unit) {
      drawPortrait(ctx, unit, x + 52, 116, 40, game.time);
      text(ctx, unit.name, x + 104, 100, 21, UI.text, 'left', true);
      text(ctx, `${unit.title} · Lv ${unit.level} · ${unit.role}`, x + 104, 122, 13.5, unit.accent, 'left', true);
      hpBar(ctx, x + 104, 132, 210, 13, unit.hp / unit.maxHp);
      text(ctx, `HP ${unit.hp}/${unit.maxHp}${unit.shield ? '  ⬟' + unit.shield : ''}`,
        x + 322, 143, 13, UI.text, 'left', true);
      const stats = [['ATK', unit.atk], ['DEF', unit.def], ['MAG', unit.mag], ['RES', unit.res],
        ['SPD', unit.spd], ['MOV', unit.mov], ['RNG', unit.range.join('–')],
        ['XP', unit.side === 'hero' ? unit.xp : unit.xpReward]];
      stats.forEach(([label, value], i) => {
        const sx = x + 16 + (i % 4) * 100, sy = 168 + Math.floor(i / 4) * 34;
        panel(ctx, sx, sy, 92, 28, 'rgba(24,36,66,0.9)', 'rgba(120,150,220,0.35)');
        text(ctx, label, sx + 8, sy + 19, 12, UI.muted, 'left', true);
        text(ctx, String(value), sx + 84, sy + 20, 16, UI.text, 'right', true);
      });
      const statuses = statusList(unit);
      text(ctx, statuses.length
        ? statuses.map(s => `${STATUS_DEFS[s.id].icon} ${STATUS_DEFS[s.id].name} ${s.turns}`).join('   ')
        : 'No status effects', x + 16, 252, 13,
        statuses.length ? '#ffd76e' : UI.muted, 'left', true);
      wrapText(ctx, unit.blurb, x + 16, 272, w - 32, 12.5, UI.muted, 16);
      if (unit.abilities.length)
        text(ctx, 'Abilities: ' + unit.abilities.map(id => abilityById(id).name).join(' · '),
          x + 16, 306, 12, UI.cyan, 'left', true);
      if (unit.special)
        text(ctx, `Special: ${unit.special.name}${unit.special.status ? ' (' + unit.special.status + ')' : ''}`,
          x + 16, 306, 12, '#ff9aa8', 'left', true);
    }
    // forecast box
    panel(ctx, x + 12, 318, w - 24, 74, 'rgba(46,26,20,0.9)', 'rgba(255,154,77,0.6)');
    text(ctx, '⚔ COMBAT FORECAST', x + 24, 340, 13, '#ffb37a', 'left', true);
    if (game.forecast) {
      const f = game.forecast;
      text(ctx, `${f.attacker.name} → ${f.defender.name}`, x + 24, 362, 15, UI.text, 'left', true);
      text(ctx, `${f.dmg} dmg · ${f.hit}% hit · ${f.crit}% crit` +
        (f.flank ? ` · flank ×${f.flank}` : '') + (f.heightDiff ? ` · height ${f.heightDiff > 0 ? '+' : ''}${f.heightDiff}` : '') +
        (f.kills ? ' · LETHAL!' : ''), x + 24, 382, 14, f.kills ? '#ffe95e' : UI.parchment, 'left', true);
    } else {
      text(ctx, 'Hover a foe in range to preview damage,', x + 24, 362, 13.5, UI.muted);
      text(ctx, 'hit %, crit, flanking and height bonuses.', x + 24, 380, 13.5, UI.muted);
    }
    // terrain + minimap + forces
    const tile = game.hoverTile || game.cursor;
    if (tile) {
      const terrain = TERRAIN[game.grid[tile.y][tile.x]];
      text(ctx, `Terrain: ${terrain.name}${terrain.elev ? ' ▲'.repeat(terrain.elev) : ''}` +
        `${terrain.def ? ` · +${terrain.def} DEF` : ''}${terrain.evade ? ` · +${terrain.evade} evade` : ''}`,
        x + 16, 416, 13.5, UI.parchment, 'left', true);
      wrapText(ctx, terrain.desc, x + 16, 434, 250, 12, UI.muted, 15);
    }
    this.drawMinimap(game, ctx, x + w - 128, 402, biome);
    const heroes = game.units.filter(u => u.hp > 0 && u.side === 'hero').length;
    const foes = game.units.filter(u => u.hp > 0 && u.side === 'enemy').length;
    text(ctx, `Company ${heroes}  ·  Foes ${foes}  ·  Kills ${game.kills}`, x + 16, 478, 14, UI.text, 'left', true);
    wrapText(ctx, game.intro || '', x + 16, 500, w - 32, 12.5, UI.muted, 16);
    button(game, ctx, 'help', x + 16, 512, 92, 30, '? Help [H]', { size: 13 });
    button(game, ctx, 'codex', x + 116, 512, 104, 30, '📖 Codex', { size: 13 });
    button(game, ctx, 'sound', x + 228, 512, 92, 30, game.sound.enabled ? '🔊 Sound' : '🔇 Muted', { size: 13 });
    button(game, ctx, 'music', x + 328, 512, 80, 30, game.sound.musicOn ? '♪ Music' : '♪ Off', { size: 13 });
  }
  drawMinimap(game, ctx, x, y, biome) {
    const cw = 9, ch = 9;
    panel(ctx, x - 6, y - 18, GRID_W * cw + 12, GRID_H * ch + 26, 'rgba(10,16,34,0.9)');
    text(ctx, 'CHART', x, y - 5, 10, UI.muted, 'left', true);
    for (let ty = 0; ty < GRID_H; ty++) for (let tx = 0; tx < GRID_W; tx++) {
      const t = game.grid[ty][tx];
      ctx.fillStyle = t === 'water' ? biome.water : t === 'forest' ? biome.tree
        : t === 'wall' ? '#555' : t === 'lava' ? '#ff6a2a' : t === 'shrine' ? '#ffe9a3'
        : (tx + ty) % 2 ? biome.ground[0] : biome.ground[1];
      ctx.fillRect(x + tx * cw, y + ty * ch, cw - 1, ch - 1);
    }
    for (const unit of game.units) {
      if (unit.hp <= 0) continue;
      ctx.fillStyle = unit.boss ? '#e0b3ff' : unit.side === 'hero' ? '#53e0ff' : '#ff5e6e';
      ctx.beginPath();
      ctx.arc(x + unit.x * cw + 4, y + unit.y * ch + 4, unit.boss ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawBottomBar(game, ctx) {
    panel(ctx, 10, 556, VIEW_W - 20, 156, 'rgba(10,16,34,0.92)');
    // combat log
    text(ctx, '📜 CHRONICLE', 24, 580, 13, UI.gold, 'left', true);
    game.log.slice(-6).forEach((line, i) => {
      text(ctx, line.length > 62 ? line.slice(0, 61) + '…' : line, 24, 602 + i * 17, 12.5,
        i === Math.min(5, game.log.length - 1) ? UI.text : UI.muted);
    });
    // action cards
    const unit = game.selected;
    const canAct = game.phase === 'player' && unit && unit.side === 'hero' && !unit.hasActed;
    const cards = [{ id: 'act:attack', icon: '⚔', name: 'Attack', sub: unit ? `RNG ${unit.range.join('–')}` : '',
      active: game.actionMode === 'attack', disabled: !canAct }];
    if (unit) for (const abilityId of unit.abilities) {
      const ability = abilityById(abilityId);
      const cd = unit.cooldowns[abilityId] || 0;
      cards.push({ id: 'act:ability:' + abilityId, icon: ability.icon, name: ability.name,
        sub: cd ? `cooldown ${cd}` : `RNG ${ability.range.join('–')}${ability.radius ? ' · AoE' : ''}`,
        color: ability.color, active: game.activeAbilityId === abilityId,
        disabled: !canAct || cd > 0, desc: ability.desc });
    }
    cards.slice(0, 4).forEach((card, i) => {
      const cx = 448 + i * 140;
      panel(ctx, cx, 568, 132, 96, card.active ? 'rgba(90,64,20,0.95)' : 'rgba(22,34,64,0.95)',
        card.active ? '#ffe9a3' : 'rgba(120,150,220,0.4)');
      text(ctx, card.icon, cx + 66, 606, 30, card.disabled ? '#5a6a8a' : (card.color || '#ffd76e'), 'center', true);
      const nameSize = card.name.length > 15 ? 12 : 13.5;
      text(ctx, card.name, cx + 66, 628, nameSize, card.disabled ? '#6a7690' : UI.text, 'center', true);
      text(ctx, card.sub, cx + 66, 646, 11.5, UI.muted, 'center');
      text(ctx, `[${i + 1}]`, cx + 10, 586, 11, UI.muted, 'left', true);
      if (!card.disabled) game.buttons.push({ id: card.id, x: cx, y: 568, w: 132, h: 96 });
    });
    const hoveredCard = cards.find((card, i) => game.hover &&
      game.hover.px >= 448 + i * 140 && game.hover.px <= 448 + i * 140 + 132 &&
      game.hover.py >= 568 && game.hover.py <= 664);
    text(ctx, hoveredCard && hoveredCard.desc ? hoveredCard.desc
      : 'Click hero → cyan tiles move · red tiles attack · Tab cycles · Esc cancels',
      448, 686, 12.5, UI.muted);
    // command buttons
    button(game, ctx, 'endTurn', 1024, 568, 232, 52,
      game.phase === 'player' ? '▶ END TURN  [E]' : 'ENEMY PHASE…',
      { size: 18, disabled: game.phase !== 'player',
        fill: 'rgba(122,84,18,0.95)' });
    button(game, ctx, 'undo', 1024, 628, 112, 36, '↩ Undo [U]', { size: 13, disabled: !game.undoSnapshot });
    button(game, ctx, 'wait', 1144, 628, 112, 36, 'Wait [F]', { size: 13, disabled: !canAct && !(unit && !unit.hasMoved) });
    button(game, ctx, 'menu', 1024, 672, 112, 30, '☰ Campaign', { size: 12.5 });
    button(game, ctx, 'pause', 1144, 672, 112, 30, game.paused ? '▶ Resume' : '⏸ Pause [P]', { size: 12.5 });
    if (game.paused) {
      ctx.fillStyle = 'rgba(4,6,14,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      titleText(ctx, 'PAUSED', VIEW_W / 2, 350, 54);
      text(ctx, 'Press P or click Resume', VIEW_W / 2, 386, 17, UI.muted, 'center');
    }
  }
}
function poly2(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function circ2(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
export { unitAt };
