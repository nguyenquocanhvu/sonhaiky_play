// Hiệu ứng tự viết cho Sơn Hải Ký, dùng core của pixelfx (MIT).
// Huyền Vũ Hải Triều: một đợt sóng lớn cuộn tới, trên đỉnh sóng hiện mai rùa – rắn thần và bọt nước.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, TAU, WHITE } from 'pixelfx';

export const meta = {
  name: 'Huyền Vũ Hải Triều',
  desc: 'Sóng lớn dựng thành vòm, mai Huyền Vũ lấp lánh trên đỉnh, bọt nước và sương bay về phía trước.',
  tags: ['thuy', 'ultimate', 'wave', 'custom'],
  size: [230, 140],
  origin: [82, 116],
  duration: 1.7,
  loop: false,
  fps: 30,
  bg: 'ground',
  options: {
    palette: ['#0a1c3a', '#123a66', '#1f6b9c', '#3fa6d4', '#7fdcf7', '#c9f6ff', '#ffffff', '#f0d18a'],
    seed: 11,
  },
};

const eo = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

export function create(o) {
  const C = fit(o.palette, 8);
  const R = new Rng(o.seed);
  const ps = new Particles({ rng: R, ground: () => 0, sparks: [C[6], C[5], C[4], C[3]], haze: C[4] });
  const lights = new Lights();
  let t = 0, s1 = false, s2 = false, s3 = false;

  const spray = (n, power, fx, fy) => {
    for (let i = 0; i < n; i++) {
      const a = R.range(-1.9, -0.5), sp = R.range(45, 150) * power;
      ps.spawn(i % 3 === 0 ? P.SPARK : P.MOTE, fx + R.range(-18, 24), fy - R.range(0, 16), Math.cos(a) * sp + 36, Math.sin(a) * sp * 0.9, R.range(0.35, 0.8), i % 3 ? C[5] : C[6], R.range(1.5, 2.8));
    }
  };

  return {
    update(dt) {
      t += dt;
      const grow = eo(clamp(t / 0.5, 0, 1));
      const travel = eo(clamp(t / 0.95, 0, 1));
      const front = 10 + 92 * travel;
      const top = (u) => {
        const arch = Math.pow(Math.sin(clamp(u, 0, 1) * Math.PI), 1.2);
        const curl = Math.pow(Math.max(0, u - 0.7) / 0.3, 2) * 18;
        return -72 * grow * arch - curl * grow;
      };
      if (!s1 && t >= 0.14) { s1 = true; lights.add(front - 62, -36, 42, C[4], 0.42, 0.5); spray(12, 0.9, front - 62, top(0.45)); }
      if (!s2 && t >= 0.4) { s2 = true; lights.add(front - 30, -44, 48, C[5], 0.5, 0.5); spray(16, 1.15, front - 32, top(0.7)); }
      if (!s3 && t >= 0.7) { s3 = true; lights.add(front - 2, -22, 34, C[3], 0.36, 0.45); spray(10, 0.8, front - 4, top(0.9)); }
      ps.update(dt);
      lights.update(dt);
    },

    draw(p) {
      if (t >= 1.7) return;
      const grow = eo(clamp(t / 0.5, 0, 1));
      const travel = eo(clamp(t / 0.95, 0, 1));
      const fade = 1 - clamp((t - 1.05) / 0.65, 0, 1);
      const front = 10 + 92 * travel;
      const W = 90;
      const H = 72 * grow * (0.58 + 0.42 * fade);
      const top = (u) => {
        const arch = Math.pow(Math.sin(clamp(u, 0, 1) * Math.PI), 1.2);
        const curl = Math.pow(Math.max(0, u - 0.7) / 0.3, 2) * 18;
        return -H * arch - curl * grow;
      };
      const pt = (u) => [front - W * (1 - u), top(u)];

      // Ánh nước và bóng dưới mặt đất.
      const cxw = front - 42;
      p.ellipse(cxw, 2, 74, 12, C[1], 0.34 * fade);
      p.glow(cxw, -10, 64, C[3], 0.3 * fade);

      // Thân sóng: khối đặc ba lớp xếp chồng.
      const outer = [[front - W, 4]];
      for (let i = 0; i <= 30; i++) outer.push(pt(i / 30));
      outer.push([front + 10, 6]);
      p.poly(outer, C[2], 0.78 * fade);
      const mid = [[front - W * 0.88, 4]];
      for (let i = 0; i <= 24; i++) { const u = 0.08 + (i / 24) * 0.8; mid.push([front - W * (1 - u), top(u) * 0.74 + 5]); }
      mid.push([front - W * 0.08, 4]);
      p.poly(mid, C[3], 0.82 * fade);
      const inner = [[front - W * 0.7, 4]];
      for (let i = 0; i <= 18; i++) { const u = 0.2 + (i / 18) * 0.56; inner.push([front - W * (1 - u), top(u) * 0.46 + 7]); }
      inner.push([front - W * 0.16, 4]);
      p.poly(inner, C[4], 0.72 * fade);

      // Đường viền sáng dọc sống sóng và chân sóng.
      for (let i = 1; i <= 26; i++) {
        const u0 = (i - 1) / 26, u1 = i / 26;
        const [x0, y0] = pt(u0), [x1, y1] = pt(u1);
        const hot = u1 > 0.34;
        p.beam(x0, y0, x1, y1, hot ? 4.2 : 2.2, hot ? C[5] : C[4], (hot ? 0.85 : 0.55) * fade);
        p.beam(x0, y0 + 2, x1, y1 + 2, 1.5, C[6], 0.8 * fade);
        if (i <= 18) p.beam(x0, top(u0) * 0.74 + 4, x1, top(u1) * 0.74 + 4, 2.4, C[4], 0.6 * fade);
      }
      p.beam(front - W, 4, front + 8, 5, 3.4, C[1], 0.55 * fade);

      // Đầu sóng cuộn và bọt trắng.
      const [cx0, cy0] = pt(0.95);
      p.glow(cx0, cy0 + 6, 24, C[5], 0.45 * fade);
      for (let i = 0; i < 18; i++) {
        const a = -2.4 + i * 0.14 + Math.sin(t * 8 + i) * 0.08;
        const rr = 7 + (i % 4) * 3.4;
        const x = cx0 + 2 + Math.cos(a) * rr, y = cy0 + 10 + Math.sin(a) * rr * 0.85;
        p.circle(x, y, 1.6 + (i % 3) * 0.7, i % 3 === 0 ? WHITE : C[5], (0.65 + 0.3 * Math.sin(t * 10 + i)) * fade);
        if (i % 4 === 0) p.glow(x, y, 8, C[5], 0.4 * fade);
      }
      for (let i = 0; i < 24; i++) {
        const u = (i + 0.5) / 24, [x, y] = pt(u);
        const arch = Math.pow(Math.sin(u * Math.PI), 1.2);
        if (arch < 0.16) continue;
        p.circle(x + Math.sin(t * 7 + i) * 2, y - 3 - (i % 3) * 2, 1.7 + (i % 2), i % 2 ? C[6] : C[5], 0.88 * fade);
      }

      // Mai Huyền Vũ hiện trên đỉnh sóng: lục giác vàng xoay chậm.
      if (t > 0.2 && t < 1.3) {
        const a = clamp((t - 0.2) / 0.25, 0, 1) * fade;
        const [hx, hy] = pt(0.72);
        const cx = hx, cy = hy - 22, rr = 17;
        p.glow(cx, cy, 32, C[4], 0.5 * a);
        for (let i = 0; i < 6; i++) {
          const g1 = t * 0.9 + (i / 6) * TAU, g2 = t * 0.9 + ((i + 1) / 6) * TAU;
          const x1 = cx + Math.cos(g1) * rr, y1 = cy + Math.sin(g1) * rr * 0.82;
          const x2 = cx + Math.cos(g2) * rr, y2 = cy + Math.sin(g2) * rr * 0.82;
          p.beam(x1, y1, x2, y2, 2.6, C[7], a);
          p.beam(cx, cy, x1, y1, 1.6, C[7], a * 0.65);
          p.circle(x1, y1, 2.4, WHITE, a);
          p.glow(x1, y1, 9, C[7], 0.5 * a);
        }
        p.circle(cx, cy, 3.4, C[7], a);
        p.px(cx, cy, WHITE);
        sparkle(p, cx + 14, cy - 14, 5, C[5], WHITE, 0.85 * a);
        sparkle(p, cx - 16, cy + 8, 4, C[7], WHITE, 0.7 * a);
      }

      ps.draw(p);
      lights.draw(p);
    },
  };
}
