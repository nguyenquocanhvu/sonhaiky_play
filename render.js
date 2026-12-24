// Vẽ toàn bộ trận đấu lên canvas 2D: cảnh, địa danh, yêu thú, boss, nhân vật, đạn, hiệu ứng, hạt và lớp pixelfx.
import {
  ELEMENTS, COUNTERS, REGIONS, formatTime,
} from './data.js';
import {
  ensureSceneAssets, drawBackdrop, drawGround, drawFrontMist, drawSkyLife, drawLandmark, drawThachTran,
  phasePaletteAt, drawBlob,
} from './art/scene.js';
import { drawCharacter } from './art/chars.js';
import { drawAvatar } from './art/avatars.js';
import { ensureMonsterSprites, ORIGIN_X, ORIGIN_Y } from './art/monsters.js';
import { drawBoss } from './art/bosses.js';
import { drawElementMark } from './art/uiArt.js';
import { clamp, lerp, easeOut, rgba, ell, circ, TAU, FONT_BODY, FONT_TITLE, drawGlow, hash2 } from './art/util.js';

const mod = (v, m) => ((v % m) + m) % m;
const easeOutQuad = (t) => 1 - (1 - clamp(t, 0, 1)) * (1 - clamp(t, 0, 1));

export function renderGame(game, ctx, dt) {
  if (game.mode !== 'run' || !game.player) { renderAttract(game, ctx, dt); return; }
  renderRun(game, ctx, dt);
}

// —— Màn hình chờ (sau menu tiêu đề) ————————————————————————————————————————
function renderAttract(game, ctx, dt) {
  const w = game.w, h = game.h, t = game.attractTime;
  const pal = phasePaletteAt(t);
  const camX = t * 26;
  drawBackdrop(ctx, w, h, { camX, camY: 0, time: t, horizon: game.horizon, storm: 0 });
  drawGround(ctx, w, h, { horizon: game.horizon, camX, camY: 0, regionIdx: 0, prevRegionIdx: 0, regionBlend: 1, night: pal.night, haze: pal.haze, storm: 0 });
  drawSkyLife(ctx, w, h, { horizon: game.horizon, time: t, camX, night: pal.night, storm: 0, palette: pal });
  ensureSceneAssets();
  // Đom đóm và cánh hoa bay lơ lửng trên nền.
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const sx = mod(i * 137.5 + t * (8 + (i % 5) * 3) - camX * 0.08, w + 40) - 20;
    const sy = game.horizon * 0.5 + ((i * 53.7) % 1) * (h - game.horizon * 0.6) + Math.sin(t * 0.7 + i * 1.7) * 16;
    const a = 0.3 + 0.35 * Math.sin(t * 1.4 + i * 2.1);
    if (a <= 0.02) continue;
    if (i % 3 === 0) drawGlow(ctx, '#ffd58a', sx, sy, 22, a * 0.7);
    else { ctx.fillStyle = rgba(i % 2 ? '#f7c8a0' : '#c7f0d8', a * 0.7); ctx.beginPath(); ctx.ellipse(sx, sy, 2.4, 1.5, i + t * 0.4, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
  drawFrontMist(ctx, w, h, { horizon: game.horizon, time: t, camX, haze: pal.haze, night: pal.night, storm: 0 });
  // Viền tối nhẹ để chữ nổi trên nền.
  const vg = ctx.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,6,10,0.62)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}

// —— Trận đấu ————————————————————————————————————————————————————————————————
function renderRun(game, ctx, dt) {
  const w = game.w, h = game.h, p = game.player;
  const pal = phasePaletteAt(game.elapsed);
  const night = pal.night, storm = clamp(game.finalStorm || 0, 0, 1);
  const cam = game.camera;
  const sh = Math.max(0, game.shake || 0);
  const shx = sh > 0.05 ? Math.sin(game.clock * 91) * sh : 0, shy = sh > 0.05 ? Math.cos(game.clock * 73) * sh * 0.7 : 0;
  const palOpt = { horizon: game.horizon, camX: cam.x, camY: cam.y, time: game.elapsed, night, haze: pal.haze, storm, palette: pal };

  drawBackdrop(ctx, w, h, { camX: cam.x, camY: cam.y, time: game.elapsed, horizon: game.horizon, storm });
  drawGround(ctx, w, h, {
    horizon: game.horizon, camX: cam.x, camY: cam.y, regionIdx: game.regionIdx, prevRegionIdx: game.prevRegionIdx,
    regionBlend: game.regionBlend, night, haze: pal.haze, storm,
  });
  drawSkyLife(ctx, w, h, palOpt);

  // Toạ độ thế giới: gốc (0,0) là tâm nhân vật.
  const ox = w / 2 - cam.x + shx, oy = game.focusY - cam.y + shy;
  ctx.save();
  ctx.translate(ox, oy);

  const region = REGIONS[game.regionIdx] || REGIONS[0];
  const left = cam.x - w / 2 - 120, right = cam.x + w / 2 + 120;
  const top = cam.y - game.focusY - 200, bottom = cam.y - game.focusY + h + 160;

  drawWorldDecor(ctx, game, region, left, right, top, bottom);
  drawHazards(ctx, game);
  drawTimedTelegraphs(ctx, game);

  const sprites = ensureMonsterSprites();
  drawGems(ctx, game);

  // Sắp xếp theo chân: vật thể ở dưới vẽ sau.
  const drawList = [];
  for (const e of game.enemies) {
    if (e.spawnT > 0 && e.spawnT > 0.5 && !e.add) continue;
    drawList.push({ y: e.boss ? e.y : e.y + 24 * ((e.r / 22) * 0.95), type: 0, ref: e });
  }
  if (!p.dead) drawList.push({ y: p.y, type: 1, ref: p });
  drawList.sort((a, b) => a.y - b.y);

  // Pháp tướng phía sau nhân vật (Đại Chiêu đã giác tỉnh).
  if (p.ultimate && !p.dead) {
    const pulse = 0.34 + 0.08 * Math.sin(game.clock * 3);
    ctx.save();
    ctx.translate(p.x, p.y + 14);
    ctx.scale(0.72, 0.72);
    ctx.globalAlpha = pulse;
    drawAvatar(ctx, p.charId, game.elapsed, 1);
    ctx.restore();
  }

  for (const it of drawList) {
    if (it.type === 1) drawPlayer(ctx, game, p);
    else if (it.ref.boss) drawBossEntity(ctx, game, it.ref);
    else drawEnemy(ctx, game, it.ref, sprites);
  }

  drawPlayerProjectiles(ctx, game);
  drawEnemyProjectiles(ctx, game);
  drawEffects(ctx, game, sprites);
  drawParticles(ctx, game);
  drawTexts(ctx, game);
  ctx.restore();

  drawFrontMist(ctx, w, h, { horizon: game.horizon, time: game.elapsed, camX: cam.x, haze: pal.haze, night, storm });

  // Lớp hiệu ứng pixelfx vẽ sau sương để hiệu ứng luôn rực rỡ (tự tính toạ độ màn hình từ toạ độ thế giới).
  if (game.pixelFx) {
    ctx.save();
    game.pixelFx.draw(ctx, game);
    ctx.restore();
  }

  // Chớp sét khi boss cuối hiện đòn.
  if (game.stormFlash > 0.01) {
    const a = game.stormFlash * 0.28 * (0.6 + 0.4 * Math.sin(game.clock * 60));
    ctx.fillStyle = rgba('#cfe9ff', clamp(a, 0, 0.4)); ctx.fillRect(0, 0, w, h);
  }
  // Viền tối + cảnh báo máu thấp.
  const low = clamp(1 - p.hp / Math.max(1, p.maxHp) / 0.32, 0, 1);
  const vg = ctx.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.34, w / 2, h * 0.5, Math.max(w, h) * 0.76);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(3,7,11,${0.3 + low * 0.2})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  if (low > 0.02 && !p.dead) {
    const ra = low * (0.12 + 0.07 * Math.sin(game.clock * 5));
    const rg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    rg.addColorStop(0, 'rgba(255,40,30,0)'); rg.addColorStop(1, `rgba(255,40,30,${ra})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  }
  if (game.hurtFlash > 0.01) { ctx.fillStyle = rgba('#ff5040', game.hurtFlash * 0.22); ctx.fillRect(0, 0, w, h); }
  if (game.flash > 0.01) { ctx.fillStyle = rgba('#fff6e2', clamp(game.flash, 0, 0.85)); ctx.fillRect(0, 0, w, h); }

  drawStick(ctx, game);
}

// —— Bối cảnh thế giới ————————————————————————————————————————————————————————
function drawWorldDecor(ctx, game, region, left, right, top, bottom) {
  const C = 560;
  const i0 = Math.floor(left / C) - 1, i1 = Math.floor(right / C) + 1;
  for (let i = i0; i <= i1; i++) {
    const h1 = hash2(i, 17, 59), h2 = hash2(i, 41, 13), h3 = hash2(i, 73, 29);
    const lx = i * C + 120 + h1 * 320;
    const ly = -70 + h2 * 210;
    if (ly < top - 120 || ly > bottom + 80) continue;
    if (h3 < 0.62 && lx > left - 100 && lx < right + 100) {
      drawThachTran(ctx, lx, ly, 46 + h1 * 22, region.accent, game.elapsed, 0.5 + 0.15 * Math.sin(game.elapsed + i), i * 0.7);
    }
    const l2x = i * C + 400 + h2 * 140, l2y = 40 + h3 * 170;
    if (h1 > 0.25 && l2x > left - 80 && l2x < right + 80 && l2y > top - 40 && l2y < bottom + 40) {
      drawLandmark(ctx, region.landmark, l2x, l2y, Math.floor(h1 * 97) + i * 7, region.accent, game.elapsed, 0.92);
    }
  }
  // Sinh vật nhỏ của vùng đất: đom đóm, cánh hoa, tro, bụi sáng.
  const t = game.elapsed;
  ctx.save();
  const n = 26;
  for (let i = 0; i < n; i++) {
    const sx = left + mod(i * 193.7 + t * (6 + (i % 4) * 5) + i * i * 3.1, right - left + 80) - 20;
    const sy = top + 140 + mod(i * 97.3, bottom - top - 160) + Math.sin(t * 0.6 + i * 1.9) * 18;
    const a = 0.22 + 0.3 * Math.sin(t * 1.3 + i * 2.3);
    if (a <= 0.03) continue;
    const reg = game.regionIdx;
    if (reg === 0) { if (i % 2 === 0) drawGlow(ctx, '#ffe08a', sx, sy, 20, a * 0.8); }
    else if (reg === 1) { ctx.fillStyle = rgba('#d8c7a8', a * 0.6); ctx.fillRect(sx, sy, 2.2, 2.2); }
    else if (reg === 2) { ctx.fillStyle = rgba(i % 2 ? '#d4b4ff' : '#ffcf9a', a * 0.7); ctx.beginPath(); ctx.ellipse(sx, sy, 3.2, 1.6, i + t * 0.5, 0, TAU); ctx.fill(); }
    else if (reg === 3) { if (i % 2 === 0) drawGlow(ctx, '#9fe8ff', sx, sy, 22, a * 0.65); }
    else { if (i % 3 === 0) drawGlow(ctx, '#ffc27a', sx, sy, 24, a * 0.7); else { ctx.fillStyle = rgba('#cdd9ff', a * 0.5); ctx.fillRect(sx, sy, 1.8, 1.8); } }
  }
  ctx.restore();
}

function drawHazards(ctx, game) {
  const t = game.clock;
  for (const h of game.hazards) {
    if (h.dead) continue;
    const a = clamp(h.life / 0.5, 0, 1) * clamp((h.maxLife - h.life) / 0.18, 0, 1);
    if (a <= 0.02) continue;
    const enemy = h.owner === 'enemy';
    const col = enemy ? '#7fdc7a' : '#ff9a4a';
    const ry = h.r * 0.46;
    const fl = 0.8 + 0.2 * Math.sin(t * 9 + (h.seed || 0));
    ell(ctx, h.x, h.y + (enemy ? 0 : 12), h.r, ry, rgba(enemy ? '#173a1f' : '#3a1408', 0.42 * a), rgba(col, 0.55 * a), 2.5);
    if (!enemy) {
      drawGlow(ctx, '#ff7b30', h.x, h.y + 10, h.r * 1.5, 0.2 * a * fl);
      // Ngọn lửa nhỏ liếm quanh vũng.
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + t * 0.5 + (h.seed || 0), rx = Math.cos(ang) * h.r * 0.62, ryy = Math.sin(ang) * ry * 0.7;
        const hgt = 8 + 5 * Math.sin(t * 11 + i * 2.1 + (h.seed || 0));
        ctx.fillStyle = rgba(i % 2 ? '#ffcf5a' : '#ff8a3a', 0.65 * a);
        ctx.beginPath(); ctx.moveTo(h.x + rx - 3, h.y + 12 + ryy); ctx.quadraticCurveTo(h.x + rx - 1, h.y + 12 + ryy - hgt, h.x + rx + Math.sin(t * 8 + i) * 2, h.y + 12 + ryy - hgt - 4); ctx.quadraticCurveTo(h.x + rx + 3, h.y + 12 + ryy - hgt * 0.4, h.x + rx + 3, h.y + 12 + ryy); ctx.fill();
      }
    } else {
      drawGlow(ctx, '#8fe07a', h.x, h.y, h.r * 1.35, 0.2 * a);
      for (let i = 0; i < 5; i++) {
        const k = mod(t * 0.35 + i * 0.23 + (h.seed || 0), 1);
        const bx = h.x + Math.sin(i * 2.4 + (h.seed || 0)) * h.r * 0.6, by = h.y + Math.cos(i * 1.7) * ry * 0.6 - k * 22;
        ctx.strokeStyle = rgba('#b6f09c', (1 - k) * 0.5 * a); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx, by, 3 + k * 5, 0, TAU); ctx.stroke();
      }
    }
  }
}

function drawRuneCircle(ctx, x, y, r, col, k, t, kind) {
  const a = 0.3 + 0.5 * k;
  const ry = r * 0.46;
  ctx.save();
  ctx.fillStyle = rgba(col, 0.07 + 0.12 * k);
  ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = rgba(col, a); ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 1.6; ctx.strokeStyle = rgba(col, a * 0.8);
  ctx.beginPath(); ctx.ellipse(x, y, r * (0.2 + 0.72 * k), ry * (0.2 + 0.72 * k), 0, 0, TAU); ctx.stroke();
  // Vạch chỉ hướng.
  for (let i = 0; i < 4; i++) {
    const ang = t * 1.6 + i * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r * 0.35, y + Math.sin(ang) * ry * 0.35); ctx.lineTo(x + Math.cos(ang) * r * 0.92, y + Math.sin(ang) * ry * 0.92); ctx.stroke();
  }
  if (kind === 'lightning') {
    ctx.fillStyle = rgba('#d6f4ff', 0.55 + 0.35 * Math.sin(t * 24));
    ctx.beginPath(); ctx.ellipse(x, y, r * (0.1 + 0.5 * k), ry * (0.1 + 0.5 * k), 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, y - 260, 0, y);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, 0.16 + 0.2 * k));
    ctx.fillStyle = g; ctx.fillRect(x - 5 - 7 * k, y - 260, 10 + 14 * k, 260);
  } else if (kind === 'boulder' || kind === 'meteor') {
    // Vật thể rơi hiện bóng phía trên.
    const hgt = (kind === 'meteor' ? 150 : 120) * (1 - k * 0.75);
    ctx.fillStyle = rgba(kind === 'meteor' ? '#ffb347' : '#c7a477', 0.8);
    ctx.beginPath(); ctx.ellipse(x, y - 40 - hgt * 0.45, 8 + 5 * k, 11 + 5 * k, 0.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(kind === 'meteor' ? '#ffe0a0' : '#f1d29a', 0.6 * k); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + 8, y - 44 - hgt * 0.45); ctx.lineTo(x + 20, y - 30 - hgt * 0.45); ctx.stroke();
  }
  ctx.restore();
}

function drawTimedTelegraphs(ctx, game) {
  const t = game.clock;
  for (const tm of game.timed) {
    if (tm.dead || tm.kind === 'lash') continue;
    const k = 1 - clamp(tm.delay / Math.max(0.01, tm.maxDelay), 0, 1);
    if (tm.owner === 'enemy') {
      if (tm.kind === 'lightning') drawRuneCircle(ctx, tm.x, tm.y, tm.r, '#7fd4ff', k, t, 'lightning');
      else if (tm.kind === 'poison') drawRuneCircle(ctx, tm.x, tm.y, tm.r, '#8fe07a', k, t, 'poison');
      continue;
    }
    const col = tm.element ? (ELEMENTS[tm.element] || ELEMENTS.hoa).color : '#ffb05c';
    if (tm.kind === 'boulder' || tm.kind === 'meteor' || tm.kind === 'talisman' || tm.kind === 'spike' || tm.kind === 'root' || tm.kind === 'vineBurst' || tm.kind === 'lavaBurst') {
      const r = tm.r * 0.92;
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawRuneCircle(ctx, tm.x, tm.y + (tm.kind === 'talisman' || tm.kind === 'root' ? 10 : 4), r, col, k, t, tm.kind);
      if (tm.kind === 'talisman' || tm.kind === 'root') {
        // Lá bùa / mầm cây hiện giữa vòng tròn.
        ctx.translate(tm.x, tm.y + 8);
        if (tm.kind === 'talisman') {
          ctx.rotate(Math.sin(t * 6) * 0.12);
          ctx.fillStyle = rgba('#ffe6a3', 0.55 + 0.4 * k); ctx.fillRect(-5, -15 - 6 * k, 10, 22 + 8 * k);
          ctx.strokeStyle = rgba('#b3261e', 0.85); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, -12 - 5 * k); ctx.lineTo(0, 2 + 3 * k); ctx.moveTo(-3, -7 - 4 * k); ctx.lineTo(3, -5 - 4 * k); ctx.moveTo(-3, -1); ctx.lineTo(3, -3 + 2 * k); ctx.stroke();
        } else {
          ctx.strokeStyle = rgba('#9ce38f', 0.8); ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-4 + 3 * k, -4 - 8 * k, Math.sin(t * 5) * 5, -12 - 10 * k); ctx.stroke();
          ctx.fillStyle = rgba('#b6f09c', 0.8); ctx.beginPath(); ctx.ellipse(6 * k - 3, -10 - 8 * k, 4, 2, -0.5, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    }
  }
}

function drawGems(ctx, game) {
  const t = game.clock;
  for (const g of game.gems) {
    if (g.dead) continue;
    const blink = g.age > 20 ? (0.45 + 0.4 * Math.abs(Math.sin(g.age * 7))) : 1;
    const bob = Math.sin(t * 3 + g.phase) * 2.2;
    const s = g.big ? 6.4 : 4.4;
    const col = g.big ? '#ffe27a' : '#8ff0d8';
    ell(ctx, g.x, g.y + 2, s * 1.1, s * 0.45, 'rgba(0,0,0,0.28)');
    drawGlow(ctx, col, g.x, g.y - 4 + bob, g.big ? 26 : 18, 0.55 * blink);
    ctx.save();
    ctx.translate(g.x, g.y - 5 + bob); ctx.rotate(Math.PI / 4 + Math.sin(t * 2 + g.phase) * 0.2);
    ctx.fillStyle = rgba(col, blink); ctx.fillRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
    ctx.fillStyle = rgba('#ffffff', 0.85 * blink); ctx.fillRect(-s * 0.25, -s * 0.25, s * 0.5, s * 0.5);
    ctx.restore();
  }
}

// —— Yêu thú / boss / nhân vật ————————————————————————————————————————————————
function drawEnemy(ctx, game, e, sprites) {
  const s = (e.r / 22) * 0.95;
  const grow = clamp(1 - e.spawnT / 0.5, 0.35, 1);
  const footY = e.y + 27 * s * grow;
  const jumpK = e.jumpT > 0 ? clamp(1 - e.jumpT / Math.max(0.01, e.jumpDur), 0, 1) : 0;
  const lift = e.jumpT > 0 ? Math.sin(jumpK * Math.PI) * 34 : 0;
  const bank = e.jumpT > 0 && e.facing > 0 ? Math.sin(jumpK * Math.PI * 2) * 0.5 : 0;
  const E = ELEMENTS[e.element] || ELEMENTS.kim;
  const cache = sprites[e.id];
  ctx.save();
  ell(ctx, e.x, footY, 19 * s * grow * (1 - lift / 120), 6.5 * s * grow, 'rgba(0,0,0,0.38)');
  // Vòng chân yêu thú tinh anh / dấu hiệu đang lấy đà.
  if (e.elite) {
    ctx.strokeStyle = rgba('#ffd77a', 0.55 + 0.25 * Math.sin(game.clock * 5 + e.phase)); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(e.x, footY, 24 * s, 8.5 * s, 0, 0, TAU); ctx.stroke();
    drawGlow(ctx, '#ffcf6a', e.x, e.y - 8 * s, 54 * s, 0.3);
  }
  if (e.windup > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(game.clock * 22 + e.phase);
    ctx.strokeStyle = rgba('#ffb07a', 0.65 + 0.3 * pulse); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(e.x, footY, 25 * s, 9 * s, 0, 0, TAU); ctx.stroke();
  }
  if (e.burnT > 0) drawGlow(ctx, '#ff8a3a', e.x, e.y - 6 * s, 42 * s, 0.28 + 0.1 * Math.sin(game.clock * 14 + e.phase));
  if (e.slowT > 0) {
    ctx.strokeStyle = rgba('#9fe8ff', 0.65); ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(e.x + (i - 1) * 12 * s, footY - 2 + (i % 2) * 4, 6 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  }
  // Bóng nhân vật (hoặc bóng đổ khi đang nhảy vồ).
  ctx.translate(e.x + lift * Math.cos(e.chargeAng || 0) * 0.5, footY - lift);
  ctx.rotate(bank + (e.chargeT > 0 ? Math.sin(e.chargeT * 22) * 0.05 : 0) + (e.gallopT > 0 ? 0 : 0));
  const bob = (e.jumpT > 0 || e.chargeT > 0) ? 0 : Math.abs(Math.sin(e.walkPhase)) * 1.5 * s;
  ctx.scale(e.facing * s * grow, s * grow);
  const img = cache.frames[((e.frame | 0) % cache.frames.length + cache.frames.length) % cache.frames.length];
  ctx.drawImage(img, -ORIGIN_X, -ORIGIN_Y - bob);
  if (e.hitFlash > 0.25) {
    ctx.globalAlpha = clamp(e.hitFlash * 0.85, 0, 0.85);
    ctx.drawImage(cache.flash[((e.frame | 0) % cache.flash.length + cache.flash.length) % cache.flash.length], -ORIGIN_X, -ORIGIN_Y - bob);
  }
  ctx.restore();

  // Thanh máu + dấu ngũ hành.
  if (!e.elite || e.hp < e.maxHp) {
    const bw = Math.max(26, 32 * s), bx = e.x - bw / 2, by = e.y - 36 * s + 8 - lift;
    if (e.hp < e.maxHp || e.elite) {
      ctx.fillStyle = 'rgba(6,10,16,0.72)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = e.elite ? '#ffd77a' : (e.hp / e.maxHp < 0.35 ? '#ff8a6a' : E.color);
      ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), 3);
    }
  }
  const countered = COUNTERS[game.player.char.element] === e.element;
  drawElementMark(ctx, e.x + 23 * s, e.y - 27 * s - lift, e.element, e.elite ? 8.5 : 7.2, e.elite ? 1 : 0.9, countered);
}

function drawBossEntity(ctx, game, e) {
  const E = ELEMENTS[e.element] || ELEMENTS.kim;
  const sc = e.r / 52;
  ctx.save();
  ell(ctx, e.x, e.y + 6, e.r * 1.35 * sc, e.r * 0.42 * sc, 'rgba(0,0,0,0.45)');
  // Vòng cảnh báo chân boss (nhất là lúc lấy đà đại chiêu).
  if (e.windup > 0.02) {
    const pulse = 0.5 + 0.5 * Math.sin(game.clock * 20);
    ctx.strokeStyle = rgba('#ffb07a', 0.55 + 0.35 * pulse); ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r * 2.1, e.r * 0.8, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = rgba('#ff8a5c', 0.07 + 0.09 * clamp(e.windup, 0, 1));
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r * 2.1, e.r * 0.8, 0, 0, TAU); ctx.fill();
  }
  if (e.enraged > 0.2) drawGlow(ctx, '#ff5a3a', e.x, e.y - 80 * sc, 260 * sc, 0.28 + 0.08 * Math.sin(game.clock * 6));
  if (e.burnT > 0) drawGlow(ctx, '#ff8a3a', e.x, e.y - 70 * sc, 200 * sc, 0.25);
  ell(ctx, e.x, e.y + 2, e.r * 0.95, e.r * 0.3, rgba(E.color, 0.16 + 0.06 * Math.sin(game.clock * 3)));
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(sc, sc);
  drawBoss(ctx, e.bossId, game.elapsed, { windup: e.windup || 0, dive: e.diveT > 0 ? 1 : 0, enraged: e.enraged || 0, headGlow: e.headGlow || 0 });
  ctx.restore();
  if (e.hitFlash > 0.3) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(e.hitFlash * 0.32, 0, 0.32);
    ctx.translate(e.x, e.y); ctx.scale(sc, sc);
    drawBoss(ctx, e.bossId, game.elapsed, { windup: e.windup || 0, dive: e.diveT > 0 ? 1 : 0, enraged: e.enraged || 0, headGlow: e.headGlow || 0 });
  }
  ctx.restore();
  const countered = COUNTERS[game.player.char.element] === e.element;
  drawElementMark(ctx, e.x + e.r * 1.05, e.y - 152 * sc, e.element, 13, 1, countered);
}

function drawPlayer(ctx, game, p) {
  const E = ELEMENTS[p.char.element] || ELEMENTS.kim;
  const t = game.clock;
  ctx.save();
  ell(ctx, p.x, p.y + 2, 21, 7, 'rgba(0,0,0,0.42)');
  // Vòng linh khí dưới chân.
  const pulse = 0.55 + 0.2 * Math.sin(t * 4);
  ctx.strokeStyle = rgba(E.color, 0.42 * pulse + 0.15); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 23 + Math.sin(t * 3) * 1.6, 8, 0, 0, TAU); ctx.stroke();
  if (p.ultimate) {
    ctx.strokeStyle = rgba('#ffe6a3', 0.5 + 0.2 * Math.sin(t * 5)); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 31, 10.5, 0, 0, TAU); ctx.stroke();
  }
  drawGlow(ctx, E.color, p.x, p.y - 26, 86, 0.16);
  const blink = p.invuln > 0 && Math.floor(p.invuln * 22) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.kx || p.ky) { /* lực đẩy không xoay nhân vật */ }
  ctx.globalAlpha = blink ? 0.42 : 1;
  drawCharacter(ctx, p.charId, {
    time: game.elapsed, walk: p.walkPhase, move: p.moveAmt, attack: p.attackT, attackAngle: p.attackAngle, facing: p.facing,
  });
  ctx.restore();
  // Khi khiên hộ thể / bất tử tạm thời.
  if (p.invuln > 0.1) {
    ctx.strokeStyle = rgba('#ffe9b0', 0.35 + 0.2 * Math.sin(t * 18)); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 30, 25, 42, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// —— Đạn ————————————————————————————————————————————————————————————————————————
function drawPlayerProjectiles(ctx, game) {
  const t = game.clock;
  for (const pr of game.pProj) {
    if (pr.dead) continue;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    const rot = pr.rot != null ? pr.rot : Math.atan2(pr.vy, pr.vx);
    if (pr.kind === 'wave') {
      ctx.rotate(rot);
      const r = pr.r * 1.7;
      drawGlow(ctx, '#7fdcf7', 0, 0, r * 5, 0.5);
      const g = ctx.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, 'rgba(120,220,250,0)'); g.addColorStop(0.55, 'rgba(160,235,255,0.85)'); g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(-r * 0.3, 0, r, -1.05, 1.05); ctx.arc(r * 0.55, 0, r * 0.86, 1.02, -1.02, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(230,250,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-r * 0.3, 0, r, -1.0, 1.0); ctx.stroke();
    } else if (pr.kind === 'fireball') {
      drawGlow(ctx, '#ff8a3a', 0, 0, 54, 0.75);
      const bx = -Math.cos(rot) * 12, by = -Math.sin(rot) * 12;
      drawGlow(ctx, '#ffcf5a', bx, by, 30, 0.5);
      const g = ctx.createRadialGradient(-1.5, -1.5, 1, 0, 0, pr.r + 2);
      g.addColorStop(0, '#fff6c8'); g.addColorStop(0.45, '#ffc24a'); g.addColorStop(1, '#e0431c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pr.r + 2 + Math.sin(t * 24 + pr.uid) * 1.2, 0, TAU); ctx.fill();
    } else if (pr.kind === 'tidal') {
      ctx.rotate(rot);
      const hgt = Math.max(26, pr.r * 1.15), len = Math.max(46, pr.r * 2.4);
      drawGlow(ctx, '#7fdcf7', 0, -hgt * 0.4, len * 2.2, 0.45);
      for (let layer = 0; layer < 3; layer++) {
        const off = layer * -5, col = ['rgba(28,100,166,0.9)', 'rgba(63,166,212,0.92)', 'rgba(160,232,252,0.95)'][layer];
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.quadraticCurveTo(-len * 0.25, -hgt * 0.7 + off, len * 0.1, -hgt + off);
        ctx.quadraticCurveTo(len * 0.42, -hgt * 1.05 + off, len * 0.55, -hgt * 0.35 + off);
        ctx.quadraticCurveTo(len * 0.3, -hgt * 0.3 + off, len * 0.5, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(240,252,255,0.92)';
      for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5; ctx.beginPath(); ctx.arc(len * 0.5 - u * len * 0.32 + Math.sin(t * 12 + i) * 2, -hgt * (0.25 + 0.5 * Math.sin(u * Math.PI)), 2 + (i % 2), 0, TAU); ctx.fill(); }
      ctx.strokeStyle = rgba('#e8fbff', 0.9); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-len * 0.48, -2); ctx.quadraticCurveTo(len * 0.05, -hgt * 1.12, len * 0.56, -hgt * 0.34); ctx.stroke();
    } else if (pr.kind === 'sword') {
      ctx.rotate(rot);
      drawGlow(ctx, '#ffe6a3', 0, 0, 46, 0.6);
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-2, -4); ctx.lineTo(-12, 0); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e2b64f'; ctx.fillRect(-9, -5.5, 3.2, 11);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, 0); ctx.stroke();
    } else if (pr.kind === 'leaf') {
      ctx.rotate(rot + (pr.spin || 0) * pr.life * 3 + t * 2);
      drawGlow(ctx, '#82dd86', 0, 0, 36, 0.5);
      ctx.fillStyle = '#b9f3a6';
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(0, -7, 13, 0); ctx.quadraticCurveTo(0, 7, -12, 0); ctx.fill();
      ctx.strokeStyle = '#2f6b3c'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(12, 0); ctx.stroke();
    } else if (pr.kind === 'ice') {
      ctx.rotate(rot);
      drawGlow(ctx, '#9fe8ff', 0, 0, 38, 0.6);
      ctx.fillStyle = '#d8f8ff';
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-2, -4); ctx.lineTo(-12, 0); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6dd6fb'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-2, 0); ctx.lineTo(-12, 0); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-4, -1.2, 11, 1.6);
    } else if (pr.kind === 'shard') {
      ctx.rotate(rot + (pr.spin || 0) * pr.life);
      drawGlow(ctx, '#f2d98b', 0, 0, 34, 0.55);
      ctx.fillStyle = '#f6dd98';
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-3, -5.5); ctx.lineTo(-10, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6a2a'; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-3, -5.5); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill();
    } else {
      drawGlow(ctx, '#ffe6a3', 0, 0, 34, 0.5);
      ctx.fillStyle = '#fff2cc'; ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function drawEnemyProjectiles(ctx, game) {
  const t = game.clock;
  for (const pr of game.eProj) {
    if (pr.dead) continue;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    const rot = pr.rot || Math.atan2(pr.vy, pr.vx);
    const col = pr.color || '#f2d98b';
    drawGlow(ctx, col, 0, 0, pr.r * 5.2, 0.62);
    if (pr.kind === 'fire') {
      drawGlow(ctx, '#ff6a2a', -Math.cos(rot) * 8, -Math.sin(rot) * 8, 26, 0.55);
      const g = ctx.createRadialGradient(-1, -1, 0.5, 0, 0, pr.r + 1.5);
      g.addColorStop(0, '#fff3c0'); g.addColorStop(0.5, '#ffb347'); g.addColorStop(1, '#d9411c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pr.r + 1 + Math.sin(t * 26 + pr.seed) * 1.2, 0, TAU); ctx.fill();
    } else if (pr.kind === 'feather') {
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.quadraticCurveTo(0, -6, -11, 0); ctx.quadraticCurveTo(0, 6, 13, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(255,250,230,0.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(12, 0); ctx.stroke();
    } else if (pr.kind === 'venom') {
      ctx.fillStyle = '#9be58f'; ctx.beginPath(); ctx.arc(0, 0, pr.r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(230,255,200,0.8)'; ctx.beginPath(); ctx.arc(-1.5, -1.5, pr.r * 0.4, 0, TAU); ctx.fill();
    } else {
      const g = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, pr.r + 1);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, col); g.addColorStop(1, rgba(col, 0.55));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, pr.r + 0.8 + Math.sin(t * 18 + pr.seed) * 0.8, 0, TAU); ctx.fill();
    }
    // Vệt đuôi.
    ctx.strokeStyle = rgba(col, 0.4); ctx.lineWidth = Math.max(1.5, pr.r * 0.5);
    ctx.beginPath(); ctx.moveTo(-Math.cos(rot) * pr.r, -Math.sin(rot) * pr.r); ctx.lineTo(-Math.cos(rot) * (pr.r + 13), -Math.sin(rot) * (pr.r + 13)); ctx.stroke();
    ctx.restore();
  }
}

// —— Hiệu ứng vector (vòng sáng, roi mộc, địa thứ, rễ cây, xác yêu thú) ————————
function drawEffects(ctx, game, sprites) {
  const t = game.clock;
  for (const e of game.effects) {
    if (e.dead) continue;
    const k = 1 - clamp(e.life / Math.max(0.01, e.maxLife), 0, 1);
    if (e.kind === 'ring') {
      const rx = lerp(e.r0, e.r1, easeOutQuad(k));
      const a = (1 - k) * (1 - k * 0.3);
      ctx.save();
      ctx.strokeStyle = rgba(e.color, 0.9 * a); ctx.lineWidth = Math.max(0.8, (e.width || 3) * (1 - k * 0.65));
      ctx.beginPath(); ctx.ellipse(e.x, e.y, rx, rx * 0.56, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.45 * a); ctx.lineWidth = Math.max(0.6, (e.width || 3) * 0.32 * (1 - k));
      ctx.beginPath(); ctx.ellipse(e.x, e.y, rx * 0.97, rx * 0.54, 0, 0, TAU); ctx.stroke();
      if (k < 0.4) {
        ctx.fillStyle = rgba(e.color, 0.14 * (1 - k / 0.4));
        ctx.beginPath(); ctx.ellipse(e.x, e.y, rx, rx * 0.56, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else if (e.kind === 'bolt') {
      const a = 1 - k;
      ctx.save();
      ctx.strokeStyle = rgba('#d6f4ff', a); ctx.lineWidth = 3.2; ctx.lineJoin = 'round';
      ctx.beginPath();
      const pts = e.pts || [[e.x0 ?? e.x, e.y0 ?? e.y - 240], [e.x, e.y]];
      ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', a * 0.9); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    } else if (e.kind === 'whip') {
      const a = 1 - k;
      const rad = e.range * 0.88;
      const a0 = e.angle - e.arc / 2, a1 = e.angle + e.arc / 2;
      // Vùng quét mờ.
      ctx.save();
      ctx.fillStyle = rgba(e.color, 0.1 * a);
      ctx.beginPath(); ctx.moveTo(e.x, e.y + 8); ctx.ellipse(e.x, e.y + 8, rad, rad * 0.72, 0, a0, a1); ctx.closePath(); ctx.fill();
      for (let pass = 0; pass < 3; pass++) {
        const rr = rad * (1 - pass * 0.045), wob = Math.sin(k * Math.PI);
        ctx.strokeStyle = pass === 0 ? rgba('#2f6b3c', a * 0.85) : pass === 1 ? rgba(e.color, a * 0.95) : rgba('#fff7d6', a * 0.8);
        ctx.lineWidth = [10, 5.5, 1.8][pass] * (0.6 + 0.4 * wob);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const tt = i / steps, ang = lerp(a0, a1, tt);
          const r2 = rr + Math.sin(tt * Math.PI * 3 + k * 6) * 5 * wob + Math.sin(k * Math.PI) * 10;
          const px = e.x + Math.cos(ang) * r2, py = e.y + 8 + Math.sin(ang) * r2 * 0.72;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Lá mộc văng theo đầu roi.
      for (let i = 0; i < 5; i++) {
        const ang = lerp(a0, a1, 0.2 + i * 0.15), r2 = rad + 6 + i * 3 + k * 14;
        ctx.fillStyle = rgba(i % 2 ? '#b6f09c' : '#6bc47d', a * 0.85);
        ctx.beginPath(); ctx.ellipse(e.x + Math.cos(ang) * r2, e.y + 8 + Math.sin(ang) * r2 * 0.72, 4.2, 1.8, ang + i, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else if (e.kind === 'spikes') {
      const rise = easeOutQuad(clamp(k / 0.32, 0, 1)), a = 1 - clamp((k - 0.55) / 0.45, 0, 1);
      ctx.save();
      ell(ctx, e.x, e.y, e.r, e.r * 0.36, 'rgba(20,14,8,0.32)');
      const n = 7;
      for (let i = 0; i < n; i++) {
        const hsh = hash2(i, 5, 41), hsh2 = hash2(i, 9, 17);
        const bx = e.x + ((i / (n - 1)) - 0.5) * e.r * 1.55 + (hsh - 0.5) * 8;
        const by = e.y + (hsh2 - 0.5) * e.r * 0.5 + Math.abs(i - (n - 1) / 2) * 3.2;
        const hgt = e.r * (0.34 + hsh * 0.42) * rise * a;
        const w = 7 + hsh2 * 7;
        const lean = (hsh - 0.5) * 14;
        if (hgt < 2) continue;
        ctx.fillStyle = '#8a6f4d';
        ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.lineTo(bx + lean, by - hgt); ctx.lineTo(bx + w, by); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e5b968';
        ctx.beginPath(); ctx.moveTo(bx - w * 0.2, by); ctx.lineTo(bx + lean, by - hgt); ctx.lineTo(bx + w * 0.75, by); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,244,210,0.75)';
        ctx.beginPath(); ctx.moveTo(bx + lean * 0.55 - 1, by - hgt * 0.34); ctx.lineTo(bx + lean, by - hgt); ctx.lineTo(bx + lean * 0.7 + 1.5, by - hgt * 0.4); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (e.kind === 'roots') {
      const rise = easeOutQuad(clamp(k / 0.3, 0, 1)), a = 1 - clamp((k - 0.5) / 0.5, 0, 1);
      ctx.save();
      ell(ctx, e.x, e.y, e.r, e.r * 0.36, 'rgba(16,32,18,0.3)');
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * TAU + 0.4, rad = e.r * (0.3 + (i % 3) * 0.16);
        const bx = e.x + Math.cos(ang) * rad, by = e.y + Math.sin(ang) * rad * 0.4;
        const hgt = e.r * (0.4 + (i % 3) * 0.14) * rise * a;
        const sway = Math.sin(t * 9 + i * 1.7) * 5;
        ctx.strokeStyle = rgba('#3f7a45', a * 0.95); ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, by + 8); ctx.quadraticCurveTo(bx + Math.cos(ang) * 10 + sway, by - hgt * 0.6, bx + Math.cos(ang) * 16 + sway, by - hgt); ctx.stroke();
        ctx.strokeStyle = rgba(e.color || '#9ce38f', a * 0.95); ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = rgba('#d8ffd0', a * 0.9);
        ctx.beginPath(); ctx.ellipse(bx + Math.cos(ang) * 20 + sway, by - hgt - 4, 5, 2.4, ang + 0.5, 0, TAU); ctx.fill();
      }
      ctx.restore();
    } else if (e.kind === 'corpse') {
      const a = 1 - k;
      ctx.save();
      if (e.charId) {
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot || 0);
        ctx.globalAlpha = clamp(e.life / 1.1, 0, 1) * 0.9;
        drawCharacter(ctx, e.charId, { time: game.elapsed, walk: 0, move: 0, attack: 0, facing: 1 });
      } else {
        const cache = sprites[e.monsterId];
        if (!cache) { ctx.restore(); continue; }
        const s = e.scale || 0.9;
        ctx.translate(e.x, e.y + 27 * s);
        ctx.rotate((e.rot || 0) * 0.55);
        ctx.globalAlpha = clamp(a * 1.25, 0, 1) * 0.95;
        ctx.scale((e.facing || 1) * s, s);
        const f = ((e.frame | 0) % cache.frames.length + cache.frames.length) % cache.frames.length;
        ctx.drawImage(cache.frames[f], -ORIGIN_X, -ORIGIN_Y);
        if (k > 0.3) { ctx.globalAlpha *= 1 - k; ctx.drawImage(cache.flash[f], -ORIGIN_X, -ORIGIN_Y); }
      }
      ctx.restore();
    }
  }
}

// —— Hạt ————————————————————————————————————————————————————————————————————————
function drawParticles(ctx, game) {
  let addMode = false;
  ctx.save();
  for (const p of game.particles) {
    if (p.dead) continue;
    const a = clamp(p.maxLife > 0 ? p.life / p.maxLife : 0, 0, 1);
    const alpha = a * (p.alpha == null ? 1 : p.alpha);
    if (alpha <= 0.01) continue;
    const wantAdd = !!p.add;
    if (wantAdd !== addMode) { ctx.globalCompositeOperation = wantAdd ? 'lighter' : 'source-over'; addMode = wantAdd; }
    const size = p.size;
    switch (p.type) {
      case 'spark': {
        const sp = Math.hypot(p.vx, p.vy) || 1, len = Math.min(18, size * 3.4) * (0.4 + a * 0.6);
        ctx.strokeStyle = rgba(p.color, alpha); ctx.lineWidth = Math.max(1, size * 0.75); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.vx / sp) * len, p.y - (p.vy / sp) * len); ctx.stroke();
        break;
      }
      case 'smoke': {
        ctx.fillStyle = rgba(p.color, alpha * 0.55);
        ctx.beginPath(); ctx.arc(p.x, p.y, size, 0, TAU); ctx.fill();
        break;
      }
      case 'ember': {
        drawGlow(ctx, p.color, p.x, p.y, size * 6.5, 0.5 * alpha);
        ctx.fillStyle = rgba('#fff0c0', alpha); ctx.fillRect(p.x - size * 0.4, p.y - size * 0.4, size * 0.8, size * 0.8);
        break;
      }
      case 'ice': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = rgba(p.color, alpha);
        ctx.beginPath(); ctx.moveTo(0, -size * 1.5); ctx.lineTo(size * 0.8, 0); ctx.lineTo(0, size * 1.5); ctx.lineTo(-size * 0.8, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba('#ffffff', alpha * 0.6); ctx.fillRect(-size * 0.15, -size * 0.9, size * 0.3, size * 1.2);
        ctx.restore();
        break;
      }
      case 'leaf': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = rgba(p.color, alpha); ctx.beginPath(); ctx.ellipse(0, 0, size * 1.6, size * 0.7, 0, 0, TAU); ctx.fill();
        ctx.restore();
        break;
      }
      case 'rock': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = rgba(p.color, alpha);
        ctx.beginPath(); ctx.moveTo(-size, size * 0.6); ctx.lineTo(-size * 0.5, -size * 0.9); ctx.lineTo(size * 0.6, -size * 0.5); ctx.lineTo(size, size * 0.7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba('#fff1cf', alpha * 0.4); ctx.fillRect(-size * 0.4, -size * 0.7, size * 0.6, size * 0.5);
        ctx.restore();
        break;
      }
      case 'ash': {
        ctx.fillStyle = rgba(p.color, alpha * 0.8);
        ctx.beginPath(); ctx.arc(p.x, p.y, size * (0.5 + 0.5 * a), 0, TAU); ctx.fill();
        break;
      }
      case 'mote': {
        drawGlow(ctx, p.color, p.x, p.y, size * 5.5, 0.6 * alpha);
        ctx.fillStyle = rgba('#fffbe8', alpha * 0.9); ctx.fillRect(p.x - size * 0.35, p.y - size * 0.35, size * 0.7, size * 0.7);
        break;
      }
      default: {
        ctx.fillStyle = rgba(p.color, alpha);
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.8, size * (0.5 + a * 0.5)), 0, TAU); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// —— Chữ nổi (sát thương, chiến ý) ——————————————————————————————————————————————
function drawTexts(ctx, game) {
  if (!game.texts.length) return;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of game.texts) {
    if (t.dead) continue;
    const k = 1 - clamp(t.life / Math.max(0.01, t.maxLife), 0, 1);
    const alpha = t.life > 0.28 ? 1 : clamp(t.life / 0.28, 0, 1);
    const pop = t.big ? 1 + Math.max(0, 1 - k * 6) * 0.55 : 1 + Math.max(0, 1 - k * 8) * 0.18;
    const size = t.size * pop;
    ctx.font = `${t.big ? 700 : 600} ${size}px ${t.big ? FONT_TITLE : FONT_BODY}`;
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(6,9,14,0.85)'; ctx.lineWidth = Math.max(3, size * 0.22);
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
    if (t.big && k < 0.35) { ctx.globalAlpha = (1 - k / 0.35) * 0.55; ctx.fillStyle = '#ffffff'; ctx.fillText(t.text, t.x, t.y); }
  }
  ctx.restore();
}

// —— Cần điều khiển ảo ————————————————————————————————————————————————————————
function drawStick(ctx, game) {
  const s = game.stick;
  if (!s || s.id === null) return;
  ctx.save();
  ctx.globalAlpha = 0.9;
  drawGlow(ctx, '#ffe6a3', s.ox, s.oy, 150, 0.18);
  ctx.fillStyle = 'rgba(8,14,20,0.42)'; ctx.strokeStyle = 'rgba(255,230,170,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.ox, s.oy, 46, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,170,0.22)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(s.ox, s.oy, 30, 0, TAU); ctx.stroke();
  const kx = s.ox + clamp(s.dx, -46, 46), ky = s.oy + clamp(s.dy, -46, 46);
  const g = ctx.createRadialGradient(kx - 5, ky - 6, 2, kx, ky, 22);
  g.addColorStop(0, '#fff4d0'); g.addColorStop(0.6, '#e8b95e'); g.addColorStop(1, '#8a5f22');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(kx, ky, 20, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,225,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}

export { formatTime };
