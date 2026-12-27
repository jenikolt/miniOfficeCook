// ctx.fx: вонь, брызги, пар, вода в раковине. Все летучие эффекты — две пачки спрайтов, то есть два вызова отрисовки.
import * as THREE from 'three';
import { AT, COUNTER, DESKS, DOOR } from '../core/layout';
import { clamp, damp } from '../core/anim';
import type { Burst, Ctx, V3 } from '../core/types';
import { createSink } from './sink';
import { createSmell } from './smell';
import { Batch, CELL, light } from './sprites';
interface Spec {
  cell: number;
  n: number;
  size: [number, number];
  /** Разлёт в стороны, вверх, тяжесть, торможение. */
  out: number;
  up: number;
  grav: number;
  drag: number;
  life: number;
  colors: number[];
  spin: number;
  grow?: number;
  glow?: number;
  alpha?: number;
  /** Кувыркается: лист сжимается по ширине. */
  flip?: boolean;
}
const SPEC: Record<Burst, Spec> = {
  crumbs: { cell: CELL.crumb, n: 14, size: [0.007, 0.017], out: 0.55, up: 0.9, grav: 5, drag: 0.6, life: 0.9, colors: [0xd9a55c, 0xb97a38, 0xf0d29a], spin: 9 },
  drops: { cell: CELL.drop, n: 10, size: [0.008, 0.016], out: 0.5, up: 1, grav: 5.5, drag: 0.3, life: 0.7, colors: [0xbfe3f2, 0x9ed0e8], spin: 0, alpha: 0.85 },
  foam: { cell: CELL.bubble, n: 12, size: [0.012, 0.034], out: 0.22, up: 0.32, grav: -0.12, drag: 1.4, life: 1.6, colors: [0xffffff, 0xe4f4ff, 0xf6e9ff], spin: 0.6, alpha: 0.9 },
  dust: { cell: CELL.puff, n: 8, size: [0.05, 0.09], out: 0.3, up: 0.22, grav: 0, drag: 1.8, life: 1.1, colors: [0xcfc8ba, 0xb9b2a4], spin: 0.8, grow: 1.7, alpha: 0.42 },
  spark: { cell: CELL.spark, n: 9, size: [0.022, 0.05], out: 0.42, up: 0.5, grav: 0.3, drag: 1.5, life: 0.8, colors: [0xffd77a, 0xfff0c0, 0xffb648], spin: 2.5, glow: 1 },
  confetti: { cell: CELL.confetti, n: 34, size: [0.014, 0.024], out: 0.95, up: 2.3, grav: 2, drag: 1.5, life: 2.6, colors: [0xe03a30, 0xf2bf3c, 0x3c8ad0, 0x4fae62, 0xef7fa6, 0xffffff], spin: 7, flip: true },
  smoke: { cell: CELL.puff, n: 9, size: [0.07, 0.13], out: 0.26, up: 0.6, grav: -0.25, drag: 1.2, life: 1.9, colors: [0x8d8883, 0x6f6a66], spin: 0.7, grow: 2.2, alpha: 0.55 },
  hearts: { cell: CELL.heart, n: 6, size: [0.028, 0.05], out: 0.22, up: 0.55, grav: -0.15, drag: 1.1, life: 1.6, colors: [0xe23a4c, 0xf27c93], spin: 0.5 },
  stars: { cell: CELL.star, n: 9, size: [0.026, 0.05], out: 0.6, up: 0.9, grav: 0.8, drag: 1.4, life: 1.3, colors: [0xffc93a, 0xffe07a], spin: 3, glow: 0.35 },
  splash: { cell: CELL.drop, n: 20, size: [0.01, 0.026], out: 0.85, up: 1.7, grav: 6, drag: 0.3, life: 0.85, colors: [0xcfeaf5, 0x9ed0e8, 0xffffff], spin: 0, alpha: 0.85 },
  paper: { cell: CELL.paper, n: 7, size: [0.03, 0.05], out: 0.5, up: 1, grav: 1.1, drag: 2.2, life: 2, colors: [0xffffff, 0xf4efe0, 0xffe27a], spin: 2, flip: true },
};
/** На что падают крошки: стол, столешница, рабочий стол или пол. */
function ground(x: number, z: number) {
  const [tx, , tz] = AT.table;
  if (Math.abs(x - tx) < 0.84 && Math.abs(z - tz) < 0.42) return 0.762;
  if (x > COUNTER.x0 && x < COUNTER.x1 && z < COUNTER.z1) return Math.abs(x - AT.sink[0]) < 0.25 && Math.abs(z - AT.sink[2]) < 0.19 ? 0.74 : 0.912;
  if (x < DOOR.x) for (const q of DESKS) if (Math.abs(x - q.at[0]) < 0.6 && Math.abs(z - q.at[2]) < 0.32) return 0.752;
  return 0.012;
}
const MAX = 170,
  F = 14; // x y z vx vy vz возраст срок размер поворот вращение r g b
export function createFx(ctx: Ctx) {
  const smell = createSmell(ctx),
    sink = createSink(ctx),
    batch = new Batch(ctx, MAX + 60, 'air', [0.25, 0.5], 7),
    L = light(),
    d = new Float32Array(MAX * F),
    spec: (Spec | null)[] = Array(MAX).fill(null),
    col = new THREE.Color(),
    c = [0, 0, 0],
    steams = new Map<string, { x: number; y: number; z: number; k: number; want: number; seed: number }>(),
    STEAM = [0.93, 0.98, 1.05],
    day = new THREE.Color(1.02, 1.02, 1.0),
    dayDim = new THREE.Color(0.86, 0.92, 1.0),
    night = new THREE.Color(0.46, 0.41, 0.36),
    nightDim = new THREE.Color(0.17, 0.23, 0.4),
    xyz = (p: THREE.Vector3 | V3): V3 => ('isVector3' in p ? [p.x, p.y, p.z] : p);
  let next = 0,
    alive = 0;
  ctx.fx = {
    smell: (k, spread, kind) => smell.set(k, spread, kind),
    smellAt: (x, z) => smell.at(x, z),
    burst(kind, at, n, color) {
      const s = SPEC[kind],
        [x, y, z] = xyz(at),
        r = Math.random,
        count = Math.min(60, Math.round((n ?? s.n) * (ctx.quality.level ? 1 : 0.7)));
      for (let i = 0; i < count; i++) {
        const o = (next = (next + 1) % MAX) * F,
          a = r() * Math.PI * 2,
          q = s.out * (0.35 + 0.65 * r());
        spec[next] = s;
        col.set(color ?? s.colors[Math.floor(r() * s.colors.length)]);
        if (color !== undefined) col.multiplyScalar(0.85 + r() * 0.25);
        d.set([x, y, z, Math.cos(a) * q, s.up * (0.45 + 0.55 * r()), Math.sin(a) * q, 0, s.life * (0.7 + 0.5 * r()), s.size[0] + (s.size[1] - s.size[0]) * r(), s.spin ? r() * 6.28 : 0, (r() - 0.5) * 2 * s.spin, col.r, col.g, col.b], o);
      }
      alive = Math.max(alive, 1);
    },
    steam(id, at, k) {
      const [x, y, z] = xyz(at),
        q = steams.get(id);
      if (q) Object.assign(q, { x, y, z, want: clamp(k, 0, 1) });
      else if (k > 0) steams.set(id, { x, y, z, k: 0, want: clamp(k, 0, 1), seed: (steams.size * 0.37) % 1 });
    },
    sink: sink.set,
  };
  return (dt: number, t: number) => {
    const m = ctx.env.mood * (1 - ctx.env.dawn * 0.6);
    L.uLit.value.lerpColors(day, night, m);
    L.uDim.value.lerpColors(dayDim, nightDim, m);
    smell.update(dt);
    sink.update(dt, t);
    if (!alive && !steams.size) {
      if (batch.n) {
        batch.begin();
        batch.end();
      }
      return;
    }
    batch.begin();
    alive = 0;
    for (let i = 0; i < MAX; i++) {
      const s = spec[i];
      if (!s) continue;
      const o = i * F,
        age = (d[o + 6] += dt),
        k = age / d[o + 7];
      if (k >= 1) {
        spec[i] = null;
        continue;
      }
      alive++;
      const slow = Math.exp(-s.drag * dt);
      d[o + 3] *= slow;
      d[o + 5] *= slow;
      d[o + 4] = d[o + 4] * slow - s.grav * dt;
      d[o] += d[o + 3] * dt;
      d[o + 1] += d[o + 4] * dt;
      d[o + 2] += d[o + 5] * dt;
      const g = ground(d[o], d[o + 2]);
      if (d[o + 1] < g && d[o + 1] > g - 0.12 && d[o + 4] < 0) {
        d[o + 1] = g;
        d[o + 3] = d[o + 4] = d[o + 5] = d[o + 10] = 0;
      }
      d[o + 9] += d[o + 10] * dt;
      const size = d[o + 8] * (1 + (s.grow ?? 0) * k) * Math.min(1, age * 14);
      c[0] = d[o + 11];
      c[1] = d[o + 12];
      c[2] = d[o + 13];
      batch.add(d[o], d[o + 1], d[o + 2], s.flip ? size * (0.25 + 0.75 * Math.abs(Math.cos(age * 6 + i))) : size, size, d[o + 9], c, (s.alpha ?? 1) * Math.min(1, (1 - k) * (s.grow ? 1.4 : 4)), s.cell === CELL.puff ? i % 4 : s.cell, s.glow ?? 0);
    }
    for (const [id, q] of steams) {
      q.k = damp(q.k, q.want, 3, dt);
      if (q.want === 0 && q.k < 0.02) {
        steams.delete(id);
        continue;
      }
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.42 + i / 6 + q.seed) % 1,
          w = Math.sin(t * 1.3 + i * 2 + q.seed * 9) * 0.025 * k;
        batch.add(q.x + w, q.y + k * (0.16 + 0.16 * q.k), q.z + w * 0.5, 0.024 + 0.066 * k, 0.03 + 0.085 * k, i * 1.7 + t * 0.3, STEAM, q.k * 0.62 * Math.sin(Math.PI * Math.sqrt(k)), i % 4);
      }
    }
    batch.end();
  };
}
