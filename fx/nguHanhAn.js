// Hiệu ứng tự viết cho Sơn Hải Ký, dùng core của pixelfx (MIT).
// Ngũ Hành Ấn: năm đốm Kim–Mộc–Thủy–Hỏa–Thổ xoáy vào tâm, kết thành ấn trận ngũ giác rồi bung ra.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, TAU, WHITE } from 'pixelfx';

export const meta = {
  name: 'Ngũ Hành Ấn',
  desc: 'Năm sắc ngũ hành tụ về tâm, kết thành ấn trận ngũ giác rồi bung ra thành mưa đốm sáng.',
  tags: ['ngu-hanh', 'fusion', 'seal', 'aoe', 'custom'],
  size: [200, 160],
  origin: [100, 116],
  duration: 1.55,
  loop: false,
  fps: 30,
  bg: 'ground',
  options: {
    palette: ['#f2d98b', '#82dd86', '#6dd6fb', '#ff8656', '#e5b968', '#ffffff', '#0b141d'],
    seed: 7,
  },
};

const eo = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const ei = (x) => { x = clamp(x, 0, 1); return x * x; };

function ringDots(p, rx, ry, col, a, n = 56, rot = 0) {
  for (let i = 0; i < n; i++) {
    const g = rot + (i / n) * TAU, g2 = rot + ((i + 1) / n) * TAU;
    p.beam(Math.cos(g) * rx, Math.sin(g) * ry, Math.cos(g2) * rx, Math.sin(g2) * ry, 1.8, col, a);
  }
}

export function create(o) {
  const C = fit(o.palette, 7);
  const R = new Rng(o.seed);
  const cols = [C[0], C[1], C[2], C[3], C[4]];
  const ps = new Particles({ rng: R, ground: () => 0, sparks: [C[5], C[0], C[2], C[3]], haze: C[2] });
  const lights = new Lights();
  const BURST = 0.4, D = 1.55;
  let t = 0, burst = false, second = false;

  return {
    update(dt) {
      t += dt;
      if (!burst && t >= BURST) {
        burst = true;
        lights.add(0, -12, 74, C[5], 0.95, 0.5);
        for (let i = 0; i < 30; i++) {
          const a = R.range(0, TAU), sp = R.range(55, 205), c = cols[i % 5];
          ps.spawn(i % 3 === 0 ? P.SPARK : P.MOTE, 0, -10, Math.cos(a) * sp, Math.sin(a) * sp * 0.55 - 34, R.range(0.35, 0.85), c, R.range(1.2, 2.4));
        }
      }
      if (!second && t >= 0.72) {
        second = true;
        lights.add(0, -8, 46, C[2], 0.55, 0.45);
        for (let i = 0; i < 12; i++) {
          const a = R.range(0, TAU), sp = R.range(20, 70);
          ps.spawn(P.MOTE, 0, -8, Math.cos(a) * sp, -R.range(18, 55), R.range(0.5, 1.0), cols[(i + 2) % 5], R.range(1, 2));
        }
      }
      ps.update(dt);
      lights.update(dt);
    },

    draw(p) {
      if (t >= D) return;
      const fade = 1 - clamp((t - 1.05) / (D - 1.05), 0, 1);
      const charge = clamp(t / BURST, 0, 1);
      const post = clamp((t - BURST) / 0.5, 0, 1);
      const spin = t * 1.5 + (o.seed || 0) * 0.37;

      // Nền ấn trận trên mặt đất.
      p.ellipse(0, 0, 46, 18, C[6], 0.42 * (0.4 + 0.6 * fade));
      ringDots(p, 48, 19, C[2], 0.55 * fade, 64, spin * 0.4);
      ringDots(p, 39, 15.5, C[0], 0.5 * fade, 52, -spin * 0.5);
      ringDots(p, 20, 8, C[5], 0.35 * fade, 30, spin);

      // Năm đỉnh ngũ giác: mỗi đỉnh một sắc ngũ hành.
      const rad = 37 + 11 * (1 - eo(charge)) - 9 * eo(post);
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const g = -Math.PI / 2 + (i / 5) * TAU + spin * 0.35;
        pts.push([Math.cos(g) * rad, Math.sin(g) * rad * 0.4 - 2]);
      }
      // Ngũ giác và ngôi sao bên trong.
      for (let i = 0; i < 5; i++) {
        const a = pts[i], b = pts[(i + 1) % 5], c = pts[(i + 2) % 5];
        p.beam(a[0], a[1], b[0], b[1], 2.6, cols[i], 0.6 + 0.35 * charge);
        p.beam(a[0], a[1], b[0], b[1], 1.2, C[5], 0.55 + 0.4 * charge);
        p.beam(a[0], a[1], c[0], c[1], 1.8, C[5], (0.4 + 0.5 * charge) * fade);
      }
      // Năm đốm màu xoáy dần vào tâm.
      for (let i = 0; i < 5; i++) {
        const g = -Math.PI / 2 + (i / 5) * TAU + spin * 0.35;
        const rr = rad + 16 * (1 - charge);
        const x = Math.cos(g) * rr, y = Math.sin(g) * rr * 0.4 - 2;
        p.glow(x, y - 2, 16 + 9 * charge, cols[i], 0.5 + 0.45 * charge);
        p.circle(x, y - 2, 3 + 1.2 * charge, cols[i], 0.98);
        p.circle(x, y - 2, 1.4 + 0.5 * charge, WHITE, 0.95);
        sparkle(p, x, y - 2, 3 + 2 * charge, cols[i], WHITE, 0.7);
        // Vệt xoáy phía sau đốm màu.
        for (let k = 1; k <= 4; k++) {
          const gg = g - k * 0.16 * (0.4 + charge);
          const r2 = rr + k * 2.2;
          p.dot(Math.cos(gg) * r2, Math.sin(gg) * r2 * 0.4 - 2, cols[i], 0.5 - k * 0.1);
        }
      }

      // Tâm ấn tích lực.
      if (t < BURST) {
        const core = 3 + 7 * ei(charge);
        p.glow(0, -10, 24 + 30 * charge, C[5], 0.4 + 0.55 * charge);
        p.circle(0, -10, core + 2.5, C[2], 0.5);
        p.circle(0, -10, core, C[5], 0.96);
        p.circle(0, -10, core * 0.58, WHITE, 1);
        sparkle(p, 0, -10, 5 + 5 * charge, C[5], WHITE, 0.85);
        for (let i = 0; i < 5; i++) {
          const g = (i / 5) * TAU + spin * 2;
          p.dot(Math.cos(g) * (6 + 8 * charge), -10 + Math.sin(g) * (6 + 8 * charge), cols[i], 0.8);
        }
      }

      // Bùng nổ: vòng sáng, năm tia màu, hoa sao.
      if (t >= BURST) {
        const q = clamp((t - BURST) / 0.55, 0, 1);
        const e = eo(q);
        p.glow(0, -10, 88 * (1 - q * 0.5), C[5], 0.85 * (1 - q));
        p.circle(0, -10, 15 * (1 - e) + 2, WHITE, 1 - q);
        ringDots(p, 16 + 66 * e, (16 + 66 * e) * 0.42, C[5], 0.9 * (1 - q), 48, spin);
        ringDots(p, 16 + 66 * e + 4, (16 + 66 * e + 4) * 0.42, C[6], 0.55 * (1 - q), 48, -spin);
        ringDots(p, 10 + 46 * e, (10 + 46 * e) * 0.42, C[2], 0.85 * (1 - q), 40, -spin);
        for (let i = 0; i < 5; i++) {
          const g = -Math.PI / 2 + (i / 5) * TAU + spin * 0.35;
          const L = 26 + 66 * e;
          p.beam(Math.cos(g) * 8, -10 + Math.sin(g) * 8 * 0.5, Math.cos(g) * L, -10 + Math.sin(g) * L * 0.62, 5 * (1 - q) + 1, cols[i], 0.92 * (1 - q));
          p.beam(Math.cos(g) * 8, -10 + Math.sin(g) * 8 * 0.5, Math.cos(g) * L * 0.84, -10 + Math.sin(g) * L * 0.52, 2.2 * (1 - q) + 0.6, WHITE, 0.9 * (1 - q));
          const sx = Math.cos(g) * (30 + 42 * e), sy = -10 + Math.sin(g) * (30 + 42 * e) * 0.62;
          sparkle(p, sx, sy, 7 * (1 - q) + 1, cols[i], WHITE, 0.9 * (1 - q));
          p.glow(sx, sy, 20 * (1 - q), cols[i], 0.6 * (1 - q));
        }
      }

      // Đốm sáng bay lên sau khi ấn tan.
      if (t > 0.55) {
        for (let i = 0; i < 10; i++) {
          const k = clamp((t - 0.55 - i * 0.035) / 0.9, 0, 1);
          if (k <= 0 || k >= 1) continue;
          const x = Math.sin(i * 2.3 + (o.seed || 0)) * (14 + i * 3.2), y = -8 - k * (34 + (i % 4) * 10);
          p.dot(x, y, cols[i % 5], (1 - k) * 0.9);
          if (i % 3 === 0) sparkle(p, x, y, 3 * (1 - k) + 0.5, cols[i % 5], WHITE, 0.6 * (1 - k));
        }
      }

      ps.draw(p);
      lights.draw(p);
    },
  };
}
