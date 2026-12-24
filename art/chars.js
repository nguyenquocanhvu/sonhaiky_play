import { TAU, clamp, lerp, rgba, ell, circ, rr, poly, line, curve, drawGlow, easeOut } from './util.js';

const INK = '#111c26';

function angLerp(a, b, t) {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
}

function limb(ctx, x1, y1, x2, y2, w, color, ink = INK, ow = 2) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink; ctx.lineWidth = w + ow * 2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function armWithSleeve(ctx, sx, sy, hx, hy, sleeveColor, cuffColor, skin, width = 7, sleeveW = 10) {
  const ang = Math.atan2(hy - sy, hx - sx);
  const len = Math.hypot(hx - sx, hy - sy) || 1;
  const mx = sx + (hx - sx) * 0.58, my = sy + (hy - sy) * 0.58;
  // Ống tay rộng kiểu cổ phong.
  const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(sx + px * width, sy + py * width);
  ctx.quadraticCurveTo(mx + px * sleeveW, my + py * sleeveW, hx + px * (sleeveW * 0.92), hy + py * (sleeveW * 0.92));
  ctx.lineTo(hx - px * (sleeveW * 0.92), hy - py * (sleeveW * 0.92));
  ctx.quadraticCurveTo(mx - px * sleeveW, my - py * sleeveW, sx - px * width, sy - py * width);
  ctx.closePath();
  ctx.fillStyle = sleeveColor;
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  // Viền tay áo.
  ctx.strokeStyle = cuffColor; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(hx + px * (sleeveW * 0.72), hy + py * (sleeveW * 0.72));
  ctx.lineTo(hx - px * (sleeveW * 0.72), hy - py * (sleeveW * 0.72));
  ctx.stroke();
  // Bàn tay.
  circ(ctx, hx + Math.cos(ang) * 2.5, hy + Math.sin(ang) * 2.5, 4.2, skin, INK, 1.8);
}

function eye(ctx, x, y, rx = 2.4, ry = 3.3, color = '#122330', tilt = 0, glint = true) {
  ell(ctx, x, y, rx, ry, color, null, 0, tilt);
  if (glint) circ(ctx, x + rx * 0.35, y - ry * 0.38, rx * 0.42, 'rgba(255,255,255,0.9)');
  else circ(ctx, x + rx * 0.2, y - ry * 0.25, rx * 0.28, rgba(color, 0.8));
}

function sword(ctx, x, y, ang, len, bladeA, bladeB, guard = '#f4d27c', glowColor = null, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.globalAlpha = alpha;
  if (glowColor) drawGlow(ctx, glowColor, len * 0.6, 0, len * 1.3, 0.38);
  // Chuôi kiếm.
  rr(ctx, -11, -2.8, 12, 5.6, 2.4, '#3a2a24', INK, 1.8);
  // Đốc và vành chắn.
  rr(ctx, 0, -6.5, 4.5, 13, 2, guard, INK, 1.8);
  ctx.fillStyle = guard;
  ctx.beginPath(); ctx.moveTo(5, -5); ctx.quadraticCurveTo(10, -9, 13, -4); ctx.lineTo(11, 0); ctx.lineTo(13, 4); ctx.quadraticCurveTo(10, 9, 5, 5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
  // Lưỡi kiếm.
  const grd = ctx.createLinearGradient(0, -4, 0, 4);
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.45, bladeA); grd.addColorStop(1, bladeB);
  ctx.beginPath();
  ctx.moveTo(12, -3.6); ctx.lineTo(len - 8, -3.2); ctx.lineTo(len, 0); ctx.lineTo(len - 8, 3.2); ctx.lineTo(12, 3.6); ctx.closePath();
  ctx.fillStyle = grd; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
  line(ctx, 15, -1.2, len - 7, -0.8, 'rgba(255,255,255,0.8)', 1.1);
  ctx.restore();
}

function drawLinhNguyet(ctx, o) {
  const { bob, stride, swingSmooth, atkLocal, attack, time } = o;
  const SKIN = '#f7dcc8', SKIN_SH = '#e5b59f', HAIR = '#143a53', HAIR_HI = '#3f88ab';
  const ROBE = '#e9f8fa', ROBE_SH = '#8fcfe2', DEEP = '#245c7d', GOLD = '#f3d487';

  // Dải lụa nước bay phía sau.
  const wav = Math.sin(time * 3.2) * 5;
  ctx.save();
  ctx.lineCap = 'round';
  curve(ctx, [[-10, -46 + bob], [-34 - stride * 3, -58 + wav], [-48, -34 + wav * 1.4], [-38, -18 + wav]], rgba('#6fd8f6', 0.35), 8);
  curve(ctx, [[-10, -46 + bob], [-34 - stride * 3, -58 + wav], [-48, -34 + wav * 1.4], [-38, -18 + wav]], rgba('#d8f8ff', 0.85), 2.2);
  ctx.restore();

  // Tóc dài sau lưng.
  ctx.beginPath();
  ctx.moveTo(-8, -66 + bob);
  ctx.quadraticCurveTo(-28 - stride * 2, -58 + bob, -31 - stride * 3, -32 + bob + wav * 0.5);
  ctx.quadraticCurveTo(-26, -18 + bob, -15, -26 + bob);
  ctx.lineTo(-8, -42 + bob);
  ctx.closePath();
  ctx.fillStyle = HAIR; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  curve(ctx, [[-14, -60 + bob], [-26, -46 + bob], [-27, -30 + bob + wav * 0.5]], HAIR_HI, 2.2);

  // Chân và hài.
  const lx = -5 - stride * 5.5, rx = 5 + stride * 5.5;
  limb(ctx, -5, -27 + bob, lx, -7 + bob, 4.6, '#27475d');
  limb(ctx, 5, -27 + bob, rx, -7 + bob, 4.6, '#27475d');
  ell(ctx, lx + 2, -4 + bob, 6, 3.4, '#e6f4f5', INK, 1.8);
  ell(ctx, rx + 2, -4 + bob, 6, 3.4, '#e6f4f5', INK, 1.8);

  // Váy áo.
  ctx.beginPath();
  ctx.moveTo(-10, -38 + bob);
  ctx.quadraticCurveTo(-16, -26 + bob, -19 - stride * 1.5, -12 + bob);
  ctx.quadraticCurveTo(-6, -8 + bob + Math.sin(time * 2) * 0.8, 8, -11 + bob);
  ctx.quadraticCurveTo(17, -24 + bob, 10, -38 + bob);
  ctx.closePath();
  const rg = ctx.createLinearGradient(0, -38 + bob, 0, -8 + bob);
  rg.addColorStop(0, ROBE); rg.addColorStop(0.6, '#bfe7f0'); rg.addColorStop(1, ROBE_SH);
  ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  // Nếp váy và viền sóng nước.
  curve(ctx, [[-8, -34 + bob], [-10, -22 + bob], [-13 - stride, -13 + bob]], 'rgba(46,111,142,0.35)', 1.5);
  curve(ctx, [[4, -34 + bob], [7, -22 + bob], [4, -12 + bob]], 'rgba(46,111,142,0.3)', 1.5);
  ctx.beginPath();
  ctx.moveTo(-18 - stride, -13 + bob);
  ctx.quadraticCurveTo(-9, -9 + bob, 0, -12 + bob);
  ctx.quadraticCurveTo(9, -9 + bob, 13, -12 + bob);
  ctx.strokeStyle = DEEP; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.stroke();

  // Thân áo.
  ctx.beginPath();
  ctx.moveTo(-10, -51 + bob);
  ctx.quadraticCurveTo(-12, -42 + bob, -9, -35 + bob);
  ctx.lineTo(9, -35 + bob);
  ctx.quadraticCurveTo(12, -43 + bob, 10, -51 + bob);
  ctx.quadraticCurveTo(0, -55 + bob, -10, -51 + bob);
  ctx.closePath();
  ctx.fillStyle = ROBE; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // Cổ áo giao lĩnh.
  ctx.beginPath(); ctx.moveTo(-6, -52 + bob); ctx.lineTo(2, -41 + bob); ctx.lineTo(7, -50 + bob); ctx.closePath();
  ctx.fillStyle = '#cfeaf1'; ctx.fill();
  line(ctx, -6, -52 + bob, 3, -39 + bob, DEEP, 2.6);
  line(ctx, -4, -52 + bob, 4, -40 + bob, GOLD, 1);
  line(ctx, 7, -50 + bob, 3, -41 + bob, DEEP, 2.2);
  // Đai lưng.
  rr(ctx, -10.5, -37 + bob, 21, 5.5, 2.2, DEEP, INK, 1.6);
  circ(ctx, 2, -34 + bob, 3.2, GOLD, INK, 1.5);
  curve(ctx, [[2, -31 + bob], [4, -24 + bob], [1, -18 + bob]], GOLD, 1.8);

  // Tay sau (bên trái).
  const backHandX = -15, backHandY = -34 + bob - stride * 2;
  armWithSleeve(ctx, -8, -47 + bob, backHandX, backHandY, ROBE_SH, GOLD, SKIN, 5.5, 8.5);

  // Tay trước và kiếm.
  const sx = 8, sy = -46 + bob;
  const ang = angLerp(0.95, atkLocal, swingSmooth);
  const dist = 17;
  const hx = sx + Math.cos(ang) * dist, hy = sy + Math.sin(ang) * dist;
  armWithSleeve(ctx, sx, sy, hx, hy, ROBE, GOLD, SKIN, 6, 9.5);
  sword(ctx, hx, hy, ang, 38, '#b9f2ff', '#4db4dd', GOLD, '#72ddff', 1);
  // Giọt nước bay quanh kiếm khi xuất chiêu.
  if (attack > 0.05) {
    const k = swingSmooth;
    for (let i = 0; i < 3; i++) {
      const px = hx + Math.cos(ang) * (14 + i * 9) + Math.sin(time * 9 + i) * 4;
      const py = hy + Math.sin(ang) * (14 + i * 9) + Math.cos(time * 8 + i) * 4;
      circ(ctx, px, py, 1.8 - i * 0.3, rgba('#bff3ff', k * 0.9));
    }
  }

  // Đầu.
  const hb = bob + Math.sin(time * 1.8) * 0.5;
  rr(ctx, -3.5, -55 + hb, 7, 8, 3, SKIN_SH, INK, 1.8);
  // Tóc sau đầu.
  ell(ctx, 0, -66 + hb, 17.5, 17, HAIR, INK, 2.2);
  // Mặt.
  ell(ctx, 1, -62 + hb, 13.5, 13, SKIN, INK, 2.2);
  // Tóc mái.
  ctx.beginPath();
  ctx.moveTo(-14, -66 + hb);
  ctx.quadraticCurveTo(-12, -80 + hb, 2, -80 + hb);
  ctx.quadraticCurveTo(15, -79 + hb, 16, -64 + hb);
  ctx.quadraticCurveTo(10, -71 + hb, 5, -66 + hb);
  ctx.quadraticCurveTo(1, -73 + hb, -4, -67 + hb);
  ctx.quadraticCurveTo(-8, -72 + hb, -14, -66 + hb);
  ctx.closePath();
  ctx.fillStyle = HAIR; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  curve(ctx, [[-8, -75 + hb], [0, -77 + hb], [8, -75 + hb]], HAIR_HI, 2.2);
  // Lọn tóc mai.
  curve(ctx, [[-11, -66 + hb], [-14, -55 + hb], [-10, -48 + hb]], HAIR, 4.5);
  curve(ctx, [[12, -67 + hb], [15, -58 + hb], [12, -52 + hb]], HAIR, 3.6);
  // Trâm ngọc trăng lưỡi liềm.
  circ(ctx, -11, -74 + hb, 4.6, GOLD, INK, 1.5);
  circ(ctx, -10, -74 + hb, 3, '#9fe4f5');
  curve(ctx, [[-16, -78 + hb], [-6, -80 + hb], [-1, -75 + hb]], '#fff0bd', 1.5);
  line(ctx, -15, -70 + hb, -22, -62 + hb, GOLD, 1.6);
  circ(ctx, -23, -60 + hb, 2.2, '#e8fbff', INK, 1.2);
  // Ngũ quan.
  eye(ctx, -3.2, -62 + hb, 2.5, 3.5, '#0f3047');
  eye(ctx, 6.6, -62 + hb, 2.5, 3.5, '#0f3047');
  ctx.strokeStyle = '#264459'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6.8, -67.5 + hb); ctx.quadraticCurveTo(-3, -69.4 + hb, 0.4, -67.5 + hb); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.4, -67.5 + hb); ctx.quadraticCurveTo(7.4, -69.4 + hb, 10, -67.2 + hb); ctx.stroke();
  ell(ctx, -4.8, -55.5 + hb, 3, 1.6, 'rgba(242,130,130,0.35)');
  ell(ctx, 8.2, -55.5 + hb, 3, 1.6, 'rgba(242,130,130,0.35)');
  ctx.strokeStyle = '#a44c55'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(1, -53.5 + hb); ctx.quadraticCurveTo(2.6, -52.4 + hb, 4.2, -53.6 + hb); ctx.stroke();
}

function drawXichVu(ctx, o) {
  const { bob, stride, swingSmooth, atkLocal, attack, time } = o;
  const SKIN = '#f4cfb4', SKIN_SH = '#d9a587', INK2 = '#2a1b1d';
  const RED = '#c33d2d', RED_D = '#7c231f', RED_L = '#ee6b45', GOLD = '#f5c96f', DARK = '#251a22';

  // Khăn lửa bay phía sau.
  const w1 = Math.sin(time * 3.6) * 6, w2 = Math.cos(time * 3.1) * 5;
  curve(ctx, [[-6, -49 + bob], [-30 - stride * 2, -58 + w1], [-48, -40 + w1 * 1.3], [-42, -24 + w2]], rgba(RED_D, 0.9), 9);
  curve(ctx, [[-6, -49 + bob], [-30 - stride * 2, -58 + w1], [-48, -40 + w1 * 1.3], [-42, -24 + w2]], rgba(RED_L, 0.85), 3.5);
  curve(ctx, [[-4, -45 + bob], [-24 - stride * 2, -44 + w2], [-38, -26 + w1]], rgba(GOLD, 0.8), 2.2);

  // Chân, quần và hài.
  const lx = -6 - stride * 6, rx = 6 + stride * 6;
  limb(ctx, -5, -27 + bob, lx, -7 + bob, 5.6, '#3b222b', INK2);
  limb(ctx, 5, -27 + bob, rx, -7 + bob, 5.6, '#3b222b', INK2);
  // Hài đỏ viền vàng.
  ell(ctx, lx + 2, -4 + bob, 7.5, 4, '#a52f27', INK2, 2);
  ell(ctx, rx + 2, -4 + bob, 7.5, 4, '#a52f27', INK2, 2);
  line(ctx, lx - 3, -5 + bob, lx + 5, -5 + bob, GOLD, 1.6);
  line(ctx, rx - 3, -5 + bob, rx + 5, -5 + bob, GOLD, 1.6);

  // Vạt áo đỏ xẻ tà.
  ctx.beginPath();
  ctx.moveTo(-11, -38 + bob);
  ctx.quadraticCurveTo(-18, -26 + bob, -21 - stride * 2, -11 + bob);
  ctx.lineTo(-8, -14 + bob);
  ctx.quadraticCurveTo(-5, -22 + bob, -3, -35 + bob);
  ctx.closePath();
  ctx.fillStyle = RED_D; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -38 + bob);
  ctx.quadraticCurveTo(19, -26 + bob, 22 + stride * 2, -10 + bob);
  ctx.lineTo(8, -14 + bob);
  ctx.quadraticCurveTo(5, -23 + bob, 3, -35 + bob);
  ctx.closePath();
  const rg = ctx.createLinearGradient(0, -38 + bob, 0, -10 + bob);
  rg.addColorStop(0, RED_L); rg.addColorStop(1, RED);
  ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.stroke();
  // Vân lửa vàng trên vạt áo.
  curve(ctx, [[8, -34 + bob], [12, -26 + bob], [10, -17 + bob]], GOLD, 1.8);
  curve(ctx, [[13, -30 + bob], [16 + stride, -22 + bob], [15 + stride, -15 + bob]], GOLD, 1.4);
  curve(ctx, [[-8, -34 + bob], [-12, -25 + bob], [-15 - stride, -16 + bob]], GOLD, 1.5);

  // Thân giáp đỏ.
  ctx.beginPath();
  ctx.moveTo(-11, -51 + bob);
  ctx.quadraticCurveTo(-13, -43 + bob, -10, -35 + bob);
  ctx.lineTo(10, -35 + bob);
  ctx.quadraticCurveTo(13, -43 + bob, 11, -51 + bob);
  ctx.quadraticCurveTo(0, -56 + bob, -11, -51 + bob);
  ctx.closePath();
  const tg = ctx.createLinearGradient(-10, -52 + bob, 12, -35 + bob);
  tg.addColorStop(0, RED_L); tg.addColorStop(0.55, RED); tg.addColorStop(1, RED_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.stroke();
  // Cổ áo chéo đen.
  ctx.beginPath(); ctx.moveTo(-7, -52 + bob); ctx.lineTo(2, -40 + bob); ctx.lineTo(7, -50 + bob); ctx.closePath();
  ctx.fillStyle = DARK; ctx.fill();
  line(ctx, -7, -52 + bob, 3, -38 + bob, GOLD, 2.2);
  line(ctx, 7, -51 + bob, 3, -42 + bob, GOLD, 1.4);
  // Đai lưng và ấn hỏa.
  rr(ctx, -11, -38 + bob, 22, 6, 2.4, DARK, INK2, 1.8);
  rr(ctx, -11, -38 + bob, 22, 2.2, 1.2, GOLD);
  circ(ctx, 1, -34.5 + bob, 3.4, '#ff8a4a', INK2, 1.5);
  circ(ctx, 1, -34.5 + bob, 1.5, '#ffe3a3');
  // Giáp vai vàng.
  ctx.beginPath();
  ctx.moveTo(4, -52 + bob); ctx.quadraticCurveTo(15, -59 + bob, 19, -49 + bob); ctx.quadraticCurveTo(15, -44 + bob, 7, -46 + bob); ctx.closePath();
  ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  curve(ctx, [[8, -51 + bob], [13, -52 + bob], [16, -48 + bob]], '#fff1bf', 1.5);

  // Tay sau nắm đấm.
  const bhx = -15, bhy = -34 + bob - stride * 2;
  limb(ctx, -9, -47 + bob, -13, -39 + bob, 5.5, RED_D, INK2, 2);
  limb(ctx, -13, -39 + bob, bhx, bhy, 5, '#e7b696', INK2, 2);
  circ(ctx, bhx, bhy, 4.2, SKIN, INK2, 1.8);
  // Vòng tay vàng.
  line(ctx, -14, -40 + bob, -9, -43 + bob, GOLD, 2);

  // Tay trước, hỏa cầu trong lòng bàn tay.
  const sx = 8, sy = -47 + bob;
  const ang = angLerp(1.0, atkLocal, swingSmooth);
  const dist = 17 + swingSmooth * 4;
  const hx = sx + Math.cos(ang) * dist, hy = sy + Math.sin(ang) * dist;
  armWithSleeve(ctx, sx, sy, hx, hy, RED_L, GOLD, SKIN, 5.5, 8.2);
  // Hỏa cầu.
  const fl = 0.85 + 0.15 * Math.sin(time * 16) + swingSmooth * 0.35;
  const ox = hx + Math.cos(ang) * 7, oy = hy + Math.sin(ang) * 7;
  drawGlow(ctx, '#ff7a3d', ox, oy, 58 * fl, 0.65);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(ang);
  // Đuôi lửa.
  const fg = ctx.createLinearGradient(-26, 0, 8, 0);
  fg.addColorStop(0, 'rgba(255,120,50,0)'); fg.addColorStop(1, 'rgba(255,168,70,0.95)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-26 * fl, 0);
  ctx.quadraticCurveTo(-10, -7 * fl, 5, -6);
  ctx.quadraticCurveTo(10, 0, 5, 6);
  ctx.quadraticCurveTo(-9, 7 * fl, -26 * fl, 0);
  ctx.fill();
  ctx.restore();
  circ(ctx, ox, oy, 6.2 * fl, '#ff8f43', INK2, 1.8);
  circ(ctx, ox - 0.8, oy - 0.8, 3.9 * fl, '#ffd57a');
  circ(ctx, ox - 1.4, oy - 1.4, 1.8 * fl, '#fff8dc');
  // Đốm lửa bay lên.
  for (let i = 0; i < 3; i++) {
    const t = (time * 2.2 + i * 0.37) % 1;
    circ(ctx, ox - 4 + Math.sin(time * 7 + i * 3) * 6, oy - 8 - t * 20, 1.8 * (1 - t), rgba('#ffc06a', 1 - t));
  }

  // Đầu.
  const hb = bob + Math.sin(time * 1.9) * 0.5;
  rr(ctx, -3.5, -55 + hb, 7, 8, 3, SKIN_SH, INK2, 1.8);
  // Tóc sau dựng hỏa diệm.
  ctx.beginPath();
  ctx.moveTo(-15, -64 + hb);
  ctx.lineTo(-25, -76 + hb + w1 * 0.3);
  ctx.lineTo(-16, -76 + hb);
  ctx.lineTo(-23, -91 + hb + w2 * 0.4);
  ctx.lineTo(-8, -81 + hb);
  ctx.lineTo(-8, -92 + hb + w1 * 0.3);
  ctx.lineTo(3, -80 + hb);
  ctx.lineTo(10, -86 + hb);
  ctx.lineTo(11, -70 + hb);
  ctx.closePath();
  ctx.fillStyle = '#5d1b1e'; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  curve(ctx, [[-18, -80 + hb], [-10, -85 + hb], [-5, -82 + hb]], '#e25a34', 2.2);
  // Mặt.
  ell(ctx, 1, -62 + hb, 13, 13.2, SKIN, INK2, 2.2);
  // Tóc mai và bangs lửa.
  ctx.beginPath();
  ctx.moveTo(-12, -65 + hb);
  ctx.quadraticCurveTo(-10, -79 + hb, 3, -79 + hb);
  ctx.quadraticCurveTo(14, -78 + hb, 15, -66 + hb);
  ctx.lineTo(9, -72 + hb);
  ctx.lineTo(6, -66 + hb);
  ctx.lineTo(2, -74 + hb);
  ctx.lineTo(-3, -67 + hb);
  ctx.lineTo(-7, -73 + hb);
  ctx.closePath();
  ctx.fillStyle = '#6f2221'; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  curve(ctx, [[-6, -75 + hb], [2, -77 + hb], [9, -74 + hb]], '#ef6c3f', 2.2);
  // Vòng kim cô nhỏ trên trán.
  rr(ctx, -5.5, -73 + hb, 12, 3.2, 1.6, GOLD, INK2, 1.3);
  circ(ctx, 0.5, -71.4 + hb, 2.2, '#ff9b4a', INK2, 1.3);
  circ(ctx, 0.5, -71.4 + hb, 1, '#fff1c4');
  // Ngũ quan sắc sảo.
  eye(ctx, -3.2, -62 + hb, 2.5, 3.3, '#3a1414');
  circ(ctx, -3.2, -62 + hb, 1.2, '#ffb046');
  circleGlint(ctx, -2.5, -63.4 + hb);
  eye(ctx, 6.8, -62 + hb, 2.5, 3.3, '#3a1414');
  circ(ctx, 6.8, -62 + hb, 1.2, '#ffb046');
  circleGlint(ctx, 7.5, -63.4 + hb);
  ctx.strokeStyle = '#3c1a1b'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7.2, -68 + hb); ctx.lineTo(-1, -66.4 + hb); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.4, -66.4 + hb); ctx.lineTo(10.4, -68.2 + hb); ctx.stroke();
  ctx.strokeStyle = '#8b3a37'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0.5, -53.6 + hb); ctx.quadraticCurveTo(3, -51.6 + hb, 5.8, -54 + hb); ctx.stroke();
  // Khói lửa nhỏ.
  if (attack > 0.2) {
    for (let i = 0; i < 2; i++) circ(ctx, 14 + i * 5, -66 - i * 7 - time % 1 * 6, 1.5, rgba('#ffbf6a', 0.7));
  }
}

function circleGlint(ctx, x, y) {
  circ(ctx, x, y, 0.7, 'rgba(255,255,255,0.92)');
}

function drawVanSinh(ctx, o) {
  const { bob, stride, swingSmooth, atkLocal, attack, time } = o;
  const SKIN = '#e9c09b', SKIN_SH = '#c89873', INK2 = '#1d2822';
  const GREEN = '#4d8760', GREEN_D = '#2b5540', GREEN_L = '#8fc486', CREAM = '#f1e8cd', GOLD = '#e6c67a', WOOD = '#8a5a37', HAT = '#d9bd80';

  // Dây leo và hồ lô sau lưng.
  const sway = Math.sin(time * 2.2) * 3;
  curve(ctx, [[-12, -44 + bob], [-26, -50 + sway], [-34, -32 + sway * 0.6], [-28, -14 + sway]], '#3d7752', 4.5);
  curve(ctx, [[-12, -44 + bob], [-26, -50 + sway], [-34, -32 + sway * 0.6], [-28, -14 + sway]], '#9ad790', 1.4);
  // Hồ lô.
  ell(ctx, -15, -39 + bob, 8, 8.5, '#d69c54', INK2, 2);
  ell(ctx, -16, -49 + bob, 5.2, 5.5, '#e0ad63', INK2, 2);
  rr(ctx, -18, -45.5 + bob, 5, 3, 1.4, '#a4312a', INK2, 1.3);
  curve(ctx, [[-11, -45 + bob], [-5, -49 + bob], [-1, -47 + bob]], GOLD, 1.5);

  // Chân, quần và giày rơm.
  const lx = -6 - stride * 6, rx = 6 + stride * 6;
  limb(ctx, -5, -27 + bob, lx, -8 + bob, 6.2, '#31483d', INK2);
  limb(ctx, 5, -27 + bob, rx, -8 + bob, 6.2, '#31483d', INK2);
  limb(ctx, lx, -16 + bob, lx, -9 + bob, 6.4, '#7b593b', INK2, 1.8);
  limb(ctx, rx, -16 + bob, rx, -9 + bob, 6.4, '#7b593b', INK2, 1.8);
  ell(ctx, lx + 2, -4 + bob, 7.5, 3.8, '#5d432c', INK2, 1.9);
  ell(ctx, rx + 2, -4 + bob, 7.5, 3.8, '#5d432c', INK2, 1.9);

  // Vạt áo xanh rêu.
  ctx.beginPath();
  ctx.moveTo(-12, -38 + bob);
  ctx.quadraticCurveTo(-19, -25 + bob, -23 - stride * 1.8, -11 + bob);
  ctx.quadraticCurveTo(-9, -6 + bob, 3, -12 + bob);
  ctx.quadraticCurveTo(0, -24 + bob, 0, -37 + bob);
  ctx.closePath();
  const rg = ctx.createLinearGradient(0, -38 + bob, 0, -8 + bob);
  rg.addColorStop(0, GREEN); rg.addColorStop(1, GREEN_D);
  ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  // Vạt trong màu kem.
  ctx.beginPath();
  ctx.moveTo(1, -37 + bob);
  ctx.quadraticCurveTo(2, -23 + bob, 5, -12 + bob);
  ctx.quadraticCurveTo(13, -7 + bob, 21 + stride * 1.8, -10 + bob);
  ctx.quadraticCurveTo(18, -25 + bob, 12, -38 + bob);
  ctx.closePath();
  const cg = ctx.createLinearGradient(0, -38 + bob, 0, -8 + bob);
  cg.addColorStop(0, '#f6efd9'); cg.addColorStop(1, '#cdbf99');
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.stroke();
  // Lá thêu.
  curve(ctx, [[0, -36 + bob], [1.5, -24 + bob], [4, -13 + bob]], GOLD, 2);
  for (let i = 0; i < 2; i++) {
    ell(ctx, -8 - i * 3 - stride, -25 + bob + i * 8, 4.2, 2.2, GREEN_L, INK2, 1.2, -0.6);
  }
  curve(ctx, [[9, -30 + bob], [13, -22 + bob], [14 + stride, -14 + bob]], 'rgba(61,119,82,0.7)', 1.6);

  // Thân áo xanh, cổ kem.
  ctx.beginPath();
  ctx.moveTo(-12, -51 + bob);
  ctx.quadraticCurveTo(-14, -43 + bob, -10, -35 + bob);
  ctx.lineTo(10, -35 + bob);
  ctx.quadraticCurveTo(14, -43 + bob, 12, -51 + bob);
  ctx.quadraticCurveTo(0, -56 + bob, -12, -51 + bob);
  ctx.closePath();
  const tg = ctx.createLinearGradient(-10, -52 + bob, 12, -35 + bob);
  tg.addColorStop(0, GREEN_L); tg.addColorStop(0.45, GREEN); tg.addColorStop(1, GREEN_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -53 + bob); ctx.lineTo(2, -40 + bob); ctx.lineTo(8, -51 + bob); ctx.closePath();
  ctx.fillStyle = CREAM; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 1.6; ctx.stroke();
  line(ctx, -7, -52 + bob, 2, -40 + bob, '#6b9a6e', 1.5);
  // Đai lưng dây mây.
  rr(ctx, -11, -38 + bob, 22, 5.5, 2.2, '#6f4d31', INK2, 1.8);
  rr(ctx, -2, -39 + bob, 6, 7.5, 2, GOLD, INK2, 1.5);
  // Chuỗi hạt gỗ.
  for (let i = 0; i < 5; i++) {
    const a = -0.25 + i * 0.36;
    circ(ctx, Math.sin(a) * 12, -48 + bob + Math.cos(a) * 7, 2.5, '#8a4e32', INK2, 1.3);
  }

  // Tay sau đặt trước bụng.
  armWithSleeve(ctx, -9, -47 + bob, -15, -34 + bob - stride * 1.5, GREEN_D, GOLD, SKIN, 5.5, 8.5);

  // Tay trước cầm trượng mộc.
  const sx = 8, sy = -47 + bob;
  const ang = angLerp(0.58, atkLocal, swingSmooth);
  const dist = 17;
  const hx = sx + Math.cos(ang) * dist, hy = sy + Math.sin(ang) * dist;
  armWithSleeve(ctx, sx, sy, hx, hy, GREEN, GOLD, SKIN, 6, 9.5);
  // Trượng gỗ.
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  drawGlow(ctx, '#8fe28a', 26, 0, 54, 0.28 + swingSmooth * 0.3);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK2; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.quadraticCurveTo(0, 3, 31, -1); ctx.stroke();
  ctx.strokeStyle = WOOD; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.quadraticCurveTo(0, 3, 31, -1); ctx.stroke();
  ctx.strokeStyle = '#c58e58'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-12, -1); ctx.quadraticCurveTo(0, 1.6, 26, -2); ctx.stroke();
  // Dây quấn.
  for (let i = 0; i < 3; i++) line(ctx, -4 + i * 4, -2.8, -1 + i * 4, 3.2, '#3d7752', 1.8);
  // Mầm lá trên đầu trượng.
  curve(ctx, [[31, -1], [34, -8], [32, -13]], '#5ea76a', 2.4);
  ell(ctx, 26, -10, 6.2, 3.2, '#9ce08f', INK2, 1.5, -0.75);
  ell(ctx, 37, -11, 5.6, 2.9, '#79c97c', INK2, 1.5, 0.55);
  line(ctx, 25, -9, 30, -12, '#d8ffc7', 1);
  ctx.restore();
  if (attack > 0.1) {
    for (let i = 0; i < 3; i++) {
      const a2 = ang + (i - 1) * 0.6 + time;
      ell(ctx, hx + Math.cos(a2) * (22 + i * 4), hy + Math.sin(a2) * (22 + i * 4), 3.2, 1.6, rgba('#a6e59b', 0.85), INK2, 1, a2);
    }
  }

  // Đầu.
  const hb = bob + Math.sin(time * 1.7) * 0.5;
  rr(ctx, -3.5, -55 + hb, 7, 8, 3, SKIN_SH, INK2, 1.8);
  ell(ctx, 0, -64 + hb, 15.5, 15, '#1f3a31', INK2, 2.2);
  // Búi tóc sau.
  circ(ctx, -13, -72 + hb, 6.5, '#1f3a31', INK2, 2);
  line(ctx, -18, -69 + hb, -9, -74 + hb, GOLD, 2.2);
  // Mặt.
  ell(ctx, 1, -62 + hb, 13.4, 13, SKIN, INK2, 2.2);
  // Tóc mai hai bên.
  curve(ctx, [[-12, -64 + hb], [-14, -55 + hb], [-10, -49 + hb]], '#1f3a31', 4.2);
  curve(ctx, [[12, -64 + hb], [14, -56 + hb], [11, -51 + hb]], '#1f3a31', 3.4);
  // Ngũ quan hiền hòa.
  ctx.strokeStyle = '#1d2f2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -62 + hb); ctx.quadraticCurveTo(-3.2, -64.6 + hb, -0.4, -62 + hb); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.4, -62 + hb); ctx.quadraticCurveTo(7.4, -64.6 + hb, 10, -62 + hb); ctx.stroke();
  circ(ctx, -3, -61.4 + hb, 1.2, '#264a3c');
  circ(ctx, 7, -61.4 + hb, 1.2, '#264a3c');
  ctx.strokeStyle = '#2e4338'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-7.2, -67 + hb); ctx.quadraticCurveTo(-4, -69 + hb, -0.8, -67.4 + hb); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.6, -67.4 + hb); ctx.quadraticCurveTo(8, -69 + hb, 10.8, -67 + hb); ctx.stroke();
  ctx.strokeStyle = '#8b5d4d'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(1.2, -53.6 + hb); ctx.quadraticCurveTo(3, -52.2 + hb, 5, -53.8 + hb); ctx.stroke();
  ell(ctx, -5.2, -56 + hb, 2.8, 1.5, 'rgba(222,130,110,0.3)');
  ell(ctx, 8, -56 + hb, 2.8, 1.5, 'rgba(222,130,110,0.3)');
  // Nón lá rộng vành.
  const hatY = -73 + hb;
  ctx.beginPath();
  ctx.moveTo(-29, hatY);
  ctx.quadraticCurveTo(0, hatY + 5, 29, hatY);
  ctx.lineTo(4, hatY - 22);
  ctx.quadraticCurveTo(0, hatY - 25, -4, hatY - 22);
  ctx.closePath();
  const hg = ctx.createLinearGradient(-25, hatY - 22, 25, hatY + 2);
  hg.addColorStop(0, '#f0d9a2'); hg.addColorStop(0.55, HAT); hg.addColorStop(1, '#a8844f');
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK2; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
  // Vành nón và nan tre.
  ctx.strokeStyle = 'rgba(110,80,40,0.55)'; ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 1.5, hatY - 23); ctx.quadraticCurveTo(i * 7, hatY - 9, i * 12, hatY + 1.5); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-29, hatY); ctx.quadraticCurveTo(0, hatY + 5, 29, hatY);
  ctx.strokeStyle = '#2b5540'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-27, hatY - 1.4); ctx.quadraticCurveTo(0, hatY + 3.4, 27, hatY - 1.4);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.stroke();
  // Quai nón.
  ctx.strokeStyle = '#6b4d31'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-19, hatY + 1.5); ctx.quadraticCurveTo(-8, -48 + hb, 1, -50 + hb); ctx.stroke();
}

// Vẽ nhân vật tại gốc tọa độ (0,0) là chân, mặc định hướng sang phải.
export function drawCharacter(ctx, id, opt = {}) {
  const {
    time = 0, walk = 0, move = 0, attack = 0, attackAngle = 0, facing = 1,
  } = opt;
  const bob = -Math.abs(Math.sin(walk)) * 2.2 * move;
  const stride = Math.sin(walk) * move;
  const swingSmooth = attack > 0 ? Math.pow(Math.sin(clamp(1 - attack, 0, 1) * Math.PI), 0.65) : 0;
  const atkLocal = facing < 0 ? Math.PI - attackAngle : attackAngle;
  ctx.save();
  ctx.scale(facing, 1);
  const o = { bob, stride, swingSmooth, atkLocal, attack, time };
  if (id === 'linhNguyet') drawLinhNguyet(ctx, o);
  else if (id === 'xichVu') drawXichVu(ctx, o);
  else drawVanSinh(ctx, o);
  ctx.restore();
}

export { angLerp, limb, armWithSleeve, eye, sword, INK };
