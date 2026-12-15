// sprites.js — every unit drawn procedurally: silhouettes, weapons, team colours.
// No image assets; a knight, a serpent and the Sovereign are all canvas paths.
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
export function drawWeapon(ctx, weapon, x, y, s, facing, accent) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * s, s);
  const steel = '#dfe8f4', wood = '#7a5230';
  switch (weapon) {
    case 'sword': limb(ctx, 0, 0, 4, -3, 3, wood); poly(ctx, [[3,-4],[20,-16],[22,-12],[7,0]], steel);
      limb(ctx, 1, -6, 7, 2, 2.5, '#e8c15a'); break;
    case 'dagger': poly(ctx, [[2,-2],[15,-10],[16,-6],[5,2]], steel); limb(ctx, -2, 2, 3, -2, 3, '#2a2a3a'); break;
    case 'bow': ctx.strokeStyle = wood; ctx.lineWidth = 3; ctx.beginPath();
      ctx.arc(6, -8, 15, -1.25, 1.25); ctx.stroke();
      limb(ctx, 11, -21, 11, 5, 1, '#eef2ff'); limb(ctx, -4, -8, 16, -8, 2, steel);
      poly(ctx, [[16,-11],[21,-8],[16,-5]], accent); break;
    case 'staff': limb(ctx, 2, 10, 8, -26, 3.5, wood); circ(ctx, 9, -29, 6, accent);
      circ(ctx, 9, -29, 10, 'rgba(200,154,255,0.25)'); break;
    case 'orb': circ(ctx, 8, -14, 7, accent); circ(ctx, 8, -14, 11, 'rgba(140,220,255,0.22)');
      circ(ctx, 5, -17, 2.5, '#ffffff'); break;
    case 'flask': circ(ctx, 8, -8, 7, '#ff8a3d'); limb(ctx, 8, -14, 8, -20, 4, '#c86a2a');
      circ(ctx, 5, -10, 2, '#ffe9a3'); break;
    case 'lance': limb(ctx, -8, 8, 22, -18, 3.5, wood); poly(ctx, [[20,-20],[30,-26],[24,-14]], steel);
      poly(ctx, [[14,-12],[22,-16],[16,-6]], accent); break;
    case 'hammer': limb(ctx, 0, 6, 8, -16, 4, wood);
      ctx.fillStyle = '#9aa6b8'; ctx.fillRect(0, -26, 18, 11);
      ctx.fillStyle = accent; ctx.fillRect(6, -26, 3, 11); break;
    case 'sickle': ctx.strokeStyle = steel; ctx.lineWidth = 3.5; ctx.beginPath();
      ctx.arc(8, -10, 10, 0.4, 3.6); ctx.stroke(); limb(ctx, 0, 2, 4, -6, 3, wood); break;
    case 'wrench': limb(ctx, 0, 4, 10, -12, 4, '#9aa6b8'); circ(ctx, 12, -15, 6, '#9aa6b8');
      circ(ctx, 14, -17, 3.5, 'rgba(0,0,0,0)'); break;
    case 'claw': for (let i = -1; i <= 1; i++) poly(ctx, [[2,i*4],[16,i*6-2],[4,i*4+3]], steel); break;
    case 'club': limb(ctx, 0, 4, 10, -14, 7, wood); circ(ctx, 12, -17, 7, '#5c3a22'); break;
    case 'fang': poly(ctx, [[0,-4],[14,-2],[2,3]], '#ffffff'); poly(ctx, [[0,4],[12,7],[1,9]], '#e8e8d8'); break;
    case 'fist': circ(ctx, 8, -6, 9, '#7a8a76'); circ(ctx, 4, -10, 4, '#93a58c'); break;
    case 'mortar': limb(ctx, -4, 8, 14, -16, 10, '#4a3a2e'); circ(ctx, 15, -17, 6, '#2a2018');
      circ(ctx, -6, 10, 6, '#6e5a42'); break;
    default: break;
  }
  ctx.restore();
}
function drawHeadgear(ctx, body, cx, cy, s, color, accent, hero) {
  if (body === 'knight' || body === 'warden') {
    poly(ctx, [[cx-9*s,cy+2*s],[cx-9*s,cy-8*s],[cx,cy-13*s],[cx+9*s,cy-8*s],[cx+9*s,cy+2*s]], '#aebdd2');
    ctx.fillStyle = '#39445c'; ctx.fillRect(cx-7*s, cy-3*s, 14*s, 3*s);
    poly(ctx, [[cx,cy-13*s],[cx+3*s,cy-22*s],[cx+10*s,cy-16*s],[cx+4*s,cy-11*s]], accent);
  } else if (body === 'hood' || body === 'assassin' || body === 'druid') {
    poly(ctx, [[cx-10*s,cy+6*s],[cx-8*s,cy-9*s],[cx,cy-14*s],[cx+9*s,cy-8*s],[cx+10*s,cy+6*s],[cx+4*s,cy+1*s],[cx-4*s,cy+1*s]], shade(color, -18));
    if (body === 'druid') { circ(ctx, cx-8*s, cy-8*s, 3*s, '#8ee63f'); circ(ctx, cx+8*s, cy-6*s, 2.5*s, '#c4e88a'); }
  } else if (body === 'mage' || body === 'seer') {
    poly(ctx, [[cx-13*s,cy-4*s],[cx+13*s,cy-4*s],[cx+3*s,cy-9*s],[cx-2*s,cy-26*s],[cx-7*s,cy-8*s]], shade(color, -12));
    circ(ctx, cx-2*s, cy-26*s, 3*s, accent);
    ctx.fillStyle = accent; ctx.fillRect(cx-9*s, cy-7*s, 18*s, 3*s);
  } else if (body === 'oracle') {
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5*s;
    ctx.beginPath(); ctx.arc(cx, cy-11*s, 8*s, Math.PI, 0); ctx.stroke();
    circ(ctx, cx, cy-19*s, 3*s, accent);
    poly(ctx, [[cx-10*s,cy+8*s],[cx-9*s,cy-8*s],[cx-4*s,cy-4*s],[cx-5*s,cy+8*s]], shade(color, -25));
    poly(ctx, [[cx+10*s,cy+8*s],[cx+9*s,cy-8*s],[cx+4*s,cy-4*s],[cx+5*s,cy+8*s]], shade(color, -25));
  } else if (body === 'lancer') {
    poly(ctx, [[cx-9*s,cy+2*s],[cx-8*s,cy-9*s],[cx+8*s,cy-9*s],[cx+9*s,cy+2*s]], '#c8a83a');
    poly(ctx, [[cx-2*s,cy-9*s],[cx+14*s,cy-20*s],[cx+16*s,cy-12*s],[cx+2*s,cy-7*s]], '#ffffff');
    ctx.fillStyle = '#39445c'; ctx.fillRect(cx-6*s, cy-3*s, 12*s, 3*s);
  } else if (body === 'alchemist' || body === 'artificer') {
    circ(ctx, cx-5*s, cy-4*s, 4.5*s, '#39445c'); circ(ctx, cx+5*s, cy-4*s, 4.5*s, '#39445c');
    circ(ctx, cx-5*s, cy-4*s, 2.5*s, '#8ad8ff'); circ(ctx, cx+5*s, cy-4*s, 2.5*s, '#8ad8ff');
    limb(ctx, cx-10*s, cy-4*s, cx+10*s, cy-4*s, 2*s, '#2a2018');
    if (body === 'artificer') { circ(ctx, cx, cy-13*s, 4*s, accent); }
    else poly(ctx, [[cx-8*s,cy-9*s],[cx+8*s,cy-9*s],[cx+5*s,cy-14*s],[cx-5*s,cy-14*s]], shade(color, -20));
  } else if (!hero) {
    // enemy horns / crown
    poly(ctx, [[cx-8*s,cy-6*s],[cx-14*s,cy-16*s],[cx-4*s,cy-11*s]], '#2a2030');
    poly(ctx, [[cx+8*s,cy-6*s],[cx+14*s,cy-16*s],[cx+4*s,cy-11*s]], '#2a2030');
  }
}
// Draws a unit figure centred at cx with feet at feetY. scale 1 ≈ 54px tall.
export function drawUnitFigure(ctx, unit, cx, feetY, scale = 1, time = 0) {
  const s = scale * (unit.boss ? 1.55 : unit.body === 'brute' || unit.body === 'golem' ? 1.22 : 1);
  const bob = unit.flying ? Math.sin(time * 3 + unit.id) * 3 : Math.sin(time * 2 + unit.id * 1.7) * 0.8;
  const baseY = feetY + bob;
  const hero = unit.side === 'hero';
  const flash = unit.flash > 0.4;
  const main = flash ? '#ffffff' : unit.color;
  const dark = flash ? '#e8e8e8' : shade(unit.color, -34);
  const light = flash ? '#ffffff' : shade(unit.color, 34);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, feetY + 3, 17 * s, 5.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (unit.body === 'serpent') {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 ? dark : main;
      ctx.beginPath(); ctx.ellipse(cx - 8 * s + i * 8 * s, baseY - 4 * s - (i === 2 ? 8 * s : 0),
        (13 - i * 2.5) * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    circ(ctx, cx + 13 * s, baseY - 20 * s, 8 * s, light);
    circ(ctx, cx + 16 * s, baseY - 22 * s, 2 * s, '#ffe95e');
    limb(ctx, cx + 20 * s, baseY - 17 * s, cx + 27 * s, baseY - 15 * s, 2 * s, '#ff5e7a');
    return;
  }
  if (unit.body === 'bat' || unit.body === 'imp') {
    const flap = Math.sin(time * 9 + unit.id) * 8 * s;
    poly(ctx, [[cx-4*s,baseY-26*s],[cx-30*s,baseY-40*s-flap],[cx-24*s,baseY-22*s],[cx-28*s,baseY-14*s],[cx-8*s,baseY-16*s]], dark);
    poly(ctx, [[cx+4*s,baseY-26*s],[cx+30*s,baseY-40*s-flap],[cx+24*s,baseY-22*s],[cx+28*s,baseY-14*s],[cx+8*s,baseY-16*s]], dark);
  }
  if (unit.body === 'sentry') {
    ctx.fillStyle = dark; ctx.fillRect(cx - 13 * s, baseY - 26 * s, 26 * s, 24 * s);
    ctx.fillStyle = main; ctx.fillRect(cx - 13 * s, baseY - 26 * s, 26 * s, 7 * s);
    circ(ctx, cx, baseY - 15 * s, 6 * s, unit.accent);
    circ(ctx, cx, baseY - 15 * s, 2.5 * s, '#fff');
    limb(ctx, cx + 10 * s, baseY - 22 * s, cx + 26 * s, baseY - 30 * s, 6 * s, '#4a3a2e');
    circ(ctx, cx - 9 * s, baseY - 1 * s, 5 * s, '#39445c'); circ(ctx, cx + 9 * s, baseY - 1 * s, 5 * s, '#39445c');
    return;
  }
  if (unit.body === 'mortar') {
    circ(ctx, cx - 11 * s, baseY - 4 * s, 7 * s, '#4a3a2e');
    circ(ctx, cx + 11 * s, baseY - 4 * s, 7 * s, '#4a3a2e');
    ctx.fillStyle = dark; ctx.fillRect(cx - 13 * s, baseY - 18 * s, 26 * s, 12 * s);
    limb(ctx, cx, baseY - 16 * s, cx + 16 * s, baseY - 38 * s, 12 * s, '#5c4a3a');
    circ(ctx, cx + 17 * s, baseY - 39 * s, 7 * s, '#241a12');
    circ(ctx, cx - 6 * s, baseY - 24 * s, 6 * s, '#c8b8a0');
    circ(ctx, cx - 4 * s, baseY - 25 * s, 1.6 * s, '#ff5e6e');
    return;
  }
  const wraith = unit.body === 'wraith';
  if (wraith) ctx.globalAlpha = 0.88;
  // cape / cloak
  const capeColor = unit.boss ? '#1a0b30' : dark;
  poly(ctx, [[cx-13*s,baseY],[cx-9*s,baseY-34*s],[cx+9*s,baseY-34*s],[cx+14*s,baseY],
    [cx+7*s,baseY-5*s],[cx,baseY],[cx-7*s,baseY-5*s]], capeColor);
  // body / armour
  const bulk = unit.body === 'brute' || unit.body === 'golem' ? 13 : 9.5;
  poly(ctx, [[cx-bulk*s,baseY-2*s],[cx-(bulk-2)*s,baseY-32*s],[cx+(bulk-2)*s,baseY-32*s],[cx+bulk*s,baseY-2*s]], main);
  poly(ctx, [[cx-(bulk-2)*s,baseY-32*s],[cx,baseY-32*s],[cx,baseY-2*s],[cx-bulk*s,baseY-2*s]], light);
  // belt + chest emblem
  ctx.fillStyle = hero ? '#e8c15a' : '#3a2a3a';
  ctx.fillRect(cx - (bulk - 1) * s, baseY - 15 * s, (bulk * 2 - 2) * s, 3.5 * s);
  circ(ctx, cx, baseY - 24 * s, 3.6 * s, unit.accent);
  if (unit.body === 'golem') {
    circ(ctx, cx - 15 * s, baseY - 28 * s, 8 * s, dark); circ(ctx, cx + 15 * s, baseY - 28 * s, 8 * s, dark);
    circ(ctx, cx, baseY - 24 * s, 5 * s, '#8affc1');
  }
  // arms
  const armY = baseY - 28 * s;
  limb(ctx, cx - (bulk - 2) * s, armY, cx - (bulk + 4) * s, baseY - 14 * s, 5.5 * s, dark);
  limb(ctx, cx + (bulk - 2) * s, armY, cx + (bulk + 4) * s, baseY - 16 * s, 5.5 * s, dark);
  // shield for knight / warden
  if (unit.body === 'knight' || unit.body === 'warden') {
    poly(ctx, [[cx-20*s,baseY-30*s],[cx-8*s,baseY-30*s],[cx-8*s,baseY-12*s],[cx-14*s,baseY-5*s],[cx-20*s,baseY-12*s]], '#aebdd2');
    poly(ctx, [[cx-18*s,baseY-28*s],[cx-10*s,baseY-28*s],[cx-10*s,baseY-14*s],[cx-14*s,baseY-8*s],[cx-18*s,baseY-14*s]], main);
    circ(ctx, cx - 14 * s, baseY - 20 * s, 3 * s, unit.accent);
  }
  drawWeapon(ctx, unit.weapon, cx + (bulk + 4) * s, baseY - 16 * s, s, unit.facing || 1, unit.accent);
  // head
  const headY = baseY - 40 * s;
  circ(ctx, cx, headY, 8.5 * s, hero ? '#f0c8a0' : (wraith ? '#b8d8f0' : '#c8b8a8'));
  if (!hero) { // glowing enemy eyes
    circ(ctx, cx - 3.2 * s, headY - 0.5 * s, 1.7 * s, unit.accent);
    circ(ctx, cx + 3.2 * s, headY - 0.5 * s, 1.7 * s, unit.accent);
  } else {
    circ(ctx, cx - 3 * s, headY - 0.5 * s, 1.3 * s, '#26304a');
    circ(ctx, cx + 3 * s, headY - 0.5 * s, 1.3 * s, '#26304a');
  }
  drawHeadgear(ctx, unit.body, cx, headY, s, unit.color, unit.accent, hero);
  if (unit.boss) {
    // crown of unmapped stars + halo ring
    ctx.strokeStyle = 'rgba(224,179,255,0.8)'; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.ellipse(cx, headY - 18 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = -2; i <= 2; i++)
      poly(ctx, [[cx+(i*6-2.5)*s,headY-10*s],[cx+i*6*s,headY-(20-Math.abs(i)*3)*s],[cx+(i*6+2.5)*s,headY-10*s]], '#e8c15a');
    circ(ctx, cx, headY - 24 * s, 4 * s, '#e0b3ff');
  }
  if (wraith) ctx.globalAlpha = 1;
}
// Small bust portrait for turn ribbon / roster cards.
export function drawPortrait(ctx, unit, cx, cy, r, time = 0) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  grad.addColorStop(0, shade(unit.color, 30)); grad.addColorStop(1, shade(unit.color, -45));
  ctx.fillStyle = grad; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  drawUnitFigure(ctx, unit, cx, cy + r * 1.25, r / 30, time);
  ctx.restore();
  ctx.strokeStyle = unit.side === 'hero' ? '#e8c15a' : '#ff5e6e';
  ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
}
