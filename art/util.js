export const TAU = Math.PI * 2;
export const FONT_BODY = '"Be Vietnam Pro", "Segoe UI", sans-serif';
export const FONT_TITLE = '"Lora", Georgia, "Times New Roman", serif';
export const FONT_GLYPH = '"Noto Serif CJK SC", "Songti SC", "SimSun", "Lora", serif';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOut = (t) => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};

function rgbOf(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}
export function rgba(hex, a = 1) {
  const c = rgbOf(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
export function mixHex(a, b, t) {
  const x = rgbOf(a), y = rgbOf(b);
  const k = clamp(t, 0, 1);
  return '#' + [0, 1, 2].map((i) => Math.round(lerp(x[i], y[i], k)).toString(16).padStart(2, '0')).join('');
}
export function shade(hex, amt) {
  return amt >= 0 ? mixHex(hex, '#ffffff', amt) : mixHex(hex, '#000000', -amt);
}
export function withAlpha(hex, a) {
  return rgba(hex, a);
}

export function ell(ctx, x, y, rx, ry, fill = null, stroke = null, lw = 2, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function circ(ctx, x, y, r, fill = null, stroke = null, lw = 2) {
  ell(ctx, x, y, r, r, fill, stroke, lw);
}

export function rr(ctx, x, y, w, h, r, fill = null, stroke = null, lw = 2) {
  const k = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function poly(ctx, pts, fill = null, stroke = null, lw = 2, close = true) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}

export function line(ctx, x1, y1, x2, y2, color, lw = 2, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.stroke();
}

// Đường cong mềm qua 3 điểm, dùng cho đuôi, dây lụa, cổ rắn.
export function curve(ctx, pts, color, lw, cap = 'round') {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) {
    ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function taperedCurve(ctx, pts, color, w0, w1) {
  if (pts.length < 2) return;
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const t = i / (n - 1);
    const w = lerp(w0, w1, t);
    const p = pts[i], q = pts[i + 1];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    ctx.beginPath();
    ctx.moveTo(i === 0 ? p[0] : (pointsMid(pts, i)[0]), i === 0 ? p[1] : pointsMid(pts, i)[1]);
    ctx.quadraticCurveTo(p[0], p[1], mx, my);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}
function pointsMid(pts, i) {
  return [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2];
}

// Vẽ đường gấp khúc kiểu tia sét.
export function boltPoints(x1, y1, x2, y2, jag = 16, rand = Math.random) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const segs = Math.max(3, Math.floor(len / 26));
  const pts = [[x1, y1]];
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rand() - 0.5) * jag * 2 * (1 - Math.abs(t - 0.5));
    pts.push([x1 + dx * t + nx * off, y1 + dy * t + ny * off]);
  }
  pts.push([x2, y2]);
  return pts;
}

// Ảnh sáng mềm dùng cache để tránh shadowBlur nặng.
const glowCache = new Map();
export function glowSprite(color, core = '#ffffff') {
  const key = color + '|' + core;
  let c = glowCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grd.addColorStop(0, rgba(core, 0.95));
  grd.addColorStop(0.22, rgba(color, 0.75));
  grd.addColorStop(0.55, rgba(color, 0.25));
  grd.addColorStop(1, rgba(color, 0));
  g.fillStyle = grd;
  g.fillRect(0, 0, 96, 96);
  glowCache.set(key, c);
  return c;
}
export function drawGlow(ctx, color, x, y, size, alpha = 1, core = '#ffffff') {
  if (alpha <= 0.01) return;
  const s = glowSprite(color, core);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(s, x - size / 2, y - size / 2, size, size);
  ctx.restore();
}

export function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function rngFrom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
