import { TAU, rgba, ell, circ, rr, poly, line, curve, drawGlow } from './util.js';
import { limb } from './chars.js';

const INK = '#1a1412';

// Sinh Sinh: vượn tai trắng, thích lao tới.
export function drawSinhSinh(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 1.8, sw = Math.sin(ph);
  // Đuôi.
  curve(ctx, [[-18, -26 + B], [-36, -34 + B], [-44, -22 + sw * 4], [-39, -12 + sw * 3]], INK, 6.5);
  curve(ctx, [[-18, -26 + B], [-36, -34 + B], [-44, -22 + sw * 4], [-39, -12 + sw * 3]], '#51616d', 4);
  // Chân sau và chân trước.
  limb(ctx, -12, -20 + B, -15 - sw * 5, -4, 8.5, '#3c4a55', INK, 2.2);
  limb(ctx, 2, -19 + B, 6 + sw * 5, -4, 8.5, '#465763', INK, 2.2);
  ell(ctx, -17 - sw * 5, -2, 8, 4.2, '#e7d9c5', INK, 2);
  ell(ctx, 8 + sw * 5, -2, 8, 4.2, '#e7d9c5', INK, 2);
  // Cánh tay dài chống xuống đất.
  const armA = sw * 5, armB = -sw * 5;
  limb(ctx, -14, -40 + B, -27, -22 + armA * 0.5, 9.5, '#35424c', INK, 2.2);
  limb(ctx, -27, -22 + armA * 0.5, -30, -3 + armA, 8.5, '#3f4e59', INK, 2.2);
  ell(ctx, -30, -1 + armA, 8.5, 5.5, '#dfd0bc', INK, 2.2);
  limb(ctx, 10, -42 + B, 23, -20 + armB * 0.5, 10, '#42525e', INK, 2.2);
  limb(ctx, 23, -20 + armB * 0.5, 27, -3 + armB, 9, '#4a5b67', INK, 2.2);
  ell(ctx, 28, -1 + armB, 9, 5.8, '#e7d9c5', INK, 2.2);
  // Thân.
  const bg = ctx.createLinearGradient(-20, -48 + B, 20, -10 + B);
  bg.addColorStop(0, '#566976'); bg.addColorStop(0.55, '#3b4a55'); bg.addColorStop(1, '#25313a');
  ell(ctx, -1, -29 + B, 23, 21, bg, INK, 2.6);
  ell(ctx, 5, -26 + B, 12, 13, 'rgba(160,175,178,0.35)');
  ctx.strokeStyle = 'rgba(21,29,35,0.45)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-4 + i * 4, -36 + B + i * 5, 12 - i, 3.4, 5.2); ctx.stroke(); }
  // Tai trắng lớn.
  ell(ctx, -8, -54 + B, 11.5, 12, '#f1e8da', INK, 2.4, -0.2);
  ell(ctx, -8, -54 + B, 6, 7, '#e3b8ae', null, 0, -0.2);
  ell(ctx, 18, -57 + B, 10.5, 11.5, '#f1e8da', INK, 2.4, 0.2);
  ell(ctx, 18, -57 + B, 5.2, 6.6, '#e3b8ae', null, 0, 0.2);
  // Mặt.
  ell(ctx, 7, -39 + B, 14.5, 12.5, '#e9dcc9', INK, 2.4);
  ell(ctx, 12, -34 + B, 9, 6.6, '#f4ecdf', '#b9a58e', 1.3);
  // Lông mày cau.
  line(ctx, 0, -48 + B, 7, -46 + B, '#2a2320', 2.4);
  line(ctx, 12, -46.5 + B, 19, -49 + B, '#2a2320', 2.4);
  // Mắt đỏ.
  drawGlow(ctx, '#ff4d3e', 3.5, -43 + B, 12, 0.55);
  circ(ctx, 3.5, -43 + B, 2.3, '#ff5b47'); circ(ctx, 15.5, -44 + B, 2.3, '#ff5b47');
  circ(ctx, 3.2, -43.4 + B, 0.8, '#fff0c9'); circ(ctx, 15.2, -44.4 + B, 0.8, '#fff0c9');
  // Mũi và nanh.
  circ(ctx, 10, -37 + B, 1.4, '#5a463b'); circ(ctx, 15, -37.5 + B, 1.4, '#5a463b');
  curve(ctx, [[6, -32 + B], [12, -30.5 + B], [18, -32.5 + B]], '#5b3b32', 1.8);
  poly(ctx, [[8, -31 + B], [10, -26.5 + B], [12, -30.6 + B]], '#fff7e8', INK, 1.3);
  poly(ctx, [[14, -30.6 + B], [16, -26.5 + B], [18, -31 + B]], '#fff7e8', INK, 1.3);
  // Mào lông.
  curve(ctx, [[2, -55 + B], [4, -63 + B], [10, -64 + B]], '#25313a', 5);
  curve(ctx, [[8, -54 + B], [12, -62 + B], [17, -61 + B]], '#3e4d59', 4);
}

// Lộc Thục: ngựa đầu trắng vằn hổ, phi nước đại.
export function drawLocThuc(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph * 2) * 2.2, sw = Math.sin(ph);
  const TAN = '#c8844b', TAN_D = '#95592f', STRIPE = '#3b2a22';
  // Đuôi.
  curve(ctx, [[-24, -38 + B], [-36, -44 + B], [-42, -34 + sw * 4], [-38, -22 + sw * 3]], INK, 7);
  curve(ctx, [[-24, -38 + B], [-36, -44 + B], [-42, -34 + sw * 4], [-38, -22 + sw * 3]], '#3d2c26', 4.2);
  // Bốn chân.
  const leg = (x, y, dx, color) => {
    limb(ctx, x, y, x + dx, y + 13, 7, color, INK, 2.1);
    limb(ctx, x + dx, y + 13, x + dx + dx * 0.3, -3, 5.8, color, INK, 2.1);
    rr(ctx, x + dx + dx * 0.3 - 4.5, -6, 9.5, 6, 2.2, '#2c2320', INK, 1.8);
  };
  leg(-18, -28 + B, -sw * 6, TAN_D);
  leg(-10, -27 + B, sw * 6, TAN_D);
  leg(14, -28 + B, sw * 7, TAN);
  leg(22, -29 + B, -sw * 7, TAN);
  // Thân.
  const bg = ctx.createLinearGradient(-28, -50 + B, 24, -20 + B);
  bg.addColorStop(0, '#dca063'); bg.addColorStop(0.5, TAN); bg.addColorStop(1, TAN_D);
  ell(ctx, -2, -36 + B, 28, 16.5, bg, INK, 2.6, -0.05);
  // Vằn hổ.
  ctx.fillStyle = STRIPE;
  for (let i = 0; i < 4; i++) {
    const sx = -18 + i * 10;
    ctx.beginPath();
    ctx.moveTo(sx, -51 + B + i * 0.6);
    ctx.quadraticCurveTo(sx + 4, -43 + B, sx - 1, -38 + B + i);
    ctx.quadraticCurveTo(sx + 3, -34 + B, sx + 1, -28 + B + i * 0.5);
    ctx.quadraticCurveTo(sx + 8, -36 + B, sx + 5, -51 + B);
    ctx.closePath(); ctx.fill();
  }
  // Bụng sáng.
  ell(ctx, -2, -27 + B, 19, 7, 'rgba(245,220,180,0.35)');
  // Cổ.
  poly(ctx, [[15, -46 + B], [24, -58 + B], [36, -50 + B], [30, -36 + B]], '#b97946', INK, 2.4);
  // Bờm.
  ctx.fillStyle = '#3b2a24'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, -47 + B); ctx.quadraticCurveTo(18, -62 + B, 28, -66 + B);
  ctx.lineTo(31, -57 + B); ctx.lineTo(25, -55 + B); ctx.lineTo(28, -47 + B); ctx.lineTo(21, -46 + B);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Đầu trắng.
  ell(ctx, 33, -53 + B, 12.5, 10.5, '#f2ebdf', INK, 2.5, 0.25);
  poly(ctx, [[40, -53 + B], [48, -48 + B], [44, -42 + B], [36, -44 + B]], '#f2ebdf', INK, 2.2);
  // Tai.
  poly(ctx, [[27, -61 + B], [26, -71 + B], [33, -63 + B]], '#f2ebdf', INK, 2);
  poly(ctx, [[34, -62 + B], [37, -71 + B], [40, -59 + B]], '#e6ded1', INK, 2);
  // Mắt đỏ.
  drawGlow(ctx, '#ff553e', 34, -54 + B, 12, 0.5);
  circ(ctx, 34, -54 + B, 2.2, '#c8342a'); circ(ctx, 34.6, -54.6 + B, 0.8, '#fff1cf');
  line(ctx, 29, -58 + B, 36, -57 + B, '#3c2a22', 2);
  circ(ctx, 45, -46.5 + B, 1.3, '#4a342d');
  curve(ctx, [[38, -43 + B], [42, -41 + B], [45, -43.5 + B]], '#5f4034', 1.6);
  // Yên cũ / dấu ấn.
  ctx.strokeStyle = 'rgba(90,50,30,0.55)'; ctx.lineWidth = 1.6;
  curve(ctx, [[-6, -50 + B], [0, -44 + B], [-4, -36 + B]], 'rgba(90,50,30,0.55)', 1.6);
}

// Cửu Vĩ Hồ: cáo chín đuôi, phun hồ hỏa.
export function drawCuViHo(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 1.6, sw = Math.sin(ph);
  const CREAM = '#f5e8d4', CREAM_D = '#d5c1a6', FLAME = '#ff7c45';
  // Chín đuôi xòe sau lưng.
  const baseX = -16, baseY = -28 + B;
  for (let i = 8; i >= 0; i--) {
    const a = -2.72 + i * 0.215 + Math.sin(ph + i * 0.7) * 0.05;
    const len = 30 + (i % 2) * 6;
    const curl = Math.sin(ph + i * 0.55) * 5;
    const midX = baseX + Math.cos(a) * len * 0.58 + curl * 0.3, midY = baseY + Math.sin(a) * len * 0.58;
    const endX = baseX + Math.cos(a) * len - curl * 0.5, endY = baseY + Math.sin(a) * len - 6 + curl;
    curve(ctx, [[baseX, baseY], [midX, midY], [endX, endY]], INK, 11);
    curve(ctx, [[baseX, baseY], [midX, midY], [endX, endY]], i % 3 === 0 ? '#fbf1e2' : CREAM, 7.4);
    curve(ctx, [[baseX - 2, baseY + 2], [midX - 1, midY + 2], [endX, endY + 1]], rgba('#c7a47f', 0.65), 1.6);
    // Đầu đuôi lửa.
    drawGlow(ctx, FLAME, endX, endY, 24, 0.45);
    ell(ctx, endX, endY, 6.5, 5.2, i % 2 ? FLAME : '#ffa24f', INK, 1.8, a);
    ell(ctx, endX - 1, endY - 0.6, 3, 2.4, '#ffe09a');
  }
  // Bốn chân ngắn.
  limb(ctx, -8, -18 + B, -8 - sw * 4, -3, 6, CREAM_D, INK, 2);
  limb(ctx, 2, -17 + B, 3 + sw * 4, -3, 6, CREAM_D, INK, 2);
  limb(ctx, 12, -19 + B, 13 + sw * 4, -3, 6, CREAM, INK, 2);
  limb(ctx, 20, -20 + B, 22 - sw * 4, -3, 6, CREAM, INK, 2);
  // Thân.
  const bg = ctx.createLinearGradient(-20, -42 + B, 16, -14 + B);
  bg.addColorStop(0, '#fff7ea'); bg.addColorStop(0.6, CREAM); bg.addColorStop(1, CREAM_D);
  ell(ctx, 0, -28 + B, 21, 13.5, bg, INK, 2.6, -0.08);
  // Đốm lửa trên lưng.
  curve(ctx, [[-6, -37 + B], [0, -33 + B], [8, -35 + B]], 'rgba(255,131,79,0.75)', 3);
  // Đầu.
  ell(ctx, 21, -37 + B, 12, 10.5, '#fff8ec', INK, 2.5, 0.1);
  // Tai nhọn.
  poly(ctx, [[13, -44 + B], [11, -58 + B], [21, -47 + B]], '#fff8ec', INK, 2.2);
  poly(ctx, [[15, -46 + B], [14, -54 + B], [19, -47 + B]], '#ff8a6a');
  poly(ctx, [[24, -46 + B], [30, -57 + B], [32, -43 + B]], '#fff8ec', INK, 2.2);
  poly(ctx, [[26, -46 + B], [29, -53 + B], [30, -45 + B]], '#ff8a6a');
  // Mõm nhọn.
  poly(ctx, [[29, -38 + B], [42, -34 + B], [31, -29 + B]], '#fff8ec', INK, 2.2);
  circ(ctx, 40, -34.5 + B, 1.4, '#3b2824');
  // Mắt hồ ly đỏ.
  drawGlow(ctx, '#ff5a3c', 25, -40 + B, 13, 0.55);
  ell(ctx, 25, -40 + B, 2.8, 2.2, '#c9342b', INK, 1.2, -0.25);
  circ(ctx, 25.7, -40.5 + B, 0.8, '#ffe2a3');
  // Vằn đỏ trên trán.
  curve(ctx, [[22, -46 + B], [24, -43 + B], [26, -46 + B]], '#e5573a', 1.8);
  curve(ctx, [[31, -33 + B], [35, -31 + B], [37, -32.5 + B]], '#6b4a3f', 1.4);
  // Khói lửa nhỏ quanh đuôi.
  for (let i = 0; i < 3; i++) circ(ctx, -34 + Math.sin(ph + i * 2) * 8, -50 - i * 7 + Math.cos(ph) * 3, 1.8, rgba('#ffb15c', 0.8));
}

// Phỉ Phỉ: cầy bờm trắng, đuôi trắng, nhảy vồ.
export function drawPhiPhi(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 1.8, sw = Math.sin(ph);
  const FUR = '#3c5f66', FUR_D = '#263e46', WHITE = '#f3ecdf';
  // Đuôi bông trắng.
  curve(ctx, [[-22, -26 + B], [-36, -34 + B], [-48, -30 + sw * 4], [-50, -20 + sw * 3]], INK, 15);
  curve(ctx, [[-22, -26 + B], [-36, -34 + B], [-48, -30 + sw * 4], [-50, -20 + sw * 3]], WHITE, 11);
  ell(ctx, -50, -19 + sw * 3, 8.5, 7, WHITE, INK, 2.2);
  curve(ctx, [[-30, -29 + B], [-42, -26 + sw * 2], [-46, -22 + sw * 3]], 'rgba(190,175,155,0.6)', 2);
  // Chân ngắn.
  limb(ctx, -14, -16 + B, -17 - sw * 5, -3, 6.5, FUR_D, INK, 2);
  limb(ctx, -5, -15 + B, -4 + sw * 5, -3, 6.5, FUR_D, INK, 2);
  limb(ctx, 10, -17 + B, 11 + sw * 5, -3, 6.5, FUR, INK, 2);
  limb(ctx, 18, -18 + B, 21 - sw * 5, -3, 6.5, FUR, INK, 2);
  // Thân dài.
  const bg = ctx.createLinearGradient(-22, -38 + B, 20, -12 + B);
  bg.addColorStop(0, '#4f7a80'); bg.addColorStop(0.55, FUR); bg.addColorStop(1, FUR_D);
  ell(ctx, -1, -25 + B, 25, 12.5, bg, INK, 2.6, -0.04);
  // Vằn lưng.
  ctx.strokeStyle = 'rgba(20,44,52,0.6)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 8, -35 + B); ctx.quadraticCurveTo(-11 + i * 8, -30 + B, -13 + i * 8, -25 + B); ctx.stroke(); }
  // Bờm trắng quanh cổ.
  const mane = [[12, -37 + B, 10, 9], [19, -41 + B, 8, 10], [18, -28 + B, 9, 8], [8, -29 + B, 8, 8], [13, -45 + B, 7, 7]];
  for (const [mx, my, rx, ry] of mane) ell(ctx, mx, my, rx, ry, WHITE, INK, 2.2);
  for (const [mx, my, rx, ry] of mane) ell(ctx, mx + 0.5, my - 0.6, rx * 0.66, ry * 0.62, '#fffaf0');
  // Đầu.
  ell(ctx, 24, -34 + B, 11.5, 9.5, FUR, INK, 2.5, 0.08);
  // Mõm nhọn.
  poly(ctx, [[31, -36 + B], [42, -31 + B], [32, -27 + B]], '#e9e1d3', INK, 2.2);
  circ(ctx, 40, -31.4 + B, 1.5, '#2b211f');
  // Tai.
  poly(ctx, [[17, -40 + B], [17, -50 + B], [24, -43 + B]], FUR, INK, 2);
  poly(ctx, [[19, -41 + B], [19, -47 + B], [22, -43 + B]], '#d9a69a');
  // Mặt nạ sẫm quanh mắt.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(24, -34 + B, 11.2, 9.2, 0.08, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(16,31,38,0.75)';
  ctx.beginPath(); ctx.ellipse(26, -38 + B, 11, 4.2, 0.1, 0, TAU); ctx.fill();
  ctx.restore();
  // Mắt vàng.
  drawGlow(ctx, '#ffd76a', 26, -37 + B, 12, 0.45);
  ell(ctx, 26, -37 + B, 2.8, 2.2, '#ffd76a', INK, 1.2);
  circ(ctx, 26.4, -37 + B, 1, '#1a1412');
  // Râu mép.
  line(ctx, 36, -31 + B, 44, -34 + B, '#efe5d4', 1.2);
  line(ctx, 36, -30 + B, 43, -28 + B, '#efe5d4', 1.2);
}

// Man Man: chim một cánh một chân, bắn thủy cầu.
export function drawManMan(ctx, frame) {
  const ph = (frame / 4) * TAU, B = Math.cos(ph) * 2, flap = Math.sin(ph) * 0.5;
  const BLUE = '#3b8ea8', BLUE_D = '#225a73', BLUE_L = '#7cc8da';
  // Cánh đơn lớn phía sau.
  ctx.save();
  ctx.translate(-4, -38 + B);
  ctx.rotate(-0.25 + flap * 0.35);
  const wg = ctx.createLinearGradient(0, 0, -38, -26);
  wg.addColorStop(0, BLUE_L); wg.addColorStop(0.55, BLUE); wg.addColorStop(1, BLUE_D);
  ctx.beginPath();
  ctx.moveTo(4, 2); ctx.quadraticCurveTo(-14, -30, -40, -28);
  ctx.quadraticCurveTo(-34, -18, -42, -12); ctx.quadraticCurveTo(-30, -10, -34, -2);
  ctx.quadraticCurveTo(-22, -2, -22, 6); ctx.quadraticCurveTo(-8, 6, 2, 8); ctx.closePath();
  ctx.fillStyle = wg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(217,247,255,0.55)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-2, 1); ctx.quadraticCurveTo(-16 - i * 5, -16 - i * 3, -34 + i * 3, -24 + i * 8); ctx.stroke(); }
  ctx.restore();
  // Đuôi ngắn.
  poly(ctx, [[-13, -31 + B], [-29, -34 + B + flap * 4], [-27, -25 + B + flap * 4], [-13, -25 + B]], BLUE_D, INK, 2.2);
  // Một chân.
  limb(ctx, 2, -21 + B, 0, -7, 4.2, '#e7a45a', INK, 2);
  limb(ctx, 0, -7, -6, -2, 3.2, '#e7a45a', INK, 1.8);
  limb(ctx, 0, -7, 2, -1.5, 3.2, '#e7a45a', INK, 1.8);
  limb(ctx, 0, -7, 8, -2, 3.2, '#e7a45a', INK, 1.8);
  // Thân.
  const bg = ctx.createLinearGradient(-12, -48 + B, 14, -16 + B);
  bg.addColorStop(0, '#7bc9dc'); bg.addColorStop(0.5, BLUE); bg.addColorStop(1, BLUE_D);
  ell(ctx, 0, -33 + B, 16, 15, bg, INK, 2.5, 0.05);
  ell(ctx, 3, -31 + B, 8.5, 10.5, 'rgba(224,247,250,0.55)');
  // Mào lông.
  curve(ctx, [[8, -44 + B], [10, -54 + B + flap * 3], [18, -57 + B + flap * 3]], '#8ed7e7', 4.5);
  curve(ctx, [[11, -43 + B], [16, -51 + B + flap * 3], [23, -52 + B + flap * 3]], '#bfeaf2', 3.5);
  // Đầu.
  ell(ctx, 14, -47 + B, 10, 9.2, '#5db2c8', INK, 2.4);
  circ(ctx, 17, -49 + B, 2.4, '#f8fcff', INK, 1.3); circ(ctx, 17.6, -49 + B, 1.2, INK);
  // Mỏ dài.
  poly(ctx, [[22, -50 + B], [39, -44 + B], [23, -42 + B]], '#f0b05e', INK, 2.2);
  line(ctx, 24, -46 + B, 35, -45 + B, '#a8692e', 1.4);
  // Vệt nước trên cánh.
  curve(ctx, [[-8, -42 + B], [-18, -38 + B], [-22, -30 + B]], 'rgba(207,244,255,0.65)', 2);
}

export { INK };
