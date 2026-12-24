// Lớp chạy hiệu ứng pixelfx trên canvas 2D của game.
// - Hiệu ứng gốc (stock) lấy từ thư viện `pixelfx` (MIT, patch-gg/pixelfx).
// - Hiệu ứng mới tự viết bằng core pixelfx nằm trong src/fx/ (Ngũ Hành Ấn, Huyền Vũ Hải Triều, Hỏa Vân Phụng, Thiên Kiếp Lôi Trận).
// Mỗi hiệu ứng vẽ vào frame pixel riêng (ảnh màu + ánh sáng cộng), composite ra ImageData rồi phóng to nearest-neighbour
// lên đúng toạ độ thế giới, giữ nguyên phong cách pixel-art.
import { createFrame, clearFrame, createFx, composite } from 'pixelfx';
import * as fireRing from 'pixelfx/fx/fire/fire-ring';
import * as frostNova from 'pixelfx/fx/ice/frost-nova';
import * as lightningStrike from 'pixelfx/fx/lightning/lightning-strike';
import * as earthSpike from 'pixelfx/fx/nature/earth-spike';
import * as healingBloom from 'pixelfx/fx/nature/healing-bloom';
import * as meteor from 'pixelfx/fx/fire/meteor';
import * as vineWhip from 'pixelfx/fx/nature/vine-whip';
import * as nguHanhAn from './fx/nguHanhAn.js';
import * as huyenVuHaiTrieu from './fx/huyenVuHaiTrieu.js';
import * as hoaVanPhung from './fx/hoaVanPhung.js';
import * as thienKiepTram from './fx/thienKiepTram.js';

// cut: thời điểm gọi stop() để hiệu ứng gốc dài hơi kết thúc sớm (mờ dần trong 0.3s).
const REGISTRY = {
  fireRing: { mod: fireRing, scale: 0.74, cut: 0.95 },
  frostNova: { mod: frostNova, scale: 0.8, cut: 1.05 },
  lightningStrike: { mod: lightningStrike, scale: 0.86, cut: 0.95 },
  earthSpike: { mod: earthSpike, scale: 0.72, cut: 1.0 },
  healingBloom: { mod: healingBloom, scale: 1.25, cut: 1.1 },
  meteor: { mod: meteor, scale: 0.85, cut: 1.25 },
  vineWhip: { mod: vineWhip, scale: 0.8, cut: 0.8 },
  nguHanhAn: { mod: nguHanhAn, scale: 1.0, cut: 0, boost: 1.3 },
  huyenVuHaiTrieu: { mod: huyenVuHaiTrieu, scale: 1.1, cut: 0, boost: 1.2 },
  hoaVanPhung: { mod: hoaVanPhung, scale: 1.2, cut: 0, boost: 1.2 },
  thienKiepTram: { mod: thienKiepTram, scale: 1.05, cut: 0, boost: 1.18 },
};

export const PIXEL_FX_NAMES = Object.keys(REGISTRY);
export const PIXEL_FX_INFO = Object.fromEntries(Object.entries(REGISTRY).map(([k, v]) => [k, { name: v.mod.meta.name, desc: v.mod.meta.desc, custom: k === 'nguHanhAn' || k === 'huyenVuHaiTrieu' || k === 'hoaVanPhung' || k === 'thienKiepTram' }]));

const MAX_ACTIVE = 14;

export class PixelFxLayer {
  constructor(game) {
    this.game = game;
    this.active = [];
    this.enabled = true;
  }

  play(name, wx, wy, opts = {}) {
    if (!this.enabled) return null;
    const def = REGISTRY[name];
    if (!def) return null;
    const meta = def.mod.meta;
    const scale = (opts.scale != null ? opts.scale : def.scale) * (def.boost || 1) * (this.game && this.game.pixelFxScale ? this.game.pixelFxScale : 1);
    const seed = opts.seed != null ? opts.seed : 1 + Math.floor(Math.random() * 9973);
    const o = { x: meta.origin[0], y: meta.origin[1], seed };
    if (opts.palette) o.palette = opts.palette;
    if (def.extra) Object.assign(o, def.extra);
    let fx;
    try { fx = createFx(def.mod, o); } catch (err) { return null; }
    if (this.active.length >= MAX_ACTIVE) this.active.shift();
    const [w, h] = meta.size;
    const frame = createFrame(w, h);
    const cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    const c2d = cvs.getContext('2d');
    c2d.imageSmoothingEnabled = false;
    const img = c2d.createImageData(w, h);
    // Đặt hiệu ứng theo toạ độ thế giới; khi vẽ sẽ trừ camera.
    const inst = {
      name, fx, frame, cvs, c2d, img, w, h, ox: meta.origin[0], oy: meta.origin[1],
      x: wx, y: wy, scale, flip: !!opts.flip, angle: opts.angle || 0,
      cut: opts.cut != null ? opts.cut : (def.cut || 0), dur: def.cut ? def.cut + 0.34 : meta.duration + 0.05,
      age: 0, stopped: false, dead: false, lastT: -1,
    };
    try { fx.update(0.0001); } catch (err) { /* bỏ qua */ }
    this.active.push(inst);
    return inst;
  }

  update(dt) {
    for (const a of this.active) {
      if (a.dead) continue;
      a.age += dt;
      try { a.fx.update(dt); } catch (err) { a.dead = true; continue; }
      if (a.cut > 0 && !a.stopped && a.age >= a.cut) { try { a.fx.stop(); } catch (err) { /* bỏ qua */ } a.stopped = true; }
      if (a.age >= a.dur) { a.dead = true; continue; }
      try { if (a.fx.done()) a.dead = true; } catch (err) { a.dead = true; }
    }
    let w = 0;
    for (let i = 0; i < this.active.length; i++) if (!this.active[i].dead) this.active[w++] = this.active[i];
    this.active.length = w;
  }

  clear() { this.active.length = 0; }

  // Vẽ lên ctx của game (ctx đã ở toạ độ CSS pixel, gốc màn hình).
  draw(ctx, game) {
    if (!this.active.length) return;
    const cam = game.camera, w = game.w, focus = game.focusY;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const a of this.active) {
      const sx = a.x - cam.x + w / 2, sy = a.y - cam.y + focus;
      const hw = a.w * a.scale * 0.5, hh = a.h * a.scale, margin = 80;
      if (sx < -hw - margin || sx > w + hw + margin || sy < -hh - margin || sy > game.h + margin) continue;
      // Chỉ vẽ lại pixel khi khung hình pixel đổi (30fps) để đỡ CPU trên điện thoại.
      const tick = Math.floor(a.age * 30);
      if (tick !== a.lastT) {
        a.lastT = tick;
        try {
          clearFrame(a.frame);
          a.fx.draw(a.frame, 'back');
          a.fx.draw(a.frame, 'front');
          composite(a.frame, a.img.data, null, 1);
          a.c2d.putImageData(a.img, 0, 0);
        } catch (err) { a.dead = true; continue; }
      }
      ctx.save();
      ctx.translate(sx, sy);
      if (a.angle) ctx.rotate(a.angle);
      if (a.flip) ctx.scale(-1, 1);
      ctx.drawImage(a.cvs, -a.ox * a.scale, -a.oy * a.scale, a.w * a.scale, a.h * a.scale);
      ctx.restore();
    }
    ctx.restore();
  }
}
