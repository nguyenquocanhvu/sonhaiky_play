import { TAU, clamp, rgba, ell, circ, rr, poly, line, curve, drawGlow, boltPoints, rngFrom } from './util.js';

const INK = '#0e131c';

// Ưng Quán: bá chủ Thước Sơn, cánh lớn, sừng vàng, lao xuống như tên.
export function drawUngQuan(ctx, t, st = {}) {
  const wind = st.windup || 0, dive = st.dive || 0, enr = st.enraged || 0;
  const flap = wind > 0 ? 30 + Math.sin(t * 20) * 8 : Math.sin(t * 4.2) * 14;
  drawGlow(ctx, enr > 0 ? '#ffb35c' : '#f0d58c', 0, -112, 290, 0.3 + wind * 0.15, '#fff2c4');
  // Đuôi lông xòe phía sau.
  for (let i = 0; i < 5; i++) {
    const a = 2.25 + i * 0.17;
    const len = 72 + (i % 2) * 8;
    const ex = Math.cos(a) * len + Math.sin(t * 2 + i) * 5, ey = -56 + Math.sin(a) * len * 0.8;
    ctx.save(); ctx.translate(-10, -54);
    const tex = Math.cos(a) * len, tey = Math.sin(a) * len * 0.8;
    const tg = ctx.createLinearGradient(0, 0, tex, tey);
    tg.addColorStop(0, '#2c3a55'); tg.addColorStop(0.6, '#5e5a48'); tg.addColorStop(1, '#d6b46c');
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.quadraticCurveTo(tex * 0.5, tey - 12, tex, tey); ctx.quadraticCurveTo(tex * 0.55, tey + 12, 0, 7); ctx.closePath();
    ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }
  // Hai cánh lớn.
  const drawWing = (side) => {
    const sweep = dive > 0 ? 26 : 0;
    const tipX = side * (136 - sweep), tipY = -208 - flap + wind * 1.2 - dive * 6;
    ctx.save();
    const wg = ctx.createLinearGradient(side * 20, -110, side * 136, tipY);
    wg.addColorStop(0, '#1e2c45'); wg.addColorStop(0.45, '#3d4f6b'); wg.addColorStop(0.8, '#8a7a55'); wg.addColorStop(1, '#d8b66a');
    ctx.beginPath();
    ctx.moveTo(side * 22, -122);
    ctx.quadraticCurveTo(side * 68, tipY - 10, tipX, tipY);
    ctx.quadraticCurveTo(side * 120, tipY + 26, side * 144, tipY + 52);
    ctx.quadraticCurveTo(side * 112, tipY + 50, side * 124, tipY + 86);
    ctx.quadraticCurveTo(side * 92, tipY + 74, side * 98, tipY + 108);
    ctx.quadraticCurveTo(side * 68, tipY + 88, side * 66, tipY + 118);
    ctx.quadraticCurveTo(side * 38, tipY + 86, side * 28, -92);
    ctx.closePath();
    ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineJoin = 'round'; ctx.stroke();
    // Lớp lông cánh trong.
    const fg = ctx.createLinearGradient(side * 26, -126, side * 104, tipY + 50);
    fg.addColorStop(0, 'rgba(225,205,150,0.85)'); fg.addColorStop(1, 'rgba(64,79,104,0.75)');
    ctx.beginPath();
    ctx.moveTo(side * 26, -118);
    ctx.quadraticCurveTo(side * 62, tipY + 20, side * 108, tipY + 46);
    ctx.quadraticCurveTo(side * 84, tipY + 56, side * 90, tipY + 82);
    ctx.quadraticCurveTo(side * 58, tipY + 66, side * 52, tipY + 96);
    ctx.quadraticCurveTo(side * 36, tipY + 58, side * 30, -100);
    ctx.closePath();
    ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = 'rgba(12,17,25,0.55)'; ctx.lineWidth = 2.2; ctx.stroke();
    // Gân lông vàng.
    ctx.strokeStyle = rgba('#f4d995', 0.65); ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * (34 + i * 4), -112 - i * 2);
      ctx.quadraticCurveTo(side * (72 + i * 8), tipY + 30 + i * 16, side * (130 - i * 12), tipY + 30 + i * 26);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawWing(-1); drawWing(1);

  // Móng vuốt.
  const talonY = dive > 0 ? -14 : 0;
  [-1, 1].forEach((side) => {
    const bx = side * 18, by = -54;
    ctx.lineCap = 'round';
    line(ctx, bx, by, bx + side * 2, -22 + talonY, INK, 11);
    line(ctx, bx, by, bx + side * 2, -22 + talonY, '#c99645', 6.5);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + side * 2, -22 + talonY);
      ctx.quadraticCurveTo(bx + side * 2 + i * 9, -12 + talonY, bx + side * 2 + i * 12 + side * 3, -2 + talonY);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = i === 0 ? '#f0cf86' : '#c99645'; ctx.lineWidth = 3.8; ctx.stroke();
    }
  });

  // Thân chim.
  const bg = ctx.createLinearGradient(-40, -150, 42, -44);
  bg.addColorStop(0, '#4a5e7d'); bg.addColorStop(0.45, '#2c3c57'); bg.addColorStop(1, '#141f34');
  ell(ctx, 0, -96, 43, 55, bg, INK, 4);
  // Lông ngực vàng nhạt xếp lớp.
  for (let i = 0; i < 4; i++) {
    const yy = -112 + i * 13;
    ctx.beginPath();
    ctx.arc(0, yy, 28 - i * 3.5, 0.25, Math.PI - 0.25);
    ctx.strokeStyle = rgba(enr > 0 ? '#ffd083' : '#e9d39a', 0.72); ctx.lineWidth = 3.4; ctx.stroke();
  }
  ell(ctx, 0, -92, 21, 30, 'rgba(232,210,155,0.22)');
  // Vai và cổ.
  ell(ctx, 0, -134, 30, 21, '#34465f', INK, 3.5);
  // Bờm trắng quanh cổ.
  const ruff = [[-26, -144, 13, 10], [25, -143, 13, 10], [-12, -152, 13, 11], [12, -153, 13, 11], [0, -147, 15, 12]];
  for (const [x, y, rx, ry] of ruff) ell(ctx, x, y, rx, ry, '#efe6cf', INK, 2.8);
  for (const [x, y, rx, ry] of ruff) ell(ctx, x + 1, y - 1, rx * 0.62, ry * 0.58, '#fff8e8');

  // Đầu.
  ctx.save();
  ctx.translate(12, -160);
  // Sừng vương giả.
  ctx.lineCap = 'round';
  const horn = (pts) => {
    curve(ctx, pts, INK, 15); curve(ctx, pts, '#d9b569', 9.5); curve(ctx, pts.map(([x, y]) => [x - 1.5, y - 2]), '#fff0bd', 2.5);
  };
  horn([[-8, -8], [-36, -26], [-54, -16]]);
  horn([[8, -10], [26, -36], [50, -30]]);
  // Lông đầu vàng nhạt.
  const hg = ctx.createLinearGradient(-22, -24, 24, 20);
  hg.addColorStop(0, '#fbf1d8'); hg.addColorStop(0.55, '#e2cb97'); hg.addColorStop(1, '#a98955');
  ell(ctx, 0, 0, 27, 25, hg, INK, 3.6);
  // Lông mày sắc.
  poly(ctx, [[-22, -8], [-3, -3], [-6, 3], [-21, -1]], '#28344a', INK, 2.4);
  poly(ctx, [[22, -8], [3, -3], [6, 3], [21, -1]], '#28344a', INK, 2.4);
  // Mắt.
  const eyeC = enr > 0 ? '#ffb347' : '#9fe9ff';
  drawGlow(ctx, eyeC, -11, 2, 26, 0.85); drawGlow(ctx, eyeC, 11, 2, 26, 0.85);
  ell(ctx, -11, 2, 5.6, 3.8, '#f7fdff', null, 0, 0.22);
  ell(ctx, 11, 2, 5.6, 3.8, '#f7fdff', null, 0, -0.22);
  circ(ctx, -10, 2.2, 2.5, '#0d2234'); circ(ctx, 10, 2.2, 2.5, '#0d2234');
  circ(ctx, -10.8, 1, 0.9, '#ffffff'); circ(ctx, 9.2, 1, 0.9, '#ffffff');
  // Mỏ khoằm vàng.
  ctx.beginPath();
  ctx.moveTo(16, -5); ctx.quadraticCurveTo(42, -6, 54, 8); ctx.quadraticCurveTo(50, 22, 40, 27);
  ctx.quadraticCurveTo(42, 15, 28, 14); ctx.quadraticCurveTo(20, 16, 13, 8); ctx.closePath();
  const bk = ctx.createLinearGradient(16, -6, 52, 26);
  bk.addColorStop(0, '#fff0bd'); bk.addColorStop(0.5, '#e0b45f'); bk.addColorStop(1, '#9d6e2c');
  ctx.fillStyle = bk; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  line(ctx, 25, 1, 43, 7, 'rgba(110,72,24,0.65)', 2.2);
  // Lỗ mũi.
  circ(ctx, 37, 1, 1.6, '#4d3318');
  // Vạch lông mặt.
  curve(ctx, [[-3, -20], [0, -12], [3, -19]], '#a98955', 2.2);
  ctx.restore();

  if (wind > 0) {
    // Vòng sáng tụ lực quanh móng.
    ctx.strokeStyle = rgba('#ffe6a6', 0.5 * wind); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -6, 70 + wind * 20, 20 + wind * 6, 0, 0, TAU); ctx.stroke();
  }
}

// Tương Liễu: rắn chín đầu, mỗi đầu một sắc xanh độc, mắt đỏ.
export function drawTuongLieu(ctx, t, st = {}) {
  const glow = st.headGlow || 0, enr = st.enraged || 0;
  drawGlow(ctx, enr > 0 ? '#b7ff7e' : '#6fd47e', 0, -120, 360, 0.27 + glow * 0.14, '#e9ffd8');
  // Thân cuộn dưới đất.
  const coil = (x, y, rx, ry, c1, c2) => {
    const g = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ell(ctx, x, y, rx, ry, g, INK, 4);
  };
  coil(-8, -26, 70, 31, '#3a7e55', '#14382b');
  // Vảy trên thân cuộn.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(-8, -26, 66, 28, 0, 0, TAU); ctx.clip();
  ctx.strokeStyle = rgba('#132f24', 0.55); ctx.lineWidth = 2.2;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.arc(-66 + i * 18 + (row % 2) * 9, -44 + row * 13, 9, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  ctx.fillStyle = rgba('#c9a35a', 0.35);
  ctx.beginPath(); ctx.ellipse(-6, -6, 58, 10, 0, 0, TAU); ctx.fill();
  ctx.restore();
  coil(14, -48, 52, 27, '#489263', '#1d4b37');
  ctx.save();
  ctx.beginPath(); ctx.ellipse(14, -48, 48, 24, 0, 0, TAU); ctx.clip();
  ctx.strokeStyle = rgba('#14362a', 0.5); ctx.lineWidth = 2;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(-24 + i * 17 + row * 8, -60 + row * 14, 8.5, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  ctx.restore();
  // Vòng cổ vàng dưới các đầu.
  ell(ctx, 6, -64, 40, 17, '#2a5f45', INK, 3.5);
  ctx.strokeStyle = rgba('#e5c27b', 0.85); ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(6, -64, 34, 13, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.fillStyle = rgba('#e5c27b', 0.85);
  for (let i = 0; i < 5; i++) { const a = 0.45 + i * 0.55; ell(ctx, 6 + Math.cos(a) * 36, -64 + Math.sin(a) * 14, 4.2, 2.4, rgba('#f0d28c', 0.9)); }

  // Chín cổ và chín đầu xòe hình quạt.
  const order = [0, 8, 1, 7, 2, 6, 3, 5, 4];
  for (const i of order) {
    const k = i - 4;
    const ang = -Math.PI / 2 + k * 0.33;
    const len = 118 + (i % 3) * 12 - Math.abs(k) * 4;
    const sway = Math.sin(t * 1.55 + i * 0.85) * 11;
    const sway2 = Math.cos(t * 1.2 + i * 0.6) * 7;
    const bx = 6 + k * 4, by = -58;
    const endX = bx + Math.cos(ang) * len + sway;
    const endY = by + Math.sin(ang) * len - 6 + sway2;
    const ctrlX = bx + Math.cos(ang) * len * 0.52 + sway * 0.35 - k * 4;
    const ctrlY = by + Math.sin(ang) * len * 0.6 - 8;
    const pts = [[bx, by], [ctrlX, ctrlY], [endX, endY]];
    curve(ctx, pts, INK, 22);
    const nc = i % 3 === 0 ? '#3f8f60' : i % 3 === 1 ? '#4b9b67' : '#357c57';
    curve(ctx, pts, nc, 16);
    curve(ctx, [[bx - 4, by - 3], [ctrlX - 5, ctrlY - 3], [endX - 3, endY - 2]], rgba('#b8e59c', 0.55), 3.5);
    // Vạch bụng vàng.
    ctx.strokeStyle = rgba('#e5c27b', 0.65); ctx.lineWidth = 2.2;
    for (let s = 1; s <= 3; s++) {
      const f = s / 4.5;
      const px = lerp3(bx, ctrlX, endX, f), py = lerp3(by, ctrlY, endY, f);
      line(ctx, px - 3, py - 4, px + 3, py + 4, rgba('#e5c27b', 0.6), 2.2);
    }
    // Đầu rắn.
    const tang = Math.atan2(endY - ctrlY, endX - ctrlX);
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(tang);
    // Sừng nhỏ.
    curve(ctx, [[-4, -9], [-13, -21], [-8, -25]], INK, 6.2);
    curve(ctx, [[-4, -9], [-13, -21], [-8, -25]], '#e5c27b', 3.2);
    curve(ctx, [[5, -10], [2, -23], [9, -25]], INK, 6.2);
    curve(ctx, [[5, -10], [2, -23], [9, -25]], '#e5c27b', 3.2);
    // Hàm dưới.
    ell(ctx, 8, 7, 16, 7, '#2a5d43', INK, 2.8, 0.05);
    // Đầu.
    const hg = ctx.createLinearGradient(-12, -12, 26, 12);
    hg.addColorStop(0, '#74c184'); hg.addColorStop(0.55, nc); hg.addColorStop(1, '#1f4b37');
    ctx.beginPath();
    ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-10, -13, 6, -12); ctx.quadraticCurveTo(22, -10, 30, -2);
    ctx.quadraticCurveTo(34, 4, 28, 8); ctx.quadraticCurveTo(10, 13, -10, 8); ctx.closePath();
    ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    // Vảy trán.
    ctx.strokeStyle = rgba('#16402f', 0.55); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(-4, -2, 5, 3.6, 5.4); ctx.stroke();
    // Miệng và nanh.
    curve(ctx, [[4, 6], [17, 9], [28, 5]], INK, 2.6);
    poly(ctx, [[18, 6], [20, 13], [22, 7]], '#fff4d8', INK, 1.5);
    poly(ctx, [[11, 5], [13, 11], [15, 6]], '#fff4d8', INK, 1.5);
    // Lưỡi chẻ khi tụ độc.
    if (glow > 0.05) {
      curve(ctx, [[27, 6], [38 + glow * 12, 10 + Math.sin(t * 18 + i) * 3], [44 + glow * 12, 5]], INK, 3.2);
      curve(ctx, [[27, 6], [39 + glow * 12, 8 + Math.cos(t * 17 + i) * 3], [45 + glow * 12, 12]], '#ff5f5a', 2.2);
      drawGlow(ctx, enr > 0 ? '#c6ff87' : '#8fe6a0', 34, 5, 34 * glow + 12, 0.75);
    }
    // Mắt đỏ hung tợn.
    const eyeC = enr > 0 ? '#ffb347' : '#ff4d40';
    drawGlow(ctx, eyeC, 8, -4, 22 + enr * 6, 0.8);
    poly(ctx, [[2, -6], [11, -8.5], [15, -3.5], [7, -1.5]], '#fff3cf', INK, 2);
    ell(ctx, 9, -4.6, 2.4, 2.8, '#23140f');
    circ(ctx, 9.8, -5.6, 0.8, '#ffffff');
    poly(ctx, [[0, -9], [13, -10.5], [15, -8], [3, -6.5]], '#173b2d', INK, 1.5);
    ctx.restore();
  }
  // Hơi độc bốc lên.
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.25 + i * 0.17) % 1;
    const px = Math.sin(i * 2.2 + t * 0.5) * 95, py = -60 - k * 170;
    circ(ctx, px, py, 3 + (i % 3) * 2, rgba(enr > 0 ? '#c6ff87' : '#8fe6a0', (1 - k) * 0.38));
  }
}

function lerp3(a, b, c, t) {
  const u = 1 - t;
  return u * u * a + 2 * u * t * b + t * t * c;
}

// Thiên Kiếp: mây giông khổng lồ với gương mặt sấm sét, vòng phù văn và điện quang.
export function drawThienKiep(ctx, t, st = {}) {
  const enr = st.enraged || 0;
  const rnd = rngFrom(Math.floor(t * 13) * 7919 + 31);
  const pulse = 0.85 + 0.15 * Math.sin(t * 3.1);
  drawGlow(ctx, enr > 0 ? '#8fdcff' : '#5ebcff', 0, -160, 440 * pulse, 0.36 + enr * 0.05, '#e8f8ff');

  // Phù trận dưới chân mây.
  ctx.save();
  ctx.translate(0, -12);
  ctx.scale(1, 0.36);
  ctx.rotate(t * 0.16);
  ctx.strokeStyle = rgba('#8fdcff', 0.65); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 122, 0, TAU); ctx.stroke();
  ctx.setLineDash([26, 18]); ctx.lineDashOffset = -t * 40;
  ctx.strokeStyle = rgba('#c6f2ff', 0.5); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 98, 0, TAU); ctx.stroke();
  ctx.setLineDash([10, 14]); ctx.lineDashOffset = t * 36;
  ctx.beginPath(); ctx.arc(0, 0, 142, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = rgba('#8fdcff', 0.32); ctx.lineWidth = 3;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 100, Math.sin(a) * 100); ctx.lineTo(Math.cos(a + 0.34) * 140, Math.sin(a + 0.34) * 140); ctx.stroke();
  }
  ctx.restore();

  // Tia sét rơi xuống đất.
  for (let i = 0; i < 3; i++) {
    const bx = -74 + i * 74;
    const pts = boltPoints(bx, -104, bx + (i - 1) * 26, -4, 16, rnd);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba('#65c8ff', 0.45); ctx.lineWidth = 9; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = rgba('#d9f6ff', 0.95); ctx.lineWidth = 2.8; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.restore();
  }

  // Mưa xối.
  ctx.strokeStyle = rgba('#a8e1ff', 0.28); ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const rx = -140 + i * 25 + Math.sin(t * 0.8 + i) * 4, ry = -88 + ((t * 220 + i * 37) % 80);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke();
  }

  // Sừng điện phía trên.
  [[-58, -252, -86], [58, -252, 86]].forEach(([x0, y0, x1]) => {
    const pts = boltPoints(x0, y0, x1, -292, 9, rnd);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba('#62c4ff', 0.45); ctx.lineWidth = 10; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = rgba('#e3f8ff', 0.92); ctx.lineWidth = 3; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.restore();
  });

  // Các cụm mây xếp lớp.
  const puff = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.1, x, y, r * 1.08);
    g.addColorStop(0, c[0]); g.addColorStop(0.55, c[1]); g.addColorStop(1, c[2]);
    ell(ctx, x, y, r * 1.12, r, g, rgba('#050b17', 0.9), 4);
    ctx.strokeStyle = rgba('#9edbff', 0.3); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r * 0.82, Math.PI * 1.08, Math.PI * 1.64); ctx.stroke();
  };
  const backC = ['#334f7c', '#182b4c', '#0a1428'];
  const frontC = enr > 0 ? ['#4f6f9a', '#213a64', '#0c1933'] : ['#3f5c88', '#1c3155', '#0a162c'];
  [[-152, -118, 50], [-112, -160, 62], [-58, -198, 72], [0, -224, 82], [62, -195, 72], [118, -158, 62], [152, -116, 50]].forEach(([x, y, r], i) => puff(x, y + Math.sin(t * 1.4 + i) * 3, r, backC));
  [[-98, -104, 48], [-30, -128, 56], [44, -125, 58], [104, -102, 48]].forEach(([x, y, r], i) => puff(x, y + Math.cos(t * 1.2 + i) * 2, r, backC));

  // Gương mặt hung thần.
  ctx.save();
  ctx.translate(0, -158 + Math.sin(t * 1.2) * 3);
  // Hốc mắt tối.
  drawGlow(ctx, '#6fd0ff', -42, -8, 100, 0.55 + enr * 0.2);
  drawGlow(ctx, '#6fd0ff', 42, -8, 100, 0.55 + enr * 0.2);
  poly(ctx, [[-72, -22], [-22, -9], [-28, 5], [-64, -3]], '#081224', rgba('#a8e6ff', 0.9), 3);
  poly(ctx, [[72, -22], [22, -9], [28, 5], [64, -3]], '#081224', rgba('#a8e6ff', 0.9), 3);
  // Lòng mắt phát sáng.
  const eCol = enr > 0 ? '#ffe2a0' : '#c8f4ff';
  poly(ctx, [[-62, -16], [-30, -7], [-35, 0], [-58, -6]], eCol, null, 0);
  poly(ctx, [[62, -16], [30, -7], [35, 0], [58, -6]], eCol, null, 0);
  poly(ctx, [[-50, -11], [-38, -8], [-41, -3], [-47, -5]], '#0b2a45', null, 0);
  poly(ctx, [[50, -11], [38, -8], [41, -3], [47, -5]], '#0b2a45', null, 0);
  // Mày mây.
  poly(ctx, [[-80, -32], [-18, -17], [-22, -9], [-76, -22]], '#0b162c', rgba('#7fcfff', 0.5), 2.5);
  poly(ctx, [[80, -32], [18, -17], [22, -9], [76, -22]], '#0b162c', rgba('#7fcfff', 0.5), 2.5);
  // Miệng sấm ngoác.
  drawGlow(ctx, '#62c8ff', 0, 34, 150, 0.45 + enr * 0.2);
  const maw = [[-46, 22], [-30, 30], [-22, 24], [-10, 34], [0, 26], [12, 34], [22, 24], [32, 30], [46, 22], [36, 54], [22, 44], [12, 58], [0, 46], [-12, 58], [-22, 44], [-36, 54]];
  poly(ctx, maw, '#050b18', rgba('#b8edff', 0.95), 3.5);
  // Răng điện.
  [[-30, 31, -26, 44], [-10, 34, -7, 49], [12, 34, 8, 49], [30, 31, 25, 44]].forEach(([x1, y1, x2, y2]) => {
    poly(ctx, [[x1 - 4, y1], [x2, y2], [x1 + 4, y1]], '#e9fbff', rgba('#6acbff', 0.8), 1.5);
  });
  ctx.restore();

  // Cụm mây đè lên chân dung.
  [[-118, -128, 44], [-52, -96, 34], [44, -94, 34], [112, -124, 44]].forEach(([x, y, r], i) => puff(x, y + Math.sin(t * 1.6 + i) * 2, r, frontC));

  // Tia điện trong mây.
  for (let i = 0; i < 3; i++) {
    const pts = boltPoints(-136 + i * 24, -132 - i * 12 + Math.sin(t * 2 + i) * 6, 96 - i * 22, -196 + i * 22, 13, rnd);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba('#6bcbff', 0.44); ctx.lineWidth = 7; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = rgba('#e6faff', 0.92); ctx.lineWidth = 2.2; ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.restore();
  }
}

export function drawBoss(ctx, id, t, st = {}) {
  if (id === 'ungquan') drawUngQuan(ctx, t, st);
  else if (id === 'tuonglieu') drawTuongLieu(ctx, t, st);
  else drawThienKiep(ctx, t, st);
}

export { INK };
