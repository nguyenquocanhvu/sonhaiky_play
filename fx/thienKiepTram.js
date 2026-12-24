// Hiệu ứng tự viết cho Sơn Hải Ký, dùng core của pixelfx (MIT).
// Thiên Kiếp Lôi Trận: mây kiếp tụ trên đỉnh trận, ba đạo sét chính giáng xuống giữa pháp trận, tia lửa điện tản ra.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, TAU, WHITE, bolt, forks } from 'pixelfx';

export const meta = {
  name: 'Thiên Kiếp Lôi Trận',
  desc: 'Pháp trận trên mặt đất hút mây kiếp, ba đạo thiên lôi giáng xuống, tia điện tản ra và tàn lửa bay lên.',
  tags: ['loi', 'boss', 'final', 'custom'],
  size: [230, 270],
  origin: [115, 234],
  duration: 2.2,
  loop: false,
  fps: 30,
  bg: 'ground',
  options: {
    palette: ['#070a18', '#101a3a', '#1c3a7a', '#2f78c8', '#69c7ff', '#d6f4ff', '#ffffff', '#f0d18a'],
    seed: 5,
  },
};

const eo = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

function ringDots(p, rx, ry, col, a, n = 64, rot = 0) {
  for (let i = 0; i < n; i++) {
    const g = rot + (i / n) * TAU, g2 = rot + ((i + 1) / n) * TAU;
    p.beam(Math.cos(g) * rx, Math.sin(g) * ry, Math.cos(g2) * rx, Math.sin(g2) * ry, 1.9, col, a);
  }
}

export function create(o) {
  const C = fit(o.palette, 8);
  const R = new Rng(o.seed);
  const ps = new Particles({ rng: R, ground: () => 0, sparks: [C[6], C[5], C[4], C[3]], haze: C[3] });
  const lights = new Lights();
  const strikes = [];
  const times = [0.44, 0.66, 0.9];
  for (let i = 0; i < 3; i++) {
    const gx = (i - 1) * 34 + R.range(-10, 10), gy = R.range(-2, 6);
    const path = bolt(R, gx + R.range(-46, 46), -214, gx, gy, { jag: 0.24, depth: 5 });
    strikes.push({ at: times[i], gx, gy, path, forks: forks(R, path, { count: 3, len: 26, jag: 0.32, spread: 0.9 }), done: false, life: 0.26, seed: R.range(0, 10) });
  }
  let t = 0, pulse = false;

  return {
    update(dt) {
      t += dt;
      if (!pulse && t >= 0.3) {
        pulse = true;
        lights.add(0, -20, 44, C[4], 0.36, 0.4);
        for (let i = 0; i < 10; i++) {
          const a = R.range(0, TAU), rr = R.range(20, 58);
          ps.spawn(P.MOTE, Math.cos(a) * rr, Math.sin(a) * rr * 0.32 - 6, -Math.cos(a) * 40, -R.range(20, 60), R.range(0.3, 0.6), C[4], R.range(1, 2));
        }
      }
      for (const s of strikes) {
        if (!s.done && t >= s.at) {
          s.done = true;
          lights.add(s.gx, s.gy - 18, 50, C[5], 0.6, 0.36);
          lights.add(s.gx, -120, 40, C[4], 0.35, 0.28);
          for (let i = 0; i < 22; i++) {
            const a = R.range(-Math.PI, 0.2), sp = R.range(40, 170);
            ps.spawn(i % 3 === 0 ? P.SPARK : P.EMBER, s.gx, s.gy - 2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.25, 0.62), i % 2 ? C[6] : C[4], R.range(1.2, 2.4));
          }
          for (let i = 0; i < 3; i++) ps.spawn(P.SMOKE, s.gx + R.range(-8, 8), s.gy - 6, R.range(-10, 10), -R.range(12, 26), R.range(0.5, 0.9), C[1], R.range(3, 5));
        }
      }
      ps.update(dt);
      lights.update(dt);
    },

    draw(p) {
      if (t >= 2.2) return;
      const fade = 1 - clamp((t - 1.7) / 0.5, 0, 1);
      const charge = clamp(t / 0.42, 0, 1);
      const spin = t * 1.1 + (o.seed || 0) * 0.3;

      // Mây kiếp xoáy phía trên.
      const cloud = clamp(t / 0.35, 0, 1) * fade;
      if (cloud > 0.02) {
        for (let i = 0; i < 9; i++) {
          const a = spin * 0.6 + i * 0.7;
          const x = Math.cos(a) * (24 + (i % 3) * 15), y = -196 + Math.sin(a * 1.3) * 9 + (i % 2) * 5;
          const rr = 11 + (i % 3) * 4;
          p.disc(x, y, rr, i % 2 ? C[2] : C[1], 0.62 * cloud);
          p.arc(x, y, rr - 1, 2.2, Math.PI * 1.05, Math.PI * 1.85, C[3], 0.75 * cloud);
          p.glow(x, y - 3, rr * 1.9, C[3], 0.22 * cloud);
          if (i % 3 === 0 && charge < 1) p.dot(x + Math.sin(t * 20 + i) * 8, y + 8, C[4], 0.7 * cloud * (0.4 + 0.6 * charge));
        }
        // Tia điện nhỏ trong mây.
        const fa = (0.4 + 0.6 * Math.sin(t * 31 + o.seed)) * cloud;
        if (fa > 0.35 && t < 1.15) {
          for (let i = 0; i < 3; i++) {
            const x = -26 + i * 26 + Math.sin(t * 9 + i * 2) * 8, y = -188 + (i % 2) * 4;
            p.line(x, y, x + 5, y + 9, C[4], fa);
            p.line(x + 5, y + 9, x - 2, y + 17, C[5], fa);
            p.dot(x - 2, y + 17, WHITE, fa);
          }
        }
      }

      // Pháp trận dưới đất.
      const sig = clamp(t / 0.3, 0, 1) * fade;
      p.ellipse(0, 0, 72, 25, C[0], 0.5 * sig);
      p.glow(0, 0, 62, C[2], 0.35 * sig);
      ringDots(p, 72, 25, C[4], 0.75 * sig, 80, spin * 0.5);
      ringDots(p, 58, 20, C[3], 0.7 * sig, 64, -spin * 0.7);
      ringDots(p, 36, 12.5, C[5], 0.55 * sig, 40, spin * 1.1);
      for (let i = 0; i < 6; i++) {
        const g = -Math.PI / 2 + (i / 6) * TAU + spin * 0.4;
        const x = Math.cos(g) * 66, y = Math.sin(g) * 66 * 0.35;
        p.line(x, y, Math.cos(g + 2) * 66, Math.sin(g + 2) * 66 * 0.35, C[5], 0.4 * sig);
        p.glow(x, y, 9, C[4], 0.45 * sig);
        p.circle(x, y, 2, C[6], 0.95 * sig);
      }
      // Cột sáng dâng lên trong lúc tích lực.
      if (t < 0.44) {
        const a = (0.3 + 0.55 * charge) * fade;
        p.beam(0, -170, 0, -4, 4 + 9 * charge, C[3], a * 0.7);
        p.beam(0, -170, 0, -4, 2 + 5 * charge, C[4], a);
        p.beam(0, -170, 0, -4, 1 + 2 * charge, C[6], a * 0.95);
        p.glow(0, -10, 30 + 34 * charge, C[4], 0.5 * charge * fade);
      }

      // Ba đạo thiên lôi.
      for (const s of strikes) {
        const age = t - s.at;
        if (age < 0 || age > s.life) {
          if (age > 0) {
            // Vết cháy còn lại sau tia sét.
            const q = clamp(age / s.life, 0, 1), a = 1 - q;
            p.glow(s.gx, s.gy - 4, 26 * (1 - q * 0.4), C[4], 0.4 * a);
            ringDots(p, 8 + 34 * eo(q), (8 + 34 * eo(q)) * 0.34, C[5], 0.8 * a, 30, s.seed);
            sparkle(p, s.gx, s.gy - 8, 6 * a + 1, C[5], WHITE, 0.8 * a);
          }
          continue;
        }
        const a = 1 - Math.pow(clamp(age / s.life, 0, 1), 2);
        const fl = 0.6 + 0.4 * Math.sin(t * 80 + s.seed);
        // Quầng sáng và thân tia sét.
        p.glow(s.gx, s.gy - 10, 44, C[4], 0.62 * a);
        for (let i = 1; i < s.path.length; i++) {
          const [x0, y0] = s.path[i - 1], [x1, y1] = s.path[i];
          p.beam(x0, y0, x1, y1, 13, C[3], 0.26 * a);
          p.beam(x0, y0, x1, y1, 8.5, C[4], 0.6 * a * fl);
          p.beam(x0, y0, x1, y1, 5, C[5], 0.92 * a);
          p.beam(x0, y0, x1, y1, 2.2, C[6], 1 * a);
        }
        for (const fk of s.forks) {
          for (let i = 1; i < fk.length; i++) {
            const [x0, y0] = fk[i - 1], [x1, y1] = fk[i];
            p.beam(x0, y0, x1, y1, 4.2, C[4], 0.85 * a * fl);
            p.beam(x0, y0, x1, y1, 1.8, C[6], 0.95 * a);
          }
        }
        // Điểm giáng và vòng xung kích.
        const q = clamp(age / s.life, 0, 1);
        p.circle(s.gx, s.gy - 2, 8 * (1 - q) + 2, WHITE, a);
        p.glow(s.gx, s.gy - 4, 56 * (1 - q * 0.4), C[5], 0.75 * a);
        ringDots(p, 10 + 50 * eo(q), (10 + 50 * eo(q)) * 0.34, C[6], 0.95 * a, 34, s.seed);
        // Tia lửa điện bắn ngang.
        for (let i = 0; i < 6; i++) {
          const ang = s.seed + i * 1.05, len = (16 + i * 6) * (0.5 + 0.5 * a);
          p.beam(s.gx + Math.cos(ang) * 5, s.gy - 4 + Math.sin(ang) * 3, s.gx + Math.cos(ang) * len, s.gy - 4 + Math.sin(ang) * len * 0.45, 2.2, C[4], 0.8 * a);
        }
      }

      // Tàn lửa điện bay lên cuối hiệu ứng.
      for (let i = 0; i < 12; i++) {
        const k = clamp((t - 1.0 - i * 0.04) / 0.95, 0, 1);
        if (k <= 0 || k >= 1) continue;
        const x = Math.sin(i * 3.1 + (o.seed || 0)) * (16 + (i % 5) * 12), y = -6 - k * (46 + (i % 4) * 22);
        p.dot(x + Math.sin(t * 12 + i) * 3, y, i % 2 ? C[4] : C[5], (1 - k) * 0.9);
        if (i % 3 === 0) p.line(x, y, x + Math.sin(t * 30 + i) * 5, y + 4, C[3], 0.6 * (1 - k));
      }

      ps.draw(p);
      lights.draw(p);
    },
  };
}
