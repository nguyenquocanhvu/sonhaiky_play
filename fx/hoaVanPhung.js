// Hiệu ứng tự viết cho Sơn Hải Ký, dùng core của pixelfx (MIT).
// Hỏa Vân Phụng: đàn lửa vũ điểu rơi xuống như lông phượng, mỗi lông cắm xuống đất nở thành một đóa lửa.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, lerp, TAU, WHITE } from 'pixelfx';

export const meta = {
  name: 'Hỏa Vân Phụng',
  desc: 'Lông phượng lửa rơi theo đường cong, cắm xuống đất bùng thành từng cụm hỏa hoa.',
  tags: ['hoa', 'ultimate', 'rain', 'custom'],
  size: [230, 200],
  origin: [115, 176],
  duration: 1.85,
  loop: false,
  fps: 30,
  bg: 'ground',
  options: {
    palette: ['#1c0d12', '#3a1418', '#7a2218', '#c53d1e', '#f27a2a', '#ffc04d', '#fff1b8', '#ffffff'],
    seed: 23,
  },
};

const eo = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 2);

export function create(o) {
  const C = fit(o.palette, 8);
  const R = new Rng(o.seed);
  const ps = new Particles({ rng: R, ground: () => 0, sparks: [C[7], C[5], C[4], C[3]], haze: C[4] });
  const lights = new Lights();
  const feathers = [];
  const N = 7;
  for (let i = 0; i < N; i++) {
    const x0 = -78 + (i / (N - 1)) * 156 + R.range(-8, 8);
    feathers.push({
      x0, y0: -148 - R.range(0, 18),
      x1: x0 * 0.72 + R.range(-14, 14), y1: R.range(-4, 8),
      delay: 0.05 + i * 0.075 + R.range(0, 0.05),
      dur: R.range(0.42, 0.58), bend: R.range(-22, 22), landed: false, seed: R.range(0, 10),
    });
  }
  let t = 0;

  return {
    update(dt) {
      t += dt;
      for (const f of feathers) {
        const k = (t - f.delay) / f.dur;
        if (!f.landed && k >= 1) {
          f.landed = true;
          lights.add(f.x1, f.y1 - 8, 32, C[5], 0.5, 0.3);
          for (let i = 0; i < 14; i++) {
            const a = R.range(-Math.PI, 0), sp = R.range(35, 130);
            ps.spawn(i % 3 === 0 ? P.SPARK : P.EMBER, f.x1, f.y1 - 2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.3, 0.65), i % 2 ? C[5] : C[4], R.range(1.3, 2.6));
          }
          for (let i = 0; i < 3; i++) ps.spawn(P.SMOKE, f.x1 + R.range(-6, 6), f.y1 - 4, R.range(-8, 8), -R.range(10, 22), R.range(0.5, 0.8), C[1], R.range(3, 5));
        }
      }
      ps.update(dt);
      lights.update(dt);
    },

    draw(p) {
      if (t >= 1.85) return;
      const fade = 1 - clamp((t - 1.4) / 0.45, 0, 1);

      // Đôi cánh phượng vẽ bằng cung lửa mờ phía trên.
      const wing = clamp(t / 0.5, 0, 1) * fade;
      if (wing > 0.02) {
        for (let s = -1; s <= 1; s += 2) {
          for (let j = 0; j < 3; j++) {
            const rr = 46 + j * 13;
            p.arc(0, -54, rr, 2, s > 0 ? -2.25 : Math.PI + 0.25, s > 0 ? -0.35 : Math.PI + 2.15, j === 0 ? C[4] : j === 1 ? C[3] : C[2], 0.34 * wing);
            // Lông cánh: các tia ngắn tỏa dọc cung.
            for (let i = 0; i < 6; i++) {
              const a = (s > 0 ? -2.0 : Math.PI + 0.45) + i * 0.3;
              const x = Math.cos(a) * rr, y = -54 + Math.sin(a) * rr;
              const l = 9 + (i % 3) * 4;
              p.line(x, y, x + Math.cos(a + 0.35 * s) * l, y + Math.sin(a + 0.35 * s) * l - 3, j === 2 ? C[5] : C[4], 0.5 * wing);
              p.dot(x + Math.cos(a + 0.35 * s) * l, y + Math.sin(a + 0.35 * s) * l - 3, j === 2 ? C[6] : C[5], 0.7 * wing);
            }
          }
        }
        p.glow(0, -70, 60, C[4], 0.35 * wing);
        sparkle(p, 0, -88, 6 * wing + 1, C[5], WHITE, 0.8 * wing);
      }

      // Từng lông phượng rơi.
      for (const f of feathers) {
        const k = (t - f.delay) / f.dur;
        if (k < 0) continue;
        if (k <= 1) {
          const e = k * k;
          const pos = (u) => {
            const x = lerp(f.x0, f.x1, u) + Math.sin(u * Math.PI) * f.bend;
            const y = lerp(f.y0, f.y1, u * u);
            return [x, y];
          };
          const [x, y] = pos(k);
          const [xa, ya] = pos(Math.max(0, k - 0.06));
          const ang = Math.atan2(y - ya, x - xa);
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const hot = k > 0.55;
          // Đuôi lửa phía sau lông.
          for (let j = 1; j <= 8; j++) {
            const [tx, ty] = pos(Math.max(0, k - j * 0.032));
            p.glow(tx, ty, Math.max(2, 15 - j * 1.3), j < 4 ? C[5] : C[4], (0.62 - j * 0.06) * (0.5 + k));
            p.dot(tx + (f.seed % 3 - 1), ty, j < 3 ? C[6] : C[5], 0.9 - j * 0.08);
            if (j < 4) p.circle(tx, ty, 3.6 - j * 0.55, j < 2 ? C[6] : C[4], 0.7 * (1 - j * 0.16));
          }
          // Thân lông: trục dày và hai hàng lông nhánh có quầng lửa.
          const L = 19 + 5 * k;
          p.beam(x, y, x + ca * L, y + sa * L, 5.6, C[3], 0.85);
          p.beam(x, y, x + ca * L, y + sa * L, 3.4, C[4], 0.98);
          p.beam(x, y, x + ca * L * 0.82, y + sa * L * 0.82, 1.6, C[7], 0.95);
          for (let j = 1; j <= 4; j++) {
            const u = j / 5, bx = x + ca * L * u, by = y + sa * L * u;
            const bl = (7 - j) * 1.25 + 3.5;
            for (let s = -1; s <= 1; s += 2) {
              const na = ang + s * 0.95 + 0.25;
              const ex = bx + Math.cos(na) * bl, ey = by + Math.sin(na) * bl - 2.5;
              p.beam(bx, by, ex, ey, 2.8, j < 3 ? C[4] : C[3], 0.9);
              p.beam(bx, by, ex, ey, 1.3, j < 3 ? C[6] : C[5], 0.9);
              p.glow(ex, ey, 8, C[5], 0.55);
              p.circle(ex, ey, 1.6, C[7], 0.95);
            }
          }
          p.glow(x, y, 20, C[5], 0.5);
          if (hot) { p.glow(x, y, 26, C[5], 0.65); sparkle(p, x, y, 4, C[5], WHITE, 0.6); }
        } else {
          // Đóa lửa đã cắm xuống đất.
          const q = clamp(k - 1, 0, 1.6);
          const a = 1 - clamp(q / 0.85, 0, 1);
          if (a <= 0) continue;
          const grow = eo(clamp(q / 0.25, 0, 1));
          p.glow(f.x1, f.y1 - 8, 34 * grow, C[5], 0.7 * a);
          // Ngọn lửa nhỏ: ba lưỡi hình giọt đặc, có lòng sáng.
          for (let i = 0; i < 3; i++) {
            const fx = f.x1 + (i - 1) * 6.5, h = (20 + (i === 1 ? 15 : 0)) * grow * (0.82 + 0.18 * Math.sin(t * 22 + i + f.seed));
            const sway = Math.sin(t * 14 + i * 2 + f.seed) * 3.5;
            const w = i === 1 ? 8 : 5.5;
            p.poly([[fx - w, f.y1], [fx - w * 0.55 + sway * 0.5, f.y1 - h * 0.5], [fx + sway, f.y1 - h], [fx + w * 0.55 + sway * 0.5, f.y1 - h * 0.5], [fx + w, f.y1]], i === 1 ? C[5] : C[4], 0.92 * a);
            p.poly([[fx - w * 0.5, f.y1 - 1], [fx + sway * 0.6, f.y1 - h * 0.62], [fx + w * 0.5, f.y1 - 1]], C[6], 0.9 * a);
            p.beam(fx, f.y1 - 2, fx + sway, f.y1 - h * 0.66, 2, C[7], 0.85 * a);
            p.glow(fx + sway, f.y1 - h * 0.7, 12, C[5], 0.55 * a);
            p.dot(fx + sway, f.y1 - h - 2, C[3], a * 0.8);
          }
          // Vòng sóng nhiệt quanh điểm cắm.
          const rx = 8 + 26 * eo(clamp(q / 0.6, 0, 1));
          for (let i = 0; i < 40; i++) {
            const g = (i / 40) * TAU;
            const x1 = f.x1 + Math.cos(g) * rx, y1 = f.y1 + Math.sin(g) * rx * 0.34;
            const g2 = ((i + 1) / 40) * TAU;
            p.beam(x1, y1, f.x1 + Math.cos(g2) * rx, f.y1 + Math.sin(g2) * rx * 0.34, i % 3 === 0 ? 2.2 : 1.4, i % 3 === 0 ? C[6] : C[4], 0.75 * a);
          }
          if (q < 0.2) { p.circle(f.x1, f.y1 - 4, 3 * (1 - q * 4), WHITE, 1 - q * 4); sparkle(p, f.x1, f.y1 - 8, 5 * (1 - q * 4) + 1, C[5], WHITE, 0.8 * a); }
        }
      }

      ps.draw(p);
      lights.draw(p);
    },
  };
}
