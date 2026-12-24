import { drawSinhSinh, drawLocThuc, drawCuViHo, drawPhiPhi, drawManMan } from './monsters1.js';
import { drawLuc, drawTatPhuong, drawDeGiang, drawQuy } from './monsters2.js';

export const SPRITE_SIZE = 144;
export const ORIGIN_X = 72;
export const ORIGIN_Y = 100;
export const SPRITE_FRAMES = 4;

const drawers = {
  sinhsinh: drawSinhSinh, locThuc: drawLocThuc, cuvihu: drawCuViHo, phiphi: drawPhiPhi,
  maman: drawManMan, luc: drawLuc, tatphuong: drawTatPhuong, degiang: drawDeGiang, quy: drawQuy,
};
let cache = null;

// Sinh ảnh cache cho từng loại yêu thú: 4 khung đi + 4 khung trắng để nhấp nháy khi trúng đòn.
export function ensureMonsterSprites() {
  if (cache) return cache;
  cache = {};
  for (const id of Object.keys(drawers)) {
    const frames = [], flash = [];
    for (let f = 0; f < SPRITE_FRAMES; f++) {
      const c = document.createElement('canvas');
      c.width = c.height = SPRITE_SIZE;
      const g = c.getContext('2d');
      g.translate(ORIGIN_X, ORIGIN_Y);
      drawers[id](g, f);
      frames.push(c);
      const w = document.createElement('canvas');
      w.width = w.height = SPRITE_SIZE;
      const wg = w.getContext('2d');
      wg.drawImage(c, 0, 0);
      wg.globalCompositeOperation = 'source-in';
      wg.fillStyle = '#fff6da';
      wg.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
      flash.push(w);
    }
    cache[id] = { frames, flash };
  }
  // Bí danh: mã yêu thú trong dữ liệu là chữ thường, hàm vẽ dùng tên gốc.
  cache.locthuc = cache.locThuc;
  return cache;
}
