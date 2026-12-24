import { TAU, clamp, rgba, shade, mixHex, ell, circ, rr, poly, line, curve, drawGlow, FONT_BODY, FONT_GLYPH } from './util.js';
import { drawCharacter } from './chars.js';
import { ELEMENTS, SPELLS, FUSIONS } from '../data.js';

const ICON_COLORS = {
  luuThuy: '#4fc9f2', xichViem: '#ff8248', thanhDang: '#72d184', phiKiem: '#f2d98b', kimLuan: '#f2d98b',
  phiepDiep: '#86dd86', hanBang: '#7fdcff', lietHoaPhu: '#ff8a52', diaThu: '#e4b568', huyenThach: '#d5aa6c',
  heart: '#ff8e7a', flame: '#ffb14d', wind: '#8edbd4', spiral: '#efd27f', shield: '#f0d48a', leaf: '#8bdc8c', magnet: '#7bd5f6', eye: '#ffa36c',
  fusionIce: '#9ee7ff', fusionLotus: '#9be7a4', fusionVine: '#ff9d5f', fusionLava: '#ffb466', fusionShard: '#f4dd98',
  heal: '#9be7a4',
};

function iconBackdrop(ctx, color) {
  ctx.save();
  rr(ctx, 2, 2, 92, 92, 22, '#0b141d');
  const g = ctx.createRadialGradient(48, 40, 4, 48, 48, 62);
  g.addColorStop(0, rgba(shade(color, 0.25), 0.4));
  g.addColorStop(0.55, rgba(color, 0.16));
  g.addColorStop(1, '#071019');
  ctx.fillStyle = g; ctx.fillRect(3, 3, 90, 90);
  // Quầng sáng sau biểu tượng.
  drawGlow(ctx, color, 48, 48, 96, 0.42);
  // Vòng tròn cổ văn.
  ctx.strokeStyle = rgba('#f0d18a', 0.65); ctx.lineWidth = 2;
  rr(ctx, 3, 3, 90, 90, 21, null, rgba('#f0d18a', 0.72), 2.2);
  rr(ctx, 8, 8, 80, 80, 17, null, rgba('#f0d18a', 0.2), 1.2);
  ctx.strokeStyle = rgba('#f7e0a8', 0.25); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(48, 48, 33, 0, TAU); ctx.stroke();
  ctx.restore();
}

function iconFrame(ctx, color) {
  ctx.strokeStyle = rgba('#1a120b', 0.8); ctx.lineWidth = 2; ctx.lineJoin = 'round';
}

// Vẽ biểu tượng 96x96. canvas.width càng lớn càng nét.
export function drawCardIcon(canvas, id, colorOverride = null) {
  const color = colorOverride || ICON_COLORS[id] || '#f0d18a';
  const px = Math.max(96, Math.round(canvas.width || 96));
  if (canvas.width !== px) canvas.width = px;
  if (canvas.height !== px) canvas.height = px;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(px / 96, 0, 0, px / 96, 0, 0);
  ctx.clearRect(0, 0, 96, 96);
  iconBackdrop(ctx, color);
  ctx.save();
  ctx.translate(48, 48);
  ctx.lineCap = 'round';
  const hi = shade(color, 0.5), lo = shade(color, -0.35), ink = '#131018';
  switch (id) {
    case 'luuThuy': {
      // Trăng nước và kiếm.
      ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-4, 2, 24, 0.5, 5.2); ctx.stroke();
      ctx.strokeStyle = hi; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(-4, 2, 24, 0.5, 5.2); ctx.stroke();
      ctx.strokeStyle = '#d9f8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-4, 2, 17, 0.7, 5.0); ctx.stroke();
      ctx.save(); ctx.rotate(-0.75);
      rr(ctx, -3, 2, 6, 12, 2, '#f3d487', ink, 2);
      rr(ctx, -7, -2, 14, 5, 2, '#f3d487', ink, 2);
      poly(ctx, [[-4, -2], [0, -30], [4, -2]], '#e6fbff', ink, 2);
      line(ctx, 0, -25, 0, -6, '#ffffff', 1.4);
      ctx.restore();
      for (let i = 0; i < 3; i++) circ(ctx, -22 + i * 20, 26 - (i % 2) * 6, 2.2, rgba('#c9f5ff', 0.9));
      break;
    }
    case 'xichViem': {
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(-2.5 + i * 0.28);
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-10, 22, 0, 34); ctx.quadraticCurveTo(10, 22, 0, 4);
        ctx.fillStyle = i === 1 ? '#ffb347' : '#e8522f'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      }
      circ(ctx, 0, 4, 21, '#e8522f', ink, 3);
      circ(ctx, 0, 4, 15, '#ff8a3d'); circ(ctx, -2, 1, 9, '#ffd56e'); circ(ctx, -4, -2, 4, '#fff8dc');
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; circ(ctx, Math.cos(a) * 29, Math.sin(a) * 29 + 2, 2.2, '#ffd070'); }
      break;
    }
    case 'thanhDang': {
      // Roi mộc uốn lượn.
      curve(ctx, [[-34, 26], [-8, -22], [16, 8], [34, -26]], ink, 10);
      curve(ctx, [[-34, 26], [-8, -22], [16, 8], [34, -26]], '#5daa68', 6.2);
      curve(ctx, [[-30, 22], [-7, -19], [15, 8], [32, -23]], '#c4f3b5', 1.8);
      [[-18, 8, -0.6], [-2, -18, 0.7], [14, 12, -0.4], [26, -10, 0.7]].forEach(([x, y, r]) => {
        ell(ctx, x, y, 8, 4.2, '#9fe490', ink, 2, r);
        line(ctx, x - 5, y + (r < 0 ? 2 : -2), x + 5, y - (r < 0 ? 2 : -2), '#3d7a4e', 1.2);
      });
      for (let i = 0; i < 3; i++) {
        const p = [[-22, 8], [-4, -10], [12, 8]][i];
        poly(ctx, [[p[0], p[1]], [p[0] + 5, p[1] - 7], [p[0] + 7, p[1] + 2]], '#e8d08c', ink, 1.6);
      }
      break;
    }
    case 'phiKiem': {
      ctx.save(); ctx.rotate(-0.72);
      for (let i = -1; i <= 1; i++) {
        const ox = i * 12, s = i === 0 ? 1 : 0.72, oy = i === 0 ? 0 : i * 2;
        ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
        rr(ctx, -3, 12, 6, 13, 2, '#d8b472', ink, 2);
        rr(ctx, -9, 8, 18, 5, 2, '#f3d487', ink, 2);
        poly(ctx, [[-5, 8], [0, -32], [5, 8]], '#f7fdff', ink, 2.2);
        line(ctx, 0, -27, 0, 5, '#bfeaf5', 1.4);
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = rgba('#fff1bd', 0.7); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 34, -0.4, 0.9); ctx.stroke();
      break;
    }
    case 'kimLuan': {
      for (let k = 0; k < 5; k++) {
        ctx.save(); ctx.rotate((k / 5) * TAU);
        poly(ctx, [[-8, -24], [0, -40], [8, -24]], '#f6dc98', ink, 2.2);
        ctx.restore();
      }
      ctx.strokeStyle = ink; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#e8bf6a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#fff0bd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 25, -2.4, -1.1); ctx.stroke();
      circ(ctx, 0, 0, 10, '#1a2630', '#f3d487', 2.4); circ(ctx, 0, 0, 4, '#fff0bd');
      break;
    }
    case 'phiepDiep': {
      for (let i = -1; i <= 1; i++) {
        ctx.save(); ctx.rotate(i * 0.55 - Math.PI / 2 + 0.2);
        ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(-11, 0, 0, -34); ctx.quadraticCurveTo(11, 0, 0, 26);
        ctx.fillStyle = i === 0 ? '#c5f2ab' : '#7fd48d'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.stroke();
        line(ctx, 0, 22, 0, -26, '#f2e7a8', 2);
        for (let j = -1; j <= 1; j++) { line(ctx, 0, j * 8, 6, j * 8 - 5, '#e9f7d2', 1.4); line(ctx, 0, j * 8, -6, j * 8 - 5, '#e9f7d2', 1.4); }
        ctx.restore();
      }
      break;
    }
    case 'hanBang': {
      for (let k = 0; k < 6; k++) {
        ctx.save(); ctx.rotate((k / 6) * TAU);
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(6, -18); ctx.lineTo(0, -36); ctx.lineTo(-6, -18); ctx.closePath();
        ctx.fillStyle = k % 2 ? '#d9f8ff' : '#8fe2ff'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
        line(ctx, 0, -17, 0, -28, '#ffffff', 1.2);
        ctx.restore();
      }
      for (let k = 0; k < 6; k++) {
        ctx.save(); ctx.rotate((k / 6) * TAU + 0.52);
        line(ctx, 0, -18, 0, -26, '#bff0ff', 2.2);
        circ(ctx, 0, -28, 2.2, '#e8fbff', ink, 1.2);
        ctx.restore();
      }
      circ(ctx, 0, 0, 9, '#eafaff', ink, 2.2); circ(ctx, -2, -2, 3, '#ffffff');
      break;
    }
    case 'lietHoaPhu': {
      ctx.save(); ctx.rotate(-0.14);
      // Lá bùa.
      rr(ctx, -17, -33, 34, 66, 4, '#f1d68f', ink, 2.6);
      rr(ctx, -13, -29, 26, 58, 2, null, rgba('#b5462e', 0.55), 1.4);
      line(ctx, 0, -25, 0, -18, '#b2362b', 3);
      curve(ctx, [[0, -15], [-11, -4], [-3, 3], [-10, 12], [0, 22]], '#c23a2c', 3.6);
      curve(ctx, [[0, -15], [11, -4], [3, 3], [10, 12], [0, 22]], '#c23a2c', 3.6);
      circ(ctx, 0, -6, 3.4, '#ff8a3d'); circ(ctx, 0, 8, 3.4, '#ff8a3d');
      ctx.restore();
      drawGlow(ctx, '#ff7b3c', -24, -22, 36, 0.65); circ(ctx, -24, -22, 4, '#ffd36e');
      drawGlow(ctx, '#ff7b3c', 25, 24, 30, 0.55); circ(ctx, 25, 24, 3.4, '#ffb347');
      break;
    }
    case 'diaThu': {
      poly(ctx, [[0, -34], [22, 22], [4, 22]], '#a9804e', ink, 2.6);
      poly(ctx, [[0, -34], [8, 22], [4, 22]], '#e6bd7e', null, 0);
      poly(ctx, [[-24, -10], [-8, 24], [-22, 24]], '#7b5b38', ink, 2.4);
      poly(ctx, [[-24, -10], [-16, 24], [-22, 24]], '#c99a5f', null, 0);
      poly(ctx, [[22, -2], [34, 24], [18, 24]], '#8a663f', ink, 2.4);
      curve(ctx, [[-34, 28], [-20, 25], [-8, 28], [8, 25], [22, 28], [34, 26]], '#d9b47a', 3);
      for (let i = 0; i < 5; i++) { poly(ctx, [[-36 + i * 16, 36], [-33 + i * 16, 28], [-30 + i * 16, 36]], '#c49b64', ink, 1.4); }
      for (let i = 0; i < 3; i++) circ(ctx, -26 + i * 26, -26 - (i % 2) * 6, 2.2, '#f0d18a');
      break;
    }
    case 'huyenThach': {
      ctx.strokeStyle = rgba('#f1d28c', 0.6); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 33, 0, TAU); ctx.stroke();
      ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 3; i++) line(ctx, -16 + i * 16, -38, -11 + i * 16, -29, '#f6dc98', 2.6);
      const g = ctx.createLinearGradient(-22, -24, 22, 24);
      g.addColorStop(0, '#d9b07a'); g.addColorStop(0.55, '#9a744c'); g.addColorStop(1, '#5b412c');
      poly(ctx, [[-6, -26], [14, -21], [24, -4], [18, 18], [0, 25], [-19, 15], [-24, -5], [-17, -18]], g, ink, 3);
      poly(ctx, [[-6, -26], [7, -13], [0, -3], [-14, -3], [-19, -15]], 'rgba(255,236,192,0.3)', null, 0);
      curve(ctx, [[7, -13], [11, 2], [3, 9], [8, 19]], ink, 2.2);
      curve(ctx, [[0, -3], [-10, 5], [-17, 4]], ink, 1.8);
      drawGlow(ctx, '#f2d98b', 2, -6, 30, 0.4);
      break;
    }
    case 'heart': {
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.bezierCurveTo(-36, 2, -28, -26, -10, -24); ctx.quadraticCurveTo(0, -22, 0, -10); ctx.quadraticCurveTo(0, -22, 10, -24); ctx.bezierCurveTo(28, -26, 36, 2, 0, 26); ctx.closePath();
      const g = ctx.createLinearGradient(-20, -24, 20, 26); g.addColorStop(0, '#ffc0aa'); g.addColorStop(0.5, '#ff7e6c'); g.addColorStop(1, '#b63a3a');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();
      curve(ctx, [[-17, -10], [-11, -18], [-3, -15]], 'rgba(255,244,224,0.75)', 3);
      drawGlow(ctx, '#ff8e7a', 0, 0, 80, 0.25);
      break;
    }
    case 'flame': {
      ctx.beginPath(); ctx.moveTo(2, 30); ctx.bezierCurveTo(-20, 28, -26, 8, -14, -6); ctx.quadraticCurveTo(-12, 4, -5, 2); ctx.bezierCurveTo(-12, -14, 4, -26, 2, -38); ctx.bezierCurveTo(22, -20, 26, -2, 20, 10); ctx.quadraticCurveTo(16, 2, 12, 0); ctx.bezierCurveTo(22, 12, 20, 28, 2, 30); ctx.closePath();
      const g = ctx.createLinearGradient(0, -36, 0, 30); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.45, '#ff9c47'); g.addColorStop(1, '#d33f2d');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, 22); ctx.bezierCurveTo(-7, 18, -7, 6, 1, 0); ctx.bezierCurveTo(2, 7, 9, 3, 8, 12); ctx.quadraticCurveTo(8, 20, 3, 22); ctx.closePath(); ctx.fillStyle = '#ffe28a'; ctx.fill();
      break;
    }
    case 'wind': {
      ctx.strokeStyle = ink; ctx.lineWidth = 7;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-32, i * 12 + 2); ctx.bezierCurveTo(-8, i * 12 - 12, 10, i * 12 + 14, 30, i * 12 - 6); if (i < 1) ctx.bezierCurveTo(38 + i * 4, i * 12 - 20, 24 + i * 6, i * 12 - 22, 20 + i * 6, i * 12 - 12); ctx.stroke(); }
      ctx.strokeStyle = '#b9f3ea'; ctx.lineWidth = 3.4;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-32, i * 12 + 2); ctx.bezierCurveTo(-8, i * 12 - 12, 10, i * 12 + 14, 30, i * 12 - 6); if (i < 1) ctx.bezierCurveTo(36 + i * 4, i * 12 - 18, 25 + i * 6, i * 12 - 20, 21 + i * 6, i * 12 - 12); ctx.stroke(); }
      break;
    }
    case 'spiral': {
      ctx.save();
      for (let arm = 0; arm < 3; arm++) {
        ctx.save(); ctx.rotate((arm / 3) * TAU);
        ctx.beginPath();
        for (let i = 0; i <= 26; i++) { const a = i * 0.22, r = 2 + i * 0.95; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.strokeStyle = ink; ctx.lineWidth = 8; ctx.stroke();
        ctx.strokeStyle = arm === 0 ? '#fff0bd' : arm === 1 ? '#e8c579' : '#c79b4d'; ctx.lineWidth = 4.2; ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      circ(ctx, 0, 0, 5.5, '#fff2c4', ink, 2);
      break;
    }
    case 'shield': {
      poly(ctx, [[0, -34], [28, -25], [26, 6], [14, 24], [0, 32], [-14, 24], [-26, 6], [-28, -25]], '#a98246', ink, 3.2);
      poly(ctx, [[0, -29], [23, -21], [21, 5], [11, 20], [0, 26], [-11, 20], [-21, 5], [-23, -21]], '#f0d18a', null, 0);
      poly(ctx, [[0, -28], [0, 26], [-11, 20], [-21, 5], [-23, -21]], '#c8a25c', null, 0);
      drawGlow(ctx, '#fff0bd', 0, 0, 42, 0.6);
      poly(ctx, [[0, -15], [4, -4], [15, -4], [6, 3], [10, 14], [0, 7], [-10, 14], [-6, 3], [-15, -4], [-4, -4]], '#fff6da', ink, 1.8);
      break;
    }
    case 'leaf': {
      curve(ctx, [[-14, 30], [-6, 12], [2, -8]], '#3f7c4d', 5);
      ctx.beginPath(); ctx.moveTo(2, -6); ctx.bezierCurveTo(-6, -26, 8, -36, 24, -36); ctx.bezierCurveTo(26, -18, 20, -2, 2, -6); ctx.closePath();
      const g = ctx.createLinearGradient(0, -34, 22, 0); g.addColorStop(0, '#d7f8b7'); g.addColorStop(1, '#5dbd75');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.stroke();
      curve(ctx, [[2, -6], [11, -20], [21, -32]], '#f1f7c9', 2);
      ctx.beginPath(); ctx.moveTo(-10, 14); ctx.bezierCurveTo(-28, 2, -30, 14, -12, 22); ctx.bezierCurveTo(-6, 18, -6, 14, -10, 14); ctx.fillStyle = '#8bdc8c'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      drawGlow(ctx, '#a6ee9e', 8, -16, 50, 0.4);
      // Dấu cộng hồi phục.
      ctx.fillStyle = '#f6ffe8'; ctx.fillRect(-27, -8, 14, 5); ctx.fillRect(-22.5, -12.5, 5, 14);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.strokeRect(-27, -8, 14, 5); ctx.strokeRect(-22.5, -12.5, 5, 14);
      break;
    }
    case 'magnet': {
      ctx.strokeStyle = ink; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.arc(0, -2, 19, 0.05, Math.PI - 0.05, false); ctx.stroke();
      ctx.strokeStyle = '#dceff5'; ctx.lineWidth = 10.5;
      ctx.beginPath(); ctx.arc(0, -2, 19, 0.05, Math.PI - 0.05, false); ctx.stroke();
      rr(ctx, -28, -28, 17, 18, 3, '#e3534b', ink, 2.6); rr(ctx, 11, -28, 17, 18, 3, '#5a9fe0', ink, 2.6);
      drawGlow(ctx, '#8fe6ff', 0, -2, 46, 0.65);
      circ(ctx, 0, -2, 6.2, '#e9fbff', ink, 2);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, -2, 28 + i * 5, -2.7, -1.9); ctx.strokeStyle = rgba('#a8ecff', 0.7 - i * 0.15); ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -2, 28 + i * 5, -0.6, 0.2); ctx.stroke(); }
      break;
    }
    case 'eye': {
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(0, -28, 34, 0); ctx.quadraticCurveTo(0, 28, -34, 0); ctx.closePath();
      ctx.fillStyle = '#f6edda'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke();
      drawGlow(ctx, '#ffb35c', 0, 0, 42, 0.7);
      circ(ctx, 0, 0, 11, '#ff8a4a', ink, 2.4); circ(ctx, 0, 0, 6, '#ffe9a8'); circ(ctx, 0, 0, 2.6, '#1e1712');
      line(ctx, -2, -20, -11, -29, ink, 3); line(ctx, 3, -21, 9, -31, ink, 3); line(ctx, 8, -19, 18, -26, ink, 3);
      circ(ctx, 17, 13, 3.2, '#ffe9a8', ink, 1.6);
      break;
    }
    case 'fusionIce': {
      for (let k = 0; k < 6; k++) { ctx.save(); ctx.rotate((k / 6) * TAU); ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, -19); ctx.lineTo(0, -32); ctx.lineTo(-6, -19); ctx.closePath(); ctx.fillStyle = k % 2 ? '#e6fbff' : '#8fe2ff'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
      curve(ctx, [[-30, 22], [-16, 12], [-4, 22], [8, 12], [22, 22], [32, 14]], ink, 6); curve(ctx, [[-30, 22], [-16, 12], [-4, 22], [8, 12], [22, 22], [32, 14]], '#6fd5f7', 3.2);
      circ(ctx, 0, 0, 8, '#f4fdff', ink, 2);
      break;
    }
    case 'fusionLotus': {
      for (let i = -2; i <= 2; i++) {
        ctx.save(); ctx.rotate(i * 0.52);
        ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(-11, -2, 0, -34); ctx.quadraticCurveTo(11, -2, 0, 18); ctx.closePath();
        ctx.fillStyle = i === 0 ? '#d9ffe0' : i % 2 ? '#9ee7bd' : '#6fd5c9'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
      ell(ctx, 0, 22, 26, 8, '#5bb9ae', ink, 2.2); ell(ctx, 0, 21, 20, 5, '#b9f3e2');
      drawGlow(ctx, '#a8ffd0', 0, -4, 52, 0.5);
      circ(ctx, 0, 4, 4.6, '#fff5bd', ink, 1.8);
      break;
    }
    case 'fusionVine': {
      curve(ctx, [[-30, 28], [-18, 2], [0, 14], [8, -12], [22, -24]], ink, 10);
      curve(ctx, [[-30, 28], [-18, 2], [0, 14], [8, -12], [22, -24]], '#5daa68', 6);
      ctx.beginPath(); ctx.moveTo(20, -22); ctx.bezierCurveTo(4, -30, 10, -44, 28, -32); ctx.bezierCurveTo(32, -22, 28, -18, 20, -22); ctx.closePath(); ctx.fillStyle = '#ff9d4f'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2, -22); ctx.bezierCurveTo(-10, -34, 2, -44, 10, -34); ctx.bezierCurveTo(10, -26, 6, -22, 2, -22); ctx.closePath(); ctx.fillStyle = '#ffd36e'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      ell(ctx, -20, 4, 8.5, 4.2, '#a6e598', ink, 2, -0.7); ell(ctx, 0, 16, 8.5, 4.2, '#a6e598', ink, 2, 0.5); ell(ctx, 14, -8, 8, 4, '#a6e598', ink, 2, -0.9);
      drawGlow(ctx, '#ff9a4f', 14, -28, 46, 0.55);
      break;
    }
    case 'fusionLava': {
      poly(ctx, [[-34, 30], [-22, 6], [-10, 18], [0, -16], [12, 12], [24, -2], [34, 30]], '#6a3d2c', ink, 2.8);
      curve(ctx, [[-24, 8], [-14, 20], [-4, 8], [4, -12], [14, 14], [24, 0], [30, 24]], ink, 8);
      curve(ctx, [[-24, 8], [-14, 20], [-4, 8], [4, -12], [14, 14], [24, 0], [30, 24]], '#ff8a3d', 4.4);
      curve(ctx, [[-14, 20], [-6, 10], [4, -12]], '#ffe28a', 1.8);
      drawGlow(ctx, '#ff8a3d', 2, -2, 62, 0.62);
      circ(ctx, -2, -26, 4, '#ffd36e', ink, 1.6); circ(ctx, 10, -33, 2.6, '#ffb347'); circ(ctx, -12, -36, 2.2, '#ffb347');
      break;
    }
    case 'fusionShard': {
      for (let k = 0; k < 8; k++) {
        ctx.save(); ctx.rotate((k / 8) * TAU);
        poly(ctx, [[-5 + (k % 2) * 2, -10], [0, -36 - (k % 3) * 2], [6 - (k % 2) * 2, -10]], k % 2 ? '#f6dd98' : '#d6b06a', ink, 2.1);
        line(ctx, 0, -15, 0, -30, 'rgba(255,250,220,0.7)', 1.1);
        ctx.restore();
      }
      ctx.strokeStyle = rgba('#e9c67a', 0.7); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.stroke();
      drawGlow(ctx, '#f6dd98', 0, 0, 86, 0.62);
      circ(ctx, 0, 0, 6, '#fff6ce', ink, 2);
      break;
    }
    default: {
      // Bình hồi phục dự phòng.
      drawGlow(ctx, '#9be7a4', 0, 0, 72, 0.6);
      circ(ctx, 0, 2, 22, '#6fcf8b', ink, 3); circ(ctx, -6, -5, 9, '#c8f5c0');
      ctx.fillStyle = '#fffbe8'; ctx.fillRect(-4, -13, 8, 28); ctx.fillRect(-14, -3, 28, 8);
      break;
    }
  }
  ctx.restore();
}

export function spellIconColor(id) {
  if (SPELLS[id]) return ELEMENTS[SPELLS[id].element].color;
  if (FUSIONS.some((f) => f.icon === id)) return ICON_COLORS[id];
  return ICON_COLORS[id] || '#f0d18a';
}

// Chân dung lớn cho thẻ chọn nhân vật. Vẽ trên nền trong suốt để thẻ tự phối nền.
export function drawPortrait(canvas, charId, charData, elementData) {
  const W = 360, H = 420;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const E = elementData || ELEMENTS[charData.element];
  ctx.clearRect(0, 0, W, H);
  const cx = 180, cy = 208;
  // Quầng trăng.
  const sky = ctx.createRadialGradient(cx, cy, 20, cx, cy, 182);
  sky.addColorStop(0, rgba(shade(E.color, 0.25), 0.3));
  sky.addColorStop(0.62, rgba(E.color, 0.16));
  sky.addColorStop(1, rgba(E.color, 0));
  ctx.fillStyle = sky;
  ctx.beginPath(); ctx.arc(cx, cy, 182, 0, TAU); ctx.fill();
  // Vòng trăng.
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 138, 0, TAU);
  const mg = ctx.createRadialGradient(cx - 40, cy - 50, 10, cx, cy, 140);
  mg.addColorStop(0, rgba(shade(E.color, 0.5), 0.32));
  mg.addColorStop(0.7, rgba(E.color, 0.12));
  mg.addColorStop(1, rgba(shade(E.color, -0.3), 0.28));
  ctx.fillStyle = mg; ctx.fill();
  ctx.strokeStyle = rgba('#f0d18a', 0.65); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = rgba(E.bright, 0.5); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, TAU); ctx.stroke();
  ctx.restore();
  // Chữ hệ lớn chìm phía sau.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.font = `700 150px ${FONT_GLYPH}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = E.bright;
  ctx.fillText(E.glyph, cx, cy - 8);
  ctx.restore();
  // Đốm sáng và lá bay.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399 + 0.5, rr2 = 86 + ((i * 47) % 78);
    const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2 * 0.96;
    if (i % 3 === 0) {
      ctx.save(); ctx.translate(px, py); ctx.rotate(a);
      ell(ctx, 0, 0, 6, 2.6, rgba(E.color, 0.55));
      ctx.restore();
    } else {
      drawGlow(ctx, E.color, px, py, 20 + (i % 4) * 6, 0.45 + (i % 3) * 0.1);
      circ(ctx, px, py, 1.4 + (i % 3) * 0.7, rgba(E.bright, 0.85));
    }
  }
  // Bục đứng.
  ctx.save();
  ell(ctx, cx, 386, 132, 22, 'rgba(4,10,16,0.5)');
  const fg = ctx.createRadialGradient(cx, 386, 8, cx, 386, 140);
  fg.addColorStop(0, rgba(E.color, 0.5)); fg.addColorStop(0.55, rgba(E.color, 0.16)); fg.addColorStop(1, rgba(E.color, 0));
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.ellipse(cx, 386, 146, 28, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba('#f0d18a', 0.5); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, 388, 112, 19, 0, 0, TAU); ctx.stroke();
  ctx.restore();
  // Nhân vật.
  const atkAng = charId === 'linhNguyet' ? -0.78 : charId === 'xichVu' ? -0.42 : -0.3;
  ctx.save();
  ctx.translate(cx, 392);
  ctx.scale(3.32, 3.32);
  drawCharacter(ctx, charId, { time: 1.4, walk: 1.1, move: 0, attack: 0.3, attackAngle: atkAng, facing: 1 });
  ctx.restore();
  // Hào quang tiền cảnh.
  drawGlow(ctx, E.color, 96, 300, 150, 0.24);
  drawGlow(ctx, E.color, 280, 140, 120, 0.18);
  for (let i = 0; i < 5; i++) {
    const px = 58 + i * 61, py = 80 + ((i * 53) % 150);
    circ(ctx, px, py, 1.6 + (i % 2), rgba(E.bright, 0.65));
  }
}

// Ảnh chân dung nhỏ trên HUD, cắt hình tròn.
export function drawHudAvatar(canvas, charId, charData, elementData) {
  const S = 96;
  canvas.width = S; canvas.height = S;
  const ctx = canvas.getContext('2d');
  const E = elementData || ELEMENTS[charData.element];
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(S / 2, 38, 4, S / 2, S / 2, 56);
  g.addColorStop(0, shade(E.color, 0.1));
  g.addColorStop(0.55, mixHex(E.color, '#0c1a24', 0.55));
  g.addColorStop(1, '#07111a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  drawGlow(ctx, E.color, 48, 36, 100, 0.4);
  ctx.save();
  ctx.translate(44, 112);
  ctx.scale(1.22, 1.22);
  drawCharacter(ctx, charId, { time: 1.2, walk: 1.1, move: 0, attack: 0, attackAngle: 0, facing: 1 });
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#e8c47a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 4, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,245,210,0.5)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 7.5, Math.PI * 1.05, Math.PI * 1.65); ctx.stroke();
}

// Dấu ấn ngũ hành nhỏ đặt cạnh yêu thú / boss.
export function drawElementMark(ctx, x, y, element, size, alpha = 1, highlight = false) {
  const E = ELEMENTS[element];
  if (!E) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (highlight) drawGlow(ctx, E.color, x, y, size * 5.6, 0.7);
  circ(ctx, x, y, size, 'rgba(6,12,20,0.9)', highlight ? E.bright : E.color, highlight ? size * 0.3 : size * 0.2);
  ctx.font = `700 ${size * 1.18}px ${FONT_GLYPH}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = E.bright;
  ctx.fillText(E.glyph, x, y + size * 0.06);
  ctx.restore();
}
