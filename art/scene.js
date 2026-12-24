import { TAU, clamp, lerp, rgba, mixHex, shade, rngFrom, hash2, drawGlow, easeInOut } from './util.js';
import { TIME_PHASES, TIME_PHASE_SECONDS, REGIONS } from '../data.js';

const W_MT = 1400, H_MT = 300, TILE = 384, PATTERN = 384;
const LAYERS = [
  { B: 36, A1: 96, A2: 44, A3: 15, ph: [0.4, 1.9, 0.2], seed: 11 },
  { B: 86, A1: 78, A2: 38, A3: 16, ph: [2.1, 0.5, 3.0], seed: 29 },
  { B: 126, A1: 62, A2: 32, A3: 14, ph: [4.0, 2.6, 1.2], seed: 47 },
];
const blobCache = new Map();
let assets = null;

export function softBlob(color) {
  let c = blobCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, rgba(color, 0.95));
  grd.addColorStop(0.45, rgba(color, 0.5));
  grd.addColorStop(1, rgba(color, 0));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  blobCache.set(color, c);
  return c;
}
export function drawBlob(ctx, color, x, y, size, alpha = 1) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(softBlob(color), x - size / 2, y - size / 2, size, size);
  ctx.restore();
}

function ridgeY(x, spec) {
  const t = (x / W_MT) * TAU;
  return spec.B + spec.A1 * (0.5 - 0.5 * Math.sin(2 * t + spec.ph[0]))
    + spec.A2 * (0.5 - 0.5 * Math.sin(5 * t + spec.ph[1]))
    + spec.A3 * (0.5 - 0.5 * Math.sin(9 * t + spec.ph[2]));
}

function buildMountain(phase, layerIdx, colors) {
  const spec = LAYERS[layerIdx];
  const c = document.createElement('canvas');
  c.width = W_MT; c.height = H_MT;
  const g = c.getContext('2d');
  // Một dãy núi xa phía sau để tạo chiều sâu.
  if (layerIdx < 2) {
    g.beginPath();
    g.moveTo(0, H_MT);
    for (let x = 0; x <= W_MT; x += 14) {
      const y = ridgeY(x + 210, { ...spec, B: spec.B - 18 + layerIdx * 10, A1: spec.A1 * 0.82, A2: spec.A2 * 1.15 });
      g.lineTo(x, y);
    }
    g.lineTo(W_MT, H_MT);
    g.closePath();
    g.fillStyle = rgba(shade(colors, layerIdx === 0 ? 0.1 : -0.08), 0.55);
    g.fill();
  }
  g.beginPath();
  g.moveTo(0, H_MT);
  for (let x = 0; x <= W_MT; x += 7) g.lineTo(x, ridgeY(x, spec));
  g.lineTo(W_MT, H_MT);
  g.closePath();
  const grd = g.createLinearGradient(0, spec.B, 0, H_MT);
  grd.addColorStop(0, rgba(shade(colors, layerIdx === 0 ? 0.24 : 0.1), 0.97));
  grd.addColorStop(0.5, rgba(colors, 0.92));
  grd.addColorStop(0.82, rgba(shade(colors, -0.25), 0.5));
  grd.addColorStop(1, rgba(shade(colors, -0.35), 0));
  g.fillStyle = grd;
  g.fill();

  // Nét mực trên sống núi.
  g.beginPath();
  for (let x = 0; x <= W_MT; x += 10) {
    const y = ridgeY(x, spec) + 3;
    if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.strokeStyle = rgba(shade(colors, 0.38), 0.35);
  g.lineWidth = 2;
  g.stroke();

  // Rừng thông nhỏ trên lớp núi gần.
  if (layerIdx > 0) {
    const rnd = rngFrom(700 + spec.seed);
    g.fillStyle = rgba(shade(colors, -0.42), layerIdx === 1 ? 0.5 : 0.72);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W_MT;
      const y = ridgeY(x, spec) + 2;
      const h = 7 + rnd() * 10;
      g.beginPath();
      g.moveTo(x, y - h);
      g.lineTo(x + h * 0.36, y + 2);
      g.lineTo(x - h * 0.36, y + 2);
      g.closePath();
      g.fill();
    }
    // Vài nét mây vắt ngang lưng núi.
    for (let i = 0; i < 3; i++) {
      const y = 178 + i * 22;
      const gr = g.createLinearGradient(0, y, 0, y + 26);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.5, rgba(colors, 0.1));
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, y, W_MT, 28);
    }
  }
  return c;
}

function buildPattern(region, idx) {
  const c = document.createElement('canvas');
  c.width = c.height = PATTERN;
  const g = c.getContext('2d');
  const rnd = rngFrom(900 + idx * 37);
  const main = region.pattern;
  const accent = region.accent;
  const water = region.id === 'songe' || region.id === 'bientay';
  g.lineCap = 'round';
  const marks = water ? 64 : 84;
  for (let i = 0; i < marks; i++) {
    const x = 24 + rnd() * (PATTERN - 48);
    const y = 20 + rnd() * (PATTERN - 40);
    const k = rnd();
    if (water) {
      if (k < 0.62) {
        const w = 14 + rnd() * 26;
        g.beginPath();
        g.moveTo(x - w / 2, y);
        g.quadraticCurveTo(x - w / 4, y - 4, x, y);
        g.quadraticCurveTo(x + w / 4, y + 4, x + w / 2, y);
        g.strokeStyle = rgba(main, 0.12 + rnd() * 0.1);
        g.lineWidth = 1.4;
        g.stroke();
      } else if (k < 0.82) {
        g.fillStyle = rgba(accent, 0.14 + rnd() * 0.12);
        g.beginPath();
        g.ellipse(x, y, 1.4 + rnd() * 2, 1 + rnd() * 1.2, 0, 0, TAU);
        g.fill();
      } else {
        g.beginPath();
        g.arc(x, y, 3 + rnd() * 5, 0.2, Math.PI - 0.2);
        g.strokeStyle = rgba(main, 0.16);
        g.lineWidth = 1.3;
        g.stroke();
      }
    } else if (k < 0.4) {
      // Bụi cỏ.
      const n = 3 + Math.floor(rnd() * 3);
      g.strokeStyle = rgba(main, 0.13 + rnd() * 0.1);
      g.lineWidth = 1.3;
      for (let j = 0; j < n; j++) {
        g.beginPath();
        g.moveTo(x + (j - n / 2) * 2.2, y);
        g.quadraticCurveTo(x + (j - n / 2) * 4, y - 6, x + (j - n / 2) * 6 + (rnd() - 0.5) * 5, y - 9 - rnd() * 5);
        g.stroke();
      }
    } else if (k < 0.65) {
      g.fillStyle = rgba(main, 0.1 + rnd() * 0.08);
      g.beginPath();
      g.ellipse(x, y, 2 + rnd() * 5, 1 + rnd() * 2.4, rnd() * 3, 0, TAU);
      g.fill();
    } else if (k < 0.84) {
      g.beginPath();
      g.moveTo(x - 10 - rnd() * 12, y);
      g.quadraticCurveTo(x, y - 5 - rnd() * 4, x + 9 + rnd() * 12, y + 2);
      g.strokeStyle = rgba(main, 0.1 + rnd() * 0.08);
      g.lineWidth = 1.2;
      g.stroke();
    } else {
      g.strokeStyle = rgba(accent, 0.12 + rnd() * 0.08);
      g.lineWidth = 1;
      const s = 2.5 + rnd() * 2.5;
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.strokeRect(-s, -s, s * 2, s * 2);
      g.restore();
    }
  }
  return c;
}

export function phasePaletteAt(t) {
  const f = (((t / TIME_PHASE_SECONDS) % 4) + 4) % 4;
  const i = Math.floor(f);
  const frac = f - i;
  const a = TIME_PHASES[i], b = TIME_PHASES[(i + 1) % 4];
  const k = easeInOut(frac);
  return {
    sky: [mixHex(a.sky[0], b.sky[0], k), mixHex(a.sky[1], b.sky[1], k), mixHex(a.sky[2], b.sky[2], k)],
    sun: mixHex(a.sun, b.sun, k), sunGlow: mixHex(a.sunGlow, b.sunGlow, k),
    far: mixHex(a.far, b.far, k), mid: mixHex(a.mid, b.mid, k), near: mixHex(a.near, b.near, k),
    haze: mixHex(a.haze, b.haze, k), cloud: mixHex(a.cloud, b.cloud, k),
    night: lerp(a.night, b.night, k), star: lerp(a.star, b.star, k),
    phaseIdx: i, phaseFrac: frac, name: a.name, nextName: b.name,
  };
}
export function phaseNameAt(t) {
  const p = phasePaletteAt(t);
  return p.phaseFrac < 0.42 ? p.name : p.nextName;
}

export function ensureSceneAssets() {
  if (assets) return assets;
  const mountains = [];
  for (let p = 0; p < 4; p++) {
    const cols = [TIME_PHASES[p].far, TIME_PHASES[p].mid, TIME_PHASES[p].near];
    mountains.push(cols.map((col, li) => buildMountain(p, li, col)));
  }
  const patterns = REGIONS.map((r, i) => buildPattern(r, i));
  const stars = [];
  const rnd = rngFrom(1337);
  for (let i = 0; i < 74; i++) stars.push({ x: rnd(), y: rnd(), s: 0.6 + rnd() * 1.5, ph: rnd() * TAU, sp: 0.7 + rnd() * 1.8 });
  const lanterns = [];
  for (let i = 0; i < 13; i++) lanterns.push({ x: rnd(), y: rnd(), sp: 0.5 + rnd() * 0.8, ph: rnd() * TAU, size: 7 + rnd() * 6 });
  assets = { mountains, patterns, stars, lanterns };
  return assets;
}

const mod = (v, m) => ((v % m) + m) % m;

export function drawBackdrop(ctx, w, h, opt = {}) {
  const { camX = 0, camY = 0, time = 0, horizon = h * 0.3, storm = 0 } = opt;
  const A = ensureSceneAssets();
  const p = phasePaletteAt(time);
  const skyH = horizon + 40;
  const sky = ctx.createLinearGradient(0, 0, 0, skyH);
  sky.addColorStop(0, p.sky[0]);
  sky.addColorStop(0.52, p.sky[1]);
  sky.addColorStop(1, p.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sao đêm.
  if (p.star > 0.02) {
    for (const s of A.stars) {
      const sx = mod(s.x * w - camX * 0.004, w);
      const sy = s.y * horizon * 0.82;
      const tw = 0.55 + 0.45 * Math.sin(time * s.sp + s.ph);
      ctx.globalAlpha = clamp(p.star * tw * 0.9, 0, 1);
      ctx.fillStyle = s.s > 1.6 ? '#fff4d3' : '#d7ecff';
      ctx.beginPath();
      ctx.arc(sx, sy, s.s, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Nhật / nguyệt.
  const r = clamp(Math.min(w, h) * 0.046, 22, 42);
  const sx = w * 0.73 - camX * 0.006;
  const sy = Math.max(r * 2.2, horizon * 0.36 + camY * 0.012);
  drawGlow(ctx, p.sunGlow, sx, sy, r * 8.5, 0.5 * (1 - storm * 0.55));
  ctx.save();
  ctx.globalAlpha = 1 - storm * 0.35;
  const disc = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
  disc.addColorStop(0, '#fffdf2');
  disc.addColorStop(0.55, p.sun);
  disc.addColorStop(1, p.sunGlow);
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba('#ffffff', 0.35);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sx, sy, r + 7, 0, TAU); ctx.stroke();
  if (p.night > 0.45) {
    // Trăng khuyết.
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = rgba(p.sky[0], clamp((p.night - 0.45) * 2.4, 0, 0.92));
    ctx.beginPath(); ctx.arc(sx + r * 0.42, sy - r * 0.24, r * 0.92, 0, TAU); ctx.fill();
    ctx.restore();
  } else {
    ctx.restore();
  }

  // Mây trời.
  for (let i = 0; i < 5; i++) {
    const cx = mod(i * w * 0.27 + w * 0.08 - camX * 0.014 + time * (2.2 + i * 0.5), w + 360) - 180;
    const cy = horizon * (0.2 + (i % 3) * 0.14);
    const size = 190 + i * 34;
    drawBlob(ctx, p.cloud, cx, cy, size, 0.13 + 0.05 * Math.sin(time * 0.3 + i));
    drawBlob(ctx, p.cloud, cx + size * 0.28, cy + 12, size * 0.68, 0.1);
  }

  // Núi xa, núi giữa, núi gần. Ảnh cache theo bốn sắc trời, chuyển mượt giữa hai sắc.
  const hs = clamp(horizon / 282, 0.58, 1.08);
  const i0 = p.phaseIdx, i1 = (i0 + 1) % 4, k = p.phaseFrac;
  const pars = [0.03, 0.075, 0.14];
  const baseY = horizon + 12;
  for (let li = 0; li < 3; li++) {
    const tw = W_MT * hs, th = H_MT * hs;
    const dy = baseY - th + camY * pars[li] * 0.22 + li * 1.5;
    const off = -camX * pars[li] - li * 170;
    const startX = -mod(off, tw) - tw;
    for (let x = startX; x < w + tw; x += tw) {
      ctx.globalAlpha = 1;
      ctx.drawImage(A.mountains[i0][li], x, dy, tw, th);
      if (k > 0.01) {
        ctx.globalAlpha = k * (li === 0 ? 0.95 : 0.92);
        ctx.drawImage(A.mountains[i1][li], x, dy, tw, th);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Màn sương nơi chân núi.
  const mist = ctx.createLinearGradient(0, horizon - 70, 0, horizon + 22);
  mist.addColorStop(0, rgba(p.haze, 0));
  mist.addColorStop(0.62, rgba(p.haze, 0.24 + p.night * 0.05));
  mist.addColorStop(1, rgba(p.haze, 0));
  ctx.fillStyle = mist;
  ctx.fillRect(0, horizon - 70, w, 96);

  if (storm > 0.01) {
    ctx.fillStyle = rgba('#030812', storm * 0.42);
    ctx.fillRect(0, 0, w, horizon + 30);
    for (let i = 0; i < 5; i++) {
      const cx = mod(i * w * 0.29 + time * 8, w + 300) - 150;
      drawBlob(ctx, '#1a2742', cx, horizon * (0.18 + (i % 2) * 0.14), 330 + i * 22, storm * 0.5);
      drawBlob(ctx, '#0a1324', cx + 40, horizon * 0.3, 260, storm * 0.45);
    }
  }
  return p;
}

export function drawGround(ctx, w, h, opt = {}) {
  const {
    horizon = h * 0.3, camX = 0, camY = 0, regionIdx = 0, prevRegionIdx = regionIdx,
    regionBlend = 1, night = 0, haze = '#d8e8e0', storm = 0,
  } = opt;
  const A = ensureSceneAssets();
  const y0 = horizon - 8;
  const cur = REGIONS[regionIdx], prev = REGIONS[prevRegionIdx];
  const fillGrad = (reg, alpha) => {
    if (alpha <= 0.01) return;
    const g = ctx.createLinearGradient(0, y0, 0, h);
    g.addColorStop(0, rgba(reg.top, alpha));
    g.addColorStop(0.5, rgba(reg.bottom, alpha));
    g.addColorStop(1, '#04090e');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, w, h - y0);
  };
  fillGrad(prev, 1);
  fillGrad(cur, clamp(regionBlend, 0, 1));

  ctx.save();
  ctx.beginPath(); ctx.rect(0, y0, w, h - y0); ctx.clip();
  const drawTile = (idx, alpha) => {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha * 0.9;
    const img = A.patterns[idx];
    const ox = -mod(camX * 0.95, TILE);
    const oy = y0 - mod(camY * 0.95, TILE);
    for (let x = ox - TILE; x < w + TILE; x += TILE) {
      for (let y = oy - TILE; y < h + TILE; y += TILE) ctx.drawImage(img, x, y);
    }
  };
  drawTile(prevRegionIdx, 1 - clamp(regionBlend, 0, 1));
  drawTile(regionIdx, clamp(regionBlend, 0, 1));
  ctx.globalAlpha = 1;

  // Ánh sáng trời hắt xuống mặt đất.
  const hl = ctx.createLinearGradient(0, y0, 0, y0 + 110);
  hl.addColorStop(0, rgba(haze, 0.3));
  hl.addColorStop(1, rgba(haze, 0));
  ctx.fillStyle = hl;
  ctx.fillRect(0, y0, w, 112);
  if (night > 0.01) {
    ctx.fillStyle = rgba('#030914', night * 0.24 + storm * 0.22);
    ctx.fillRect(0, y0, w, h - y0);
  }
  ctx.restore();

  ctx.strokeStyle = rgba(haze, 0.5);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, y0 + 0.5); ctx.lineTo(w, y0 + 0.5); ctx.stroke();
}

export function drawFrontMist(ctx, w, h, opt = {}) {
  const { horizon = h * 0.3, time = 0, camX = 0, haze = '#d8e8e0', night = 0, storm = 0 } = opt;
  for (let i = 0; i < 5; i++) {
    const x = mod(i * w * 0.26 + w * 0.1 - camX * 0.05 + Math.sin(time * 0.17 + i) * 40, w + 340) - 170;
    const y = horizon + 6 + (i % 2) * 28;
    drawBlob(ctx, haze, x, y, 300 + i * 24, 0.09 + 0.025 * Math.sin(time * 0.4 + i));
  }
  // Sương mỏng ở đáy màn hình.
  const bot = ctx.createLinearGradient(0, h - 150, 0, h);
  bot.addColorStop(0, rgba('#04090e', 0));
  bot.addColorStop(0.72, rgba('#04090e', 0.28 + night * 0.12));
  bot.addColorStop(1, rgba('#04090e', 0.68 + night * 0.1));
  ctx.fillStyle = bot;
  ctx.fillRect(0, h - 150, w, 150);
  if (storm > 0.01) {
    const top = ctx.createLinearGradient(0, 0, 0, horizon * 1.1);
    top.addColorStop(0, rgba('#02060f', storm * 0.45));
    top.addColorStop(1, rgba('#02060f', 0));
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, horizon * 1.2);
  }
}

export function drawSkyLife(ctx, w, h, opt = {}) {
  const { horizon = h * 0.3, time = 0, camX = 0, night = 0.3, storm = 0, palette } = opt;
  const A = ensureSceneAssets();
  const alphaBase = (0.35 + night * 0.65) * (1 - storm * 0.65);
  const span = w + 140;
  for (const l of A.lanterns) {
    const ph = mod(l.x * span + time * (4 + l.sp * 7) - camX * 0.025 * (0.5 + l.sp), span) - 70;
    const y = horizon * (0.15 + l.y * 0.62) + Math.sin(time * 0.45 + l.ph) * 9;
    if (y > horizon - 18) continue;
    const a = alphaBase * (0.6 + 0.4 * Math.sin(time * 0.7 + l.ph));
    const s = l.size;
    drawGlow(ctx, '#ffb35c', ph, y, s * 6.5, 0.5 * a);
    ctx.save();
    ctx.globalAlpha = clamp(a + 0.15, 0, 1);
    ctx.translate(ph, y);
    ctx.rotate(Math.sin(time * 0.6 + l.ph) * 0.1);
    const body = ctx.createLinearGradient(0, -s * 0.8, 0, s * 0.9);
    body.addColorStop(0, '#ffe4a3');
    body.addColorStop(0.55, '#ffb04f');
    body.addColorStop(1, '#e2662f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-s * 0.48, -s * 0.7);
    ctx.quadraticCurveTo(-s * 0.72, 0, -s * 0.4, s * 0.75);
    ctx.lineTo(s * 0.4, s * 0.75);
    ctx.quadraticCurveTo(s * 0.72, 0, s * 0.48, -s * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba('#7a2f1b', 0.85);
    ctx.fillRect(-s * 0.5, -s * 0.82, s, s * 0.16);
    ctx.fillRect(-s * 0.36, s * 0.72, s * 0.72, s * 0.14);
    ctx.fillStyle = rgba('#fff3c9', 0.7);
    ctx.beginPath(); ctx.ellipse(-s * 0.15, 0, s * 0.14, s * 0.36, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // vài cánh chim xa trong sắc trời sáng.
  if (night < 0.6 && storm < 0.3 && palette) {
    ctx.save();
    ctx.strokeStyle = rgba(palette.near, 0.5);
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const bx = mod(w * (0.2 + i * 0.23) + time * (9 + i * 2) - camX * 0.02, w + 60) - 30;
      const by = horizon * (0.26 + i * 0.07) + Math.sin(time * 0.5 + i) * 5;
      const f = Math.sin(time * 5 + i * 1.8) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by - f); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by - f);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawThachTran(ctx, cx, cy, r, accent, time = 0, alpha = 1, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.56);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  g.addColorStop(0, rgba(accent, 0.16));
  g.addColorStop(0.72, rgba(accent, 0.07));
  g.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(accent, 0.62);
  ctx.lineWidth = Math.max(1.4, r * 0.022);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba(accent, 0.34);
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, TAU); ctx.stroke();
  ctx.save();
  ctx.rotate(rot + time * 0.12);
  ctx.strokeStyle = rgba(accent, 0.45);
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU - Math.PI / 2;
    const b = ((k + 2) / 5) * TAU - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.lineTo(Math.cos(b) * r * 0.78, Math.sin(b) * r * 0.78);
    ctx.stroke();
  }
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  ctx.fillStyle = rgba(accent, 0.6);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + Math.PI / 2;
    ctx.save();
    ctx.translate(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
    ctx.rotate(a + Math.PI / 4);
    ctx.fillRect(-3.3, -3.3, 6.6, 6.6);
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

const STONE_LIGHT = '#8c9a94', STONE_MID = '#586763', STONE_DARK = '#263336';

function stoneBlock(ctx, pts, seed = 0) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, STONE_LIGHT);
  g.addColorStop(0.4, STONE_MID);
  g.addColorStop(1, STONE_DARK);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#131b1d';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // vết rêu / nứt đá
  ctx.strokeStyle = 'rgba(17,28,28,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.25);
  ctx.lineTo(x0 + (x1 - x0) * 0.42, y0 + (y1 - y0) * 0.55);
  ctx.lineTo(x0 + (x1 - x0) * 0.34, y0 + (y1 - y0) * 0.8);
  ctx.stroke();
  if (seed % 2 === 0) {
    ctx.fillStyle = 'rgba(110,160,120,0.35)';
    ctx.beginPath();
    ctx.ellipse(x0 + (x1 - x0) * 0.55, y0 + 4, (x1 - x0) * 0.25, 4, 0, 0, TAU);
    ctx.fill();
  }
}

function landmarkGlow(ctx, x, y, color, size, alpha, time) {
  const pulse = 0.72 + 0.28 * Math.sin(time * 2 + x * 0.01);
  drawGlow(ctx, color, x, y, size, alpha * pulse);
}

export function drawLandmark(ctx, kind, x, y, seed, accent, time = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // Bóng đổ dưới chân.
  ctx.fillStyle = 'rgba(2,7,10,0.42)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 46, 15, 0, 0, TAU); ctx.fill();
  if (kind === 'pillar') {
    const tall = 64 + (seed % 3) * 12;
    landmarkGlow(ctx, x + 4, y - tall * 0.55, accent, 110, 0.2, time);
    stoneBlock(ctx, [[x - 22, y], [x - 17, y - tall], [x - 4, y - tall - 12], [x + 8, y - tall - 4], [x + 14, y], [x - 6, y + 6]], seed);
    stoneBlock(ctx, [[x + 16, y + 2], [x + 20, y - 22], [x + 34, y - 28], [x + 40, y + 4], [x + 28, y + 8]], seed + 1);
    // Cổ văn phát sáng.
    ctx.strokeStyle = rgba(accent, 0.85);
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const yy = y - tall * 0.3 - i * 14;
      ctx.beginPath();
      ctx.moveTo(x - 6 + i, yy);
      ctx.lineTo(x - 2 - i, yy - 6);
      ctx.lineTo(x + 3 + i, yy - 1);
      ctx.lineTo(x + 6 - i, yy - 7);
      ctx.stroke();
    }
    // Dây leo.
    ctx.strokeStyle = 'rgba(96,158,104,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 16, y - 4); ctx.quadraticCurveTo(x - 24, y - tall * 0.4, x - 11, y - tall * 0.72); ctx.stroke();
    landmarkGlow(ctx, x + 20, y - 25, accent, 46, 0.3, time);
  } else if (kind === 'stones') {
    stoneBlock(ctx, [[x - 42, y], [x - 36, y - 46], [x - 20, y - 62], [x - 4, y - 50], [x, y + 4]], seed);
    stoneBlock(ctx, [[x + 4, y + 4], [x + 12, y - 72], [x + 32, y - 84], [x + 46, y - 58], [x + 44, y + 2], [x + 22, y + 8]], seed + 3);
    stoneBlock(ctx, [[x - 16, y + 6], [x - 8, y - 22], [x + 8, y - 26], [x + 16, y + 4], [x, y + 10]], seed + 5);
    landmarkGlow(ctx, x + 24, y - 52, accent, 84, 0.28, time);
    ctx.save();
    ctx.translate(x + 24, y - 52);
    ctx.rotate(Math.PI / 4 + Math.sin(time * 0.8 + seed) * 0.15);
    const cg = ctx.createLinearGradient(-8, -8, 8, 8);
    cg.addColorStop(0, rgba(accent, 0.95)); cg.addColorStop(1, rgba(accent, 0.25));
    ctx.fillStyle = cg;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeStyle = '#0e181a'; ctx.lineWidth = 1.8; ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  } else if (kind === 'gate') {
    landmarkGlow(ctx, x, y - 64, accent, 150, 0.22, time);
    stoneBlock(ctx, [[x - 42, y + 4], [x - 36, y - 86], [x - 22, y - 92], [x - 16, y + 2]], seed);
    stoneBlock(ctx, [[x + 16, y + 2], [x + 22, y - 92], [x + 36, y - 86], [x + 42, y + 4]], seed + 2);
    stoneBlock(ctx, [[x - 62, y - 92], [x - 46, y - 104], [x, y - 98], [x + 46, y - 104], [x + 62, y - 92], [x + 40, y - 82], [x - 40, y - 82]], seed + 4);
    stoneBlock(ctx, [[x - 38, y - 72], [x + 38, y - 72], [x + 30, y - 62], [x - 30, y - 62]], seed + 6);
    // Đèn lồng treo giữa cổng.
    ctx.strokeStyle = '#171f20'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 62); ctx.lineTo(x, y - 48); ctx.stroke();
    landmarkGlow(ctx, x, y - 36, accent, 74, 0.5, time);
    const lg = ctx.createLinearGradient(0, y - 48, 0, y - 24);
    lg.addColorStop(0, '#fff0bd'); lg.addColorStop(1, accent);
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(x, y - 36, 9, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b1a12'; ctx.fillRect(x - 7, y - 49, 14, 4); ctx.fillRect(x - 6, y - 25, 12, 4);
  } else if (kind === 'lanterns') {
    drawThachTran(ctx, x, y - 2, 56, accent, time, 0.45, seed);
    stoneBlock(ctx, [[x - 22, y], [x - 16, y - 14], [x + 16, y - 14], [x + 22, y], [x, y + 6]], seed);
    stoneBlock(ctx, [[x - 8, y - 14], [x - 10, y - 48], [x + 10, y - 48], [x + 8, y - 14]], seed + 2);
    landmarkGlow(ctx, x, y - 62, accent, 92, 0.48, time);
    stoneBlock(ctx, [[x - 20, y - 48], [x + 20, y - 48], [x + 16, y - 54], [x - 16, y - 54]], seed + 1);
    const lg = ctx.createRadialGradient(x - 3, y - 68, 1, x, y - 64, 14);
    lg.addColorStop(0, '#fff6cf'); lg.addColorStop(0.6, accent); lg.addColorStop(1, shade(accent, -0.4));
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(x, y - 63, 12, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b2425'; ctx.lineWidth = 2; ctx.stroke();
    stoneBlock(ctx, [[x - 24, y - 76], [x - 12, y - 86], [x + 12, y - 86], [x + 24, y - 76], [x, y - 72]], seed + 3);
    ctx.strokeStyle = rgba(accent, 0.75); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y - 63, 17, 0.2, 2.4); ctx.stroke();
  } else {
    // Vòng thạch trận với năm trụ đá nhỏ.
    drawThachTran(ctx, x, y, 64, accent, time, 0.7, seed);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + seed;
      const px = x + Math.cos(a) * 64, py = y + Math.sin(a) * 64 * 0.56;
      stoneBlock(ctx, [[px - 5, py + 2], [px - 4, py - 15 - (k % 2) * 5], [px + 1, py - 21 - (k % 2) * 5], [px + 6, py - 12], [px + 5, py + 3]], seed + k);
      landmarkGlow(ctx, px, py - 13, accent, 30, 0.25, time);
    }
    landmarkGlow(ctx, x, y, accent, 70, 0.14, time);
  }
  ctx.restore();
}
