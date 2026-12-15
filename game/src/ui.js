// ui.js — shared canvas widgets: panels, buttons (registered for clicks), bars, text.
import { BOARD_X, BOARD_Y, TILE_W, TILE_H, UI, FONT_UI, FONT_TITLE } from './config.js';

export function tileCenter(x, y) {
  return { px: BOARD_X + x * TILE_W + TILE_W / 2, py: BOARD_Y + y * TILE_H + TILE_H / 2 };
}
export function tileAtPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE_W);
  const y = Math.floor((py - BOARD_Y) / TILE_H);
  return (x >= 0 && y >= 0 && x < 12 && y < 8) ? { x, y } : null;
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = UI.panel, stroke = 'rgba(232,193,90,0.45)') {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
}
export function text(ctx, str, x, y, size = 14, color = UI.text, align = 'left', bold = false, font = FONT_UI) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
export function titleText(ctx, str, x, y, size, color = UI.goldBright, align = 'center') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  text(ctx, str, x, y, size, color, align, true, FONT_TITLE);
  ctx.restore();
}
export function wrapText(ctx, str, x, y, maxWidth, size = 13, color = UI.muted, lineHeight = 17, align = 'left') {
  ctx.font = `${size}px ${FONT_UI}`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, align); yy += lineHeight; line = word;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color, align);
  return yy + lineHeight;
}
// Draws a button and registers its rect on game.buttons for input handling.
export function button(game, ctx, id, x, y, w, h, label, opts = {}) {
  const hover = game.hover && game.hover.px >= x && game.hover.px <= x + w &&
    game.hover.py >= y && game.hover.py <= y + h;
  const disabled = !!opts.disabled;
  const active = !!opts.active;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = disabled ? 'rgba(40,48,70,0.85)'
    : active ? 'rgba(232,193,90,0.92)'
    : hover ? 'rgba(64,84,140,0.95)' : (opts.fill || 'rgba(28,40,72,0.92)');
  ctx.fill();
  ctx.strokeStyle = active ? '#fff3c8' : 'rgba(232,193,90,0.55)';
  ctx.lineWidth = active ? 2 : 1.2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 15) * 0.36, opts.size || 15,
    disabled ? '#6a7690' : active ? '#241a08' : UI.text, 'center', true);
  if (!disabled) game.buttons.push({ id, x, y, w, h });
  return hover;
}
export function hpBar(ctx, x, y, w, h, frac, color = null) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fill();
  const c = color || (frac > 0.5 ? '#6ee88a' : frac > 0.25 ? '#ffc46b' : '#ff5e6e');
  if (frac > 0) {
    roundRect(ctx, x + 1, y + 1, Math.max(h - 2, (w - 2) * Math.min(1, frac)), h - 2, (h - 2) / 2);
    ctx.fillStyle = c; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
}
export function badge(ctx, x, y, label, color) {
  ctx.font = `700 12px ${FONT_UI}`;
  const w = ctx.measureText(label).width + 18;
  roundRect(ctx, x, y, w, 22, 11);
  ctx.fillStyle = 'rgba(10,16,34,0.85)'; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, label, x + w / 2, y + 15, 12, color, 'center', true);
  return w;
}
export function starfield(ctx, w, h, time, seed = 7) {
  for (let i = 0; i < 130; i++) {
    const x = ((i * 173 + seed * 57) % 1280) / 1280 * w;
    const y = ((i * 97 + seed * 31) % 720) / 720 * h;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillStyle = `rgba(255,244,200,${0.5 * tw})`;
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
}
