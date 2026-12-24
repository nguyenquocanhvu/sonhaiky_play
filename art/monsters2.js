import { TAU, rgba, ell, circ, rr, poly, line, curve, drawGlow } from './util.js';
import { limb } from './chars.js';

const INK = '#1a1412';

function wingFan(ctx, x, y, len, ang, flap, c0, c1, outline = INK) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + flap);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(len * 0.55, -len * 0.34, len, -len * 0.22);
  ctx.quadraticCurveTo(len * 0.9, -len * 0.1, len * 1.06, 0);
  ctx.quadraticCurveTo(len * 0.88, len * 0.1, len * 0.98, len * 0.24);
  ctx.quadraticCurveTo(len * 0.52, len * 0.26, 0, 5);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = outline; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,245,210,0.5)'; ctx.lineWidth = 1.6;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(4, i * 1.5); ctx.quadraticCurveTo(len * 0.5, i * len * 0.12, len * (0.9 + i * 0.03), i * len * 0.18); ctx.stroke();
  }
  ctx.restore();
}

// Lục: cá mình bò có cánh sườn, lượn lượn.
export function drawLuc(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 2, sway = Math.sin(ph) * 6;
  const TEAL = '#51ad96', TEAL_D = '#286c6c', TEAL_L = '#a5e5db';
  // Vây đuôi.
  poly(ctx, [[-38, -21 + sway], [-54, -34 + sway], [-50, -20 + sway], [-55, -9 + sway]], rgba('#8ddcd6', 0.9), INK, 2.2);
  // Cánh sườn (hai bên).
  wingFan(ctx, -2, -29 + B, 27, -2.55, Math.sin(ph) * 0.28, rgba('#9fe7ef', 0.95), rgba('#3d8ca8', 0.9));
  wingFan(ctx, 0, -26 + B, 25, 0.75, -Math.sin(ph) * 0.25, rgba('#8bd8e4', 0.92), rgba('#347c99', 0.9));
  // Thân uốn lượn.
  const pts = [[-40, -20 + sway], [-22, -25 + B], [-2, -27 + B], [16, -33 + B], [25, -37 + B]];
  curve(ctx, pts, INK, 20);
  curve(ctx, pts, TEAL, 15.5);
  curve(ctx, [[-34, -23 + sway], [-20, -28 + B], [-4, -30 + B], [14, -36 + B]], rgba(TEAL_L, 0.8), 4);
  // Vảy.
  ctx.strokeStyle = rgba('#1d5558', 0.55); ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(-24 + i * 11, -22 + B + (i > 1 ? -i * 1.5 : 0), 6.5, 0.2, 2.5); ctx.stroke();
  }
  // Vây lưng.
  poly(ctx, [[4, -39 + B], [10, -50 + B], [14, -39 + B], [20, -46 + B], [20, -37 + B]], rgba('#8cd7cf', 0.9), INK, 2);
  // Đầu cá.
  const bg = ctx.createLinearGradient(22, -48 + B, 40, -28 + B);
  bg.addColorStop(0, '#8bd9c9'); bg.addColorStop(0.5, TEAL); bg.addColorStop(1, TEAL_D);
  ell(ctx, 30, -38 + B, 15, 11.5, bg, INK, 2.5, 0.12);
  // Miệng và râu.
  curve(ctx, [[38, -34 + B], [44, -32 + B], [43, -28 + B]], INK, 2.2);
  curve(ctx, [[40, -34 + B], [48, -38 + B], [52, -33 + B + Math.sin(ph) * 2]], '#bff2ef', 2.2);
  // Mắt to.
  circ(ctx, 32, -41 + B, 4.2, '#f6fcff', INK, 1.6); circ(ctx, 33, -41 + B, 2.1, '#13252c'); circ(ctx, 33.7, -42 + B, 0.8, '#fff');
  line(ctx, 27, -46 + B, 34, -45 + B, '#1b4c52', 2);
  // Vệt sáng bụng.
  ell(ctx, 30, -33 + B, 9, 4, 'rgba(226,250,240,0.4)');
}

// Tất Phương: chim một chân một cánh, lửa.
export function drawTatPhuong(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 2, flap = Math.sin(ph) * 0.32;
  const RED = '#cc442c', RED_D = '#7e2420', ORANGE = '#ff8a42', GOLD = '#ffd273';
  // Đuôi lửa.
  for (let i = -1; i <= 1; i++) {
    const ey = -30 + i * 9 + B, ex = -46 - (i === 0 ? 5 : 0), wave = Math.sin(ph + i) * 4;
    ctx.beginPath();
    ctx.moveTo(-12, -36 + i * 4 + B);
    ctx.quadraticCurveTo(-28, -48 + i * 10 + B + wave, ex, ey + wave);
    ctx.quadraticCurveTo(-28, -32 + i * 8 + B, -12, -30 + i * 4 + B);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? RED : ORANGE; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
    curve(ctx, [[-16, -34 + i * 4 + B], [-28, -40 + i * 8 + B + wave], [ex + 4, ey + wave]], GOLD, 1.8);
  }
  // Cánh đơn lớn.
  ctx.save();
  ctx.translate(-1, -42 + B);
  ctx.rotate(-0.82 + flap);
  const wg = ctx.createLinearGradient(0, 0, 0, -40);
  wg.addColorStop(0, RED_D); wg.addColorStop(0.5, RED); wg.addColorStop(1, ORANGE);
  ctx.beginPath();
  ctx.moveTo(-7, 2); ctx.quadraticCurveTo(-4, -30, -20, -40);
  ctx.quadraticCurveTo(-12, -28, -22, -30); ctx.quadraticCurveTo(-10, -20, -20, -18);
  ctx.quadraticCurveTo(-8, -12, -16, -6); ctx.quadraticCurveTo(-4, -4, -2, 6);
  ctx.closePath();
  ctx.fillStyle = wg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = rgba(GOLD, 0.8); ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-10, -12 - i * 7, -12 - i * 3, -30 - i * 2); ctx.stroke(); }
  ctx.restore();
  // Một chân dài.
  limb(ctx, 2, -23 + B, 3, -8, 4.4, '#e9a052', INK, 2);
  limb(ctx, 3, -8, -4, -2, 3.4, '#f0b05e', INK, 1.8);
  limb(ctx, 3, -8, 4, -1, 3.4, '#f0b05e', INK, 1.8);
  limb(ctx, 3, -8, 10, -2.5, 3.4, '#f0b05e', INK, 1.8);
  // Thân.
  const bg = ctx.createLinearGradient(-14, -52 + B, 14, -20 + B);
  bg.addColorStop(0, '#ff9c4f'); bg.addColorStop(0.5, RED); bg.addColorStop(1, RED_D);
  ell(ctx, 0, -36 + B, 17.5, 15.5, bg, INK, 2.6, 0.06);
  ell(ctx, 3, -33 + B, 9, 11, 'rgba(255,198,107,0.55)');
  ctx.strokeStyle = 'rgba(255,224,160,0.55)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(2, -43 + B + i * 5.5, 9 - i, 0.3, 2.7); ctx.stroke(); }
  // Đầu.
  ell(ctx, 14, -53 + B, 10.5, 9.6, '#e4582f', INK, 2.4);
  // Mào lửa.
  ctx.beginPath(); ctx.moveTo(8, -60 + B); ctx.quadraticCurveTo(4, -72 + B, 10, -80 + B + flap * 6); ctx.quadraticCurveTo(12, -69 + B, 15, -62 + B); ctx.closePath();
  ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -61 + B); ctx.quadraticCurveTo(16, -72 + B, 23, -75 + B + flap * 5); ctx.quadraticCurveTo(20, -66 + B, 20, -59 + B); ctx.closePath();
  ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
  // Mỏ vàng nhọn.
  poly(ctx, [[22, -56 + B], [38, -49 + B], [23, -46 + B]], GOLD, INK, 2.2);
  line(ctx, 25, -51 + B, 33, -49.6 + B, '#a86928', 1.4);
  // Mắt.
  drawGlow(ctx, '#fff0b0', 16, -55 + B, 12, 0.45);
  ell(ctx, 16, -55 + B, 2.8, 2.3, '#fff6dc', INK, 1.3);
  circ(ctx, 16.6, -55 + B, 1.1, '#2a1410');
  line(ctx, 10.5, -59 + B, 17, -58.6 + B, '#5a1a14', 2.2);
  // Đốm lửa.
  for (let i = 0; i < 3; i++) circ(ctx, -8 - i * 6, -54 - i * 5 + Math.sin(ph + i) * 4, 1.8, rgba(GOLD, 0.85));
}

// Đế Giang: đầu người thân chim, bốn cánh sáu chân.
export function drawDeGiang(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 1.8, sw = Math.sin(ph), flap = Math.sin(ph) * 0.24;
  const OLIVE = '#8a7a3f', OLIVE_D = '#554a2b', GOLD = '#d8b66a', CREAM = '#f0e4c2';
  // Bốn cánh.
  wingFan(ctx, -6, -42 + B, 30, -2.42, flap * 0.6, '#d8c07b', '#8a6d34');
  wingFan(ctx, 8, -42 + B, 30, -0.85, -flap * 0.6, '#e2cb8b', '#967a3d');
  wingFan(ctx, -8, -32 + B, 25, 2.72, -flap * 0.6, '#c2a760', '#6f582c');
  wingFan(ctx, 8, -32 + B, 25, 0.42, flap * 0.6, '#cdb26c', '#7a6230');
  // Đuôi.
  for (let i = -1; i <= 1; i++) {
    ctx.save(); ctx.translate(-22, -30 + B); ctx.rotate(Math.PI + i * 0.28 + sw * 0.05);
    const tg = ctx.createLinearGradient(0, 0, -24, 0); tg.addColorStop(0, OLIVE_D); tg.addColorStop(1, '#d8b66a');
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-25, -3); ctx.lineTo(-27, 0); ctx.lineTo(-22, 3); ctx.lineTo(0, 4); ctx.closePath();
    ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  }
  // Sáu chân.
  for (let i = 0; i < 6; i++) {
    const x = -15 + i * 6, s = (i % 2 === 0 ? sw : -sw) * 3.5;
    limb(ctx, x, -21 + B, x + s - 2, -11, 3.4, OLIVE_D, INK, 1.7);
    limb(ctx, x + s - 2, -11, x + s + (i < 3 ? -3 : 3), -2, 3, GOLD, INK, 1.7);
    line(ctx, x + s + (i < 3 ? -6 : 0), -1.5, x + s, -2.5, '#3b2f1f', 1.6);
  }
  // Thân chim.
  const bg = ctx.createLinearGradient(-20, -50 + B, 20, -14 + B);
  bg.addColorStop(0, '#c3ad68'); bg.addColorStop(0.5, OLIVE); bg.addColorStop(1, OLIVE_D);
  ell(ctx, 0, -32 + B, 23, 17, bg, INK, 2.6);
  ell(ctx, 3, -28 + B, 13, 10, 'rgba(240,228,194,0.55)');
  ctx.strokeStyle = rgba('#4f4327', 0.6); ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-2, -36 + B + i * 5, 12 - i * 2, 0.3, 2.7); ctx.stroke(); }
  // Cổ.
  rr(ctx, 8, -47 + B, 13, 13, 5, '#6f5c33', INK, 2.2);
  // Đầu người.
  const hx = 14, hy = -58 + B;
  ell(ctx, hx, hy, 12.5, 12.5, '#eac8a0', INK, 2.5);
  // Tóc đen hai bên.
  ell(ctx, hx - 10, hy - 1, 5, 8, '#25211f', INK, 1.8, 0.25);
  ell(ctx, hx + 10, hy - 1, 4.5, 8, '#25211f', INK, 1.8, -0.25);
  // Râu tóc mai.
  curve(ctx, [[hx - 8, hy + 5], [hx - 5, hy + 12], [hx - 2, hy + 9]], '#25211f', 2.6);
  curve(ctx, [[hx + 8, hy + 5], [hx + 5, hy + 12], [hx + 2, hy + 9]], '#25211f', 2.6);
  // Mắt, mày nghiêm.
  ell(ctx, hx - 4.2, hy - 1.5, 2.1, 2.7, '#1f1a17'); ell(ctx, hx + 4.2, hy - 1.5, 2.1, 2.7, '#1f1a17');
  circ(ctx, hx - 3.6, hy - 2.2, 0.8, '#fff5dc'); circ(ctx, hx + 4.8, hy - 2.2, 0.8, '#fff5dc');
  line(ctx, hx - 8.5, hy - 5.5, hx - 1.5, hy - 4, '#231c18', 2.2);
  line(ctx, hx + 1.5, hy - 4, hx + 8.5, hy - 5.5, '#231c18', 2.2);
  // Mũi, miệng, râu.
  curve(ctx, [[hx, hy - 1], [hx - 1, hy + 2], [hx + 1, hy + 2.6]], '#b78765', 1.5);
  curve(ctx, [[hx - 4, hy + 6], [hx, hy + 7.4], [hx + 4, hy + 6]], '#7c4c3d', 1.6);
  curve(ctx, [[hx - 3, hy + 9.5], [hx, hy + 12.5], [hx + 3, hy + 9.5]], '#3b302b', 2.2);
  // Mão vàng.
  ctx.beginPath();
  ctx.moveTo(hx - 11, hy - 8.5); ctx.lineTo(hx - 8, hy - 15); ctx.lineTo(hx - 3, hy - 12); ctx.lineTo(hx, hy - 18);
  ctx.lineTo(hx + 3, hy - 12); ctx.lineTo(hx + 8, hy - 15); ctx.lineTo(hx + 11, hy - 8.5); ctx.quadraticCurveTo(hx, hy - 12, hx - 11, hy - 8.5);
  ctx.closePath(); ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  circ(ctx, hx, hy - 11.5, 2.4, '#b9362e', INK, 1.3);
}

// Quỳ: trâu một chân, dậm đất chấn động.
export function drawQuy(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 2, sway = Math.sin(ph) * 5;
  const COW = '#4e5f7c', COW_D = '#2b364d', COW_L = '#90a5c2';
  // Đuôi có chùm lông.
  curve(ctx, [[-26, -34 + B], [-40, -44 + sway], [-46, -34 + sway], [-43, -24 + sway]], INK, 6.5);
  curve(ctx, [[-26, -34 + B], [-40, -44 + sway], [-46, -34 + sway], [-43, -24 + sway]], COW_D, 3.8);
  ell(ctx, -43, -21 + sway, 5.5, 7, '#1d2638', INK, 2, 0.3);
  // Một chân trụ duy nhất.
  limb(ctx, -2, -20 + B, -2 - sway * 0.8, -8, 14, COW_D, INK, 2.4);
  rr(ctx, -11 - sway * 0.8, -9, 18, 9, 3.5, '#1c2435', INK, 2.2);
  line(ctx, -9 - sway * 0.8, -5, 4 - sway * 0.8, -5, '#5a6a86', 1.5);
  // Bờm gáy dựng.
  for (let i = 0; i < 4; i++) {
    const mx = -22 + i * 9, my = -50 + B - Math.sin((i / 3) * Math.PI) * 7;
    poly(ctx, [[mx - 5, my + 5], [mx, my - 8], [mx + 6, my + 5]], '#232d43', INK, 2);
  }
  // Thân trâu lớn.
  const bg = ctx.createLinearGradient(-30, -56 + B, 26, -12 + B);
  bg.addColorStop(0, COW_L); bg.addColorStop(0.45, COW); bg.addColorStop(1, COW_D);
  ell(ctx, -1, -34 + B, 30, 21, bg, INK, 2.8);
  ell(ctx, 0, -26 + B, 19, 9, 'rgba(174,194,220,0.3)');
  // Vằn lôi điện phát sáng trên hông.
  drawGlow(ctx, '#7fe0ff', -8, -36 + B, 24, 0.35);
  ctx.strokeStyle = rgba('#a8f0ff', 0.95); ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -44 + B); ctx.lineTo(-10, -37 + B); ctx.lineTo(-15, -35 + B); ctx.lineTo(-5, -27 + B); ctx.lineTo(-1, -32 + B);
  ctx.stroke();
  ctx.strokeStyle = rgba('#e9fbff', 0.7); ctx.lineWidth = 1;
  ctx.stroke();
  // Đầu.
  const hg = ctx.createLinearGradient(14, -56 + B, 40, -28 + B);
  hg.addColorStop(0, '#7387a6'); hg.addColorStop(0.5, '#52627e'); hg.addColorStop(1, '#2e3950');
  ell(ctx, 26, -42 + B, 16, 13.5, hg, INK, 2.6, 0.08);
  // Mõm.
  ell(ctx, 34, -36 + B, 9, 7, '#879bb8', INK, 2.2);
  circ(ctx, 39, -37 + B, 1.5, '#1d2537');
  curve(ctx, [[31, -31 + B], [36, -29.5 + B], [41, -32 + B]], '#1d2537', 1.8);
  // Hai sừng lớn.
  ctx.lineCap = 'round';
  curve(ctx, [[26, -52 + B], [38, -66 + B], [51, -59 + B]], INK, 9.5);
  curve(ctx, [[26, -52 + B], [38, -66 + B], [51, -59 + B]], '#f0d79a', 5.8);
  curve(ctx, [[20, -52 + B], [28, -68 + B], [39, -70 + B]], INK, 9.5);
  curve(ctx, [[20, -52 + B], [28, -68 + B], [39, -70 + B]], '#f7e3b0', 5.8);
  // Tai.
  ell(ctx, 13, -48 + B, 6.5, 4.2, '#3a4862', INK, 2, -0.5);
  // Mắt đỏ vàng.
  drawGlow(ctx, '#ffb347', 28, -44 + B, 14, 0.5);
  ell(ctx, 28, -44 + B, 3, 2.3, '#ffc35a', INK, 1.3, 0.1);
  circ(ctx, 28.6, -44 + B, 1.1, '#2a140e');
  line(ctx, 22, -49 + B, 31, -47.5 + B, '#1e2538', 2.6);
  // Xoáy lông trán.
  curve(ctx, [[20, -55 + B], [24, -58 + B], [28, -56 + B]], '#2e3950', 3);
  // Tia điện nhỏ.
  for (let i = 0; i < 3; i++) {
    const lx = -24 + i * 14 + Math.sin(ph + i) * 3, ly = -58 - (i % 2) * 6 + B;
    ctx.strokeStyle = rgba('#b5f2ff', 0.85); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 3, ly - 4); ctx.lineTo(lx, ly - 5); ctx.lineTo(lx + 3, ly - 9); ctx.stroke();
  }
}
