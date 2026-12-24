import { TAU, clamp, rgba, ell, circ, poly, line, curve, drawGlow, easeOut } from './util.js';

const INK = '#0c141c';

function drawHuyenVu(ctx, t, a) {
  const sway = Math.sin(t * 1.7) * 11;
  const sway2 = Math.cos(t * 1.3) * 6;
  drawGlow(ctx, '#41c3f0', 0, -150, 430, 0.32 * a, '#d6f8ff');
  // Vòng nước bao quanh.
  ctx.save();
  ctx.strokeStyle = rgba('#8ee6ff', 0.4 * a);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -150, 142, 146, 0, 0, TAU); ctx.stroke();
  ctx.setLineDash([10, 16]);
  ctx.lineDashOffset = -t * 24;
  ctx.strokeStyle = rgba('#bff3ff', 0.35 * a);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -150, 154, 158, 0, 0, TAU); ctx.stroke();
  ctx.restore();

  // Mai rùa khổng lồ.
  const sg = ctx.createRadialGradient(-25, -185, 18, 0, -145, 132);
  sg.addColorStop(0, rgba('#3b8fb5', 0.95 * a));
  sg.addColorStop(0.55, rgba('#1a5072', 0.92 * a));
  sg.addColorStop(1, rgba('#0a2238', 0.95 * a));
  ctx.save();
  ctx.globalAlpha = a;
  ell(ctx, 0, -142, 110, 120, sg, rgba('#b8efff', 0.8), 3.5);
  // Vân mai rùa: các ô lục giác.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -142, 105, 115, 0, 0, TAU); ctx.clip();
  ctx.strokeStyle = rgba('#9fe7ff', 0.34);
  ctx.lineWidth = 2;
  const R = 27;
  for (let row = -6; row <= 6; row++) {
    for (let col = -5; col <= 5; col++) {
      const hx = col * R * 1.74 + (row & 1 ? R * 0.87 : 0);
      const hy = -142 + row * R * 1.52;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const an = (k / 6) * TAU + Math.PI / 6;
        const px = hx + Math.cos(an) * R, py = hy + Math.sin(an) * R;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if ((row + col) % 5 === 0) { ctx.fillStyle = rgba('#63c7e8', 0.16); ctx.fill(); }
      ctx.stroke();
    }
  }
  // Ánh trăng phản chiếu.
  const hlm = ctx.createLinearGradient(-60, -250, 30, -60);
  hlm.addColorStop(0, rgba('#d6f8ff', 0.28)); hlm.addColorStop(0.45, rgba('#d6f8ff', 0.02)); hlm.addColorStop(1, rgba('#d6f8ff', 0));
  ctx.fillStyle = hlm;
  ctx.fillRect(-115, -270, 230, 250);
  ctx.restore();
  // Viền mai vàng.
  ell(ctx, 0, -142, 110, 120, null, rgba('#f0cf86', 0.9), 3);
  ell(ctx, 0, -142, 88, 97, null, rgba('#f0cf86', 0.3), 2);
  ctx.restore();

  // Cổ rắn thần uốn lượn bên phải.
  const base = [72, -88];
  const mid = [118 + sway2, -170];
  const top = [64 + sway, -246];
  ctx.save();
  ctx.lineCap = 'round';
  const neck = [[base[0], base[1]], [104 + sway2 * 0.4, -130], mid, [96 + sway * 0.7, -208], top];
  curve(ctx, neck, rgba('#0a2238', a), 25);
  curve(ctx, neck, rgba('#1f6688', a), 19);
  curve(ctx, neck, rgba('#6fcfea', 0.75 * a), 5);
  // Vảy bụng.
  ctx.strokeStyle = rgba('#f0cf86', 0.5 * a);
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const k = i / 7;
    const px = 92 + k * 14 + Math.sin(t * 1.7 + k * 3) * 8, py = -115 - k * 112;
    ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 5, py - 4); ctx.stroke();
  }
  ctx.restore();

  // Đầu rắn thần.
  ctx.save();
  ctx.translate(top[0], top[1]);
  ctx.rotate(-0.18 + Math.sin(t * 1.7) * 0.06);
  const hg = ctx.createLinearGradient(-26, -22, 30, 22);
  hg.addColorStop(0, rgba('#3a91b8', a)); hg.addColorStop(1, rgba('#0d304b', a));
  // Sừng.
  ctx.strokeStyle = rgba('#f0cf86', a); ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -15); ctx.quadraticCurveTo(-28, -36, -20, -50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -15); ctx.quadraticCurveTo(28, -34, 24, -48); ctx.stroke();
  ctx.strokeStyle = rgba('#fff3cc', 0.6 * a); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-10, -20); ctx.quadraticCurveTo(-25, -35, -20, -47); ctx.stroke();
  // Đầu.
  ctx.beginPath();
  ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-20, -24, 2, -24); ctx.quadraticCurveTo(26, -22, 34, -2);
  ctx.quadraticCurveTo(38, 12, 20, 16); ctx.quadraticCurveTo(-4, 22, -22, 8); ctx.closePath();
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = rgba('#cfeeff', 0.75 * a); ctx.lineWidth = 2.5; ctx.stroke();
  // Hàm.
  ctx.beginPath(); ctx.moveTo(-6, 10); ctx.quadraticCurveTo(12, 20, 30, 6); ctx.quadraticCurveTo(16, 28, -8, 20); ctx.closePath();
  ctx.fillStyle = rgba('#0a2238', a); ctx.fill();
  // Râu long.
  ctx.strokeStyle = rgba('#bff3ff', 0.8 * a); ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(28, 2); ctx.quadraticCurveTo(48, 0, 52 + Math.sin(t * 2) * 5, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(22, 8); ctx.quadraticCurveTo(38, 18, 32 + Math.cos(t * 1.7) * 5, 32); ctx.stroke();
  // Mắt.
  drawGlow(ctx, '#7fe7ff', 10, -7, 34, 0.8 * a);
  ell(ctx, 10, -7, 6, 4.2, rgba('#e9fbff', a), null, 0, -0.2);
  circ(ctx, 11, -7, 2.4, rgba('#0d304b', a));
  // Mũi.
  circ(ctx, 29, 1, 1.8, rgba('#0a2238', a)); circ(ctx, 22, 4, 1.5, rgba('#0a2238', a));
  ctx.restore();

  // Sóng nước dâng quanh chân.
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const yy = -30 - i * 12;
    ctx.strokeStyle = rgba('#8ee6ff', (0.5 - i * 0.12) * a);
    ctx.lineWidth = 3 - i * 0.6;
    ctx.beginPath();
    ctx.moveTo(-120, yy);
    ctx.quadraticCurveTo(-70, yy - 12 + Math.sin(t * 2 + i) * 5, -20, yy);
    ctx.quadraticCurveTo(30, yy + 10, 84, yy - 2 + Math.cos(t * 2.3 + i) * 5);
    ctx.quadraticCurveTo(116, yy - 8, 130, yy + 2);
    ctx.stroke();
  }
  ctx.restore();
  // Bong bóng nước.
  for (let i = 0; i < 7; i++) {
    const k = (t * 0.3 + i * 0.19) % 1;
    const px = -120 + i * 40 + Math.sin(t + i) * 10;
    circ(ctx, px, -40 - k * 210, 2.5 + (i % 3), null, rgba('#c5f4ff', (1 - k) * 0.55 * a), 1.5);
  }
}

export function drawAvatar(ctx, charId, t, strength = 1) {
  if (strength <= 0.01) return;
  const a = clamp(strength, 0, 1) * 0.88;
  ctx.save();
  if (charId === 'linhNguyet') drawHuyenVu(ctx, t, a);
  else if (charId === 'xichVu') drawPhuongHoang(ctx, t, a);
  else drawThanMoc(ctx, t, a);
  ctx.restore();
}

export function drawPhuongHoang(ctx, t, a) {
  drawGlow(ctx, '#ff6b3a', 0, -170, 450, 0.34 * a, '#ffe6b0');
  const flap = Math.sin(t * 2.5) * 16;
  const flap2 = Math.cos(t * 2.5) * 8;
  // Hào quang mặt trời sau lưng.
  ctx.save();
  const halo = ctx.createRadialGradient(0, -168, 20, 0, -168, 108);
  halo.addColorStop(0, rgba('#ffd27a', 0.42 * a));
  halo.addColorStop(0.75, rgba('#ff8a45', 0.25 * a));
  halo.addColorStop(1, rgba('#ff6b3a', 0));
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, -168, 108, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba('#ffe0a0', 0.55 * a); ctx.lineWidth = 2.5;
  ctx.setLineDash([16, 12]); ctx.lineDashOffset = t * 18;
  ctx.beginPath(); ctx.arc(0, -168, 102, 0, TAU); ctx.stroke();
  ctx.restore();

  const drawWing = (side) => {
    const tipY = -244 - flap;
    const bx = side * 18, by = -176;
    ctx.save();
    // Cánh chính.
    const wg = ctx.createLinearGradient(bx, tipY, side * 160, -150);
    wg.addColorStop(0, rgba('#ffd77a', 0.95 * a));
    wg.addColorStop(0.45, rgba('#ff8445', 0.93 * a));
    wg.addColorStop(1, rgba('#a52c25', 0.92 * a));
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(side * 62, tipY - 10, side * 148, tipY);
    // Các ngón lông cánh.
    ctx.quadraticCurveTo(side * 136, tipY + 28, side * 162, tipY + 48);
    ctx.quadraticCurveTo(side * 132, tipY + 52, side * 142, tipY + 82);
    ctx.quadraticCurveTo(side * 108, tipY + 74, side * 112, tipY + 104);
    ctx.quadraticCurveTo(side * 78, tipY + 86, side * 74, tipY + 118);
    ctx.quadraticCurveTo(side * 46, -196, bx, -158);
    ctx.closePath();
    ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = rgba('#57160f', 0.85 * a); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    // Lông cánh lớp giữa.
    const fg = ctx.createLinearGradient(bx, by - 40, side * 118, tipY + 40);
    fg.addColorStop(0, rgba('#fff0b0', 0.85 * a)); fg.addColorStop(1, rgba('#ff9c4f', 0.6 * a));
    ctx.beginPath();
    ctx.moveTo(bx + side * 2, by - 12);
    ctx.quadraticCurveTo(side * 62, tipY + 16, side * 116, tipY + 42);
    ctx.quadraticCurveTo(side * 92, tipY + 56, side * 106, tipY + 80 + flap2 * 0.4);
    ctx.quadraticCurveTo(side * 62, tipY + 70, side * 56, tipY + 96);
    ctx.quadraticCurveTo(side * 28, -180, bx + side * 4, -162);
    ctx.closePath();
    ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = rgba('#7a2516', 0.5 * a); ctx.lineWidth = 2; ctx.stroke();
    // Gân lông.
    ctx.strokeStyle = rgba('#ffe8ae', 0.55 * a); ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + side * 14, by - 8 - i * 3);
      ctx.quadraticCurveTo(side * (72 + i * 8), tipY + 28 + i * 16, side * (142 - i * 10), tipY + 24 + i * 26);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawWing(-1); drawWing(1);

  // Đuôi lửa dài phía sau.
  const tailSway = Math.sin(t * 2.1) * 10;
  for (let i = -2; i <= 2; i++) {
    const ang = i * 0.26;
    const tx = i * 34 + tailSway * (0.4 + Math.abs(i) * 0.15);
    const ty = -4 + Math.abs(i) * 14;
    ctx.save();
    const tg = ctx.createLinearGradient(0, -130, tx, ty);
    tg.addColorStop(0, rgba('#ffd36e', 0.9 * a)); tg.addColorStop(0.5, rgba('#ff7d3e', 0.85 * a)); tg.addColorStop(1, rgba('#b02b25', 0.75 * a));
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(i * 10, -132);
    ctx.quadraticCurveTo(i * 30 + Math.sin(ang) * 34 + tailSway, -78, tx, ty);
    ctx.quadraticCurveTo(i * 22 - 14 + tailSway, -56, i * 4 - 6, -128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#6d1c12', 0.55 * a); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  // Thân chim.
  const bg = ctx.createLinearGradient(0, -212, 0, -110);
  bg.addColorStop(0, rgba('#ffe08a', 0.97 * a)); bg.addColorStop(0.45, rgba('#ff8b46', 0.95 * a)); bg.addColorStop(1, rgba('#a72d25', 0.93 * a));
  ctx.beginPath();
  ctx.moveTo(-26, -178); ctx.quadraticCurveTo(-36, -138, -12, -108); ctx.quadraticCurveTo(0, -96, 12, -108);
  ctx.quadraticCurveTo(36, -138, 26, -178); ctx.quadraticCurveTo(0, -202, -26, -178); ctx.closePath();
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = rgba('#5b180f', 0.8 * a); ctx.lineWidth = 3; ctx.stroke();
  // Vảy lông ngực.
  ctx.strokeStyle = rgba('#ffeab5', 0.5 * a); ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(0, -160 + i * 12, 17 - i * 2, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  // Cổ và đầu.
  curve(ctx, [[0, -188], [6 + Math.sin(t * 1.6) * 5, -220], [2, -246]], rgba('#5b180f', a), 20);
  curve(ctx, [[0, -188], [6 + Math.sin(t * 1.6) * 5, -220], [2, -246]], rgba('#ff9a4b', a), 14);
  ctx.save();
  ctx.translate(2, -250);
  // Mào lửa.
  for (let i = 0; i < 3; i++) {
    const an = -1.05 + i * 0.38;
    ctx.beginPath();
    ctx.moveTo(-6 + i * 3, -8);
    ctx.quadraticCurveTo(Math.cos(an) * 22, Math.sin(an) * 26 - 16, Math.cos(an) * 16 + Math.sin(t * 5 + i) * 6, Math.sin(an) * 40 - 22);
    ctx.quadraticCurveTo(Math.cos(an) * 8 + 6, Math.sin(an) * 24 - 12, 4 + i * 2, -6);
    ctx.closePath();
    ctx.fillStyle = rgba(i === 1 ? '#ffe089' : '#ff8a45', 0.95 * a); ctx.fill();
    ctx.strokeStyle = rgba('#7a2214', 0.7 * a); ctx.lineWidth = 2; ctx.stroke();
  }
  // Đầu.
  ell(ctx, 0, -6, 20, 18, rgba('#ffb253', 0.97 * a), rgba('#5b180f', 0.85 * a), 3);
  // Mỏ vàng.
  ctx.beginPath(); ctx.moveTo(14, -8); ctx.quadraticCurveTo(34, -4, 40, 6); ctx.quadraticCurveTo(24, 12, 12, 8); ctx.closePath();
  ctx.fillStyle = rgba('#ffe08a', a); ctx.fill(); ctx.strokeStyle = rgba('#5b180f', 0.85 * a); ctx.lineWidth = 2.5; ctx.stroke();
  // Mắt.
  drawGlow(ctx, '#fff0b0', 7, -12, 26, 0.7 * a);
  ell(ctx, 7, -12, 5.5, 3.8, rgba('#fff8e4', a), null, 0, -0.2);
  circ(ctx, 8, -12, 2.3, rgba('#2a100d', a));
  // Lông má đỏ.
  curve(ctx, [[-10, -8], [-22, -2], [-16, 8]], rgba('#d9432e', 0.9 * a), 4);
  ctx.restore();

  // Đốm lửa bay quanh.
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.42 + i * 0.17) % 1;
    const px = Math.sin(i * 2.1 + t * 0.7) * (95 + (i % 3) * 24);
    const py = -80 - k * 210 - (i % 4) * 14;
    circ(ctx, px, py, 2.6 * (1 - k) + 0.8, rgba(i % 2 ? '#ffd36e' : '#ff8a45', (1 - k) * 0.85 * a));
  }
}

export function drawThanMoc(ctx, t, a) {
  drawGlow(ctx, '#6fd47e', 0, -150, 440, 0.3 * a, '#e9ffd8');
  const sway = Math.sin(t * 1.4) * 8;
  const sway2 = Math.cos(t * 1.1) * 6;
  // Rễ cây tỏa hai bên.
  const drawRoot = (side) => {
    const pts = [[side * 22, -26], [side * 68, -18 + sway2 * 0.3], [side * 118, -10 + Math.sin(t * 1.4 + side) * 4], [side * 158, -22]];
    curve(ctx, pts, rgba('#1e2f21', a), 24);
    curve(ctx, pts, rgba('#6a5136', a), 17);
    curve(ctx, pts, rgba('#a58a5a', 0.65 * a), 4);
    const p2 = [[side * 40, -42], [side * 86, -48], [side * 130, -38]];
    curve(ctx, p2, rgba('#1e2f21', a), 16);
    curve(ctx, p2, rgba('#5d4831', a), 10);
  };
  drawRoot(-1); drawRoot(1);

  // Tán lá: nhiều cụm tròn xếp lớp.
  const blobs = [
    [-112 + sway * 0.4, -222, 56, '#2d6544'], [-68 + sway * 0.5, -262, 64, '#35754c'], [-8 + sway * 0.6, -280, 72, '#3f8555'],
    [58 + sway * 0.5, -266, 66, '#36784e'], [116 + sway * 0.4, -230, 56, '#2e6947'], [-84 + sway2 * 0.3, -196, 50, '#3d8052'],
    [86 + sway2 * 0.3, -196, 50, '#3c7f51'], [0 + sway * 0.5, -236, 74, '#468e59'], [-42 + sway2 * 0.4, -214, 52, '#4c9860'], [46 + sway2 * 0.4, -212, 52, '#4a955f'],
  ];
  for (const [bx, by, br, col] of blobs) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fillStyle = rgba(col, 0.95 * a);
    ctx.fill();
    ctx.strokeStyle = rgba('#14301f', 0.75 * a);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Mảng sáng trên tán.
  for (const [bx, by, br] of [[-58, -282, 34], [10, -300, 38], [72, -282, 30], [-100, -240, 24], [104, -244, 22]]) {
    ctx.beginPath();
    ctx.arc(bx + sway * 0.4, by, br, 0, TAU);
    ctx.fillStyle = rgba('#78c67f', 0.55 * a);
    ctx.fill();
  }
  // Đốm lá vàng lấp lánh.
  for (let i = 0; i < 11; i++) {
    const bx = Math.sin(i * 2.4 + 0.4) * 125 + sway * 0.5, by = -230 - Math.cos(i * 1.7) * 52;
    circ(ctx, bx, by, 3.4 + (i % 3), rgba(i % 2 ? '#f0dc8e' : '#a6e39e', 0.8 * a));
  }

  // Thân cây cổ thụ.
  ctx.beginPath();
  ctx.moveTo(-48, -24);
  ctx.quadraticCurveTo(-36, -110, -26 + sway * 0.3, -214);
  ctx.quadraticCurveTo(-34, -238, -12, -248);
  ctx.lineTo(14, -246);
  ctx.quadraticCurveTo(34, -236, 24 + sway * 0.3, -212);
  ctx.quadraticCurveTo(38, -110, 48, -24);
  ctx.quadraticCurveTo(20, -14, 0, -20);
  ctx.quadraticCurveTo(-22, -14, -48, -24);
  ctx.closePath();
  const tg = ctx.createLinearGradient(-46, -240, 46, -20);
  tg.addColorStop(0, rgba('#9c7c52', 0.97 * a));
  tg.addColorStop(0.45, rgba('#6c5438', 0.97 * a));
  tg.addColorStop(1, rgba('#3a2d21', 0.97 * a));
  ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = rgba('#14231c', 0.85 * a); ctx.lineWidth = 3.5; ctx.stroke();
  // Vỏ cây: vân dọc và mắt gỗ.
  ctx.strokeStyle = rgba('#2c2218', 0.6 * a); ctx.lineWidth = 3;
  curve(ctx, [[-28, -50], [-18, -120], [-22, -196]], rgba('#2c2218', 0.55 * a), 3);
  curve(ctx, [[22, -46], [14, -122], [16, -190]], rgba('#2c2218', 0.55 * a), 3);
  curve(ctx, [[-4, -40], [2, -120], [-4, -206]], rgba('#b39262', 0.5 * a), 4);
  const ey = -138;
  ell(ctx, 0, ey, 18, 23, rgba('#2b2118', 0.55 * a));
  ell(ctx, -7, ey - 3, 4.5, 6, rgba('#a8e8a0', 0.9 * a)); ell(ctx, 8, ey - 3, 4.5, 6, rgba('#a8e8a0', 0.9 * a));
  curve(ctx, [[-10, ey + 12], [0, ey + 17], [10, ey + 12]], rgba('#a8e8a0', 0.8 * a), 2.6);
  // Cổ văn phát sáng trên thân.
  ctx.strokeStyle = rgba('#c9f5a7', 0.78 * a); ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const yy = -64 - i * 15;
    ctx.beginPath(); ctx.moveTo(-8, yy); ctx.lineTo(0, yy - 8); ctx.lineTo(8, yy); ctx.lineTo(0, yy + 6); ctx.stroke();
  }
  drawGlow(ctx, '#a6ee9e', 0, -140, 66, 0.35 * a);

  // Dây leo buông từ tán.
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const vx = i * 54 + sway * 0.6, len = 46 + Math.abs(i) * 12;
    curve(ctx, [[vx, -198], [vx + Math.sin(t * 1.8 + i) * 10, -198 + len * 0.5], [vx + Math.sin(t * 1.8 + i) * 16, -198 + len]], rgba('#306343', 0.85 * a), 3.2);
    ell(ctx, vx + Math.sin(t * 1.8 + i) * 16, -198 + len + 4, 6.2, 3.2, rgba('#8fd28c', 0.9 * a), rgba('#17311f', 0.7 * a), 1.4, 0.7);
  }
  // Lá bay.
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.22 + i * 0.13) % 1;
    const lx = Math.sin(i * 2.2 + t * 0.6) * (72 + (i % 4) * 24);
    const ly = -40 - k * 250;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(t * 1.2 + i);
    ell(ctx, 0, 0, 5.2, 2.4, rgba(i % 2 ? '#a8e59f' : '#e9dc8c', (1 - k) * 0.8 * a), rgba('#17311f', 0.4 * a), 1);
    ctx.restore();
  }
}
