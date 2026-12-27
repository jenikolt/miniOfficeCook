// Облако вони. Каждый клуб живёт на своём маршруте: микроволновка → место на кухне или → проём → стол офиса.
// Фронт ползёт по маршрутам, клубы за ним медленно текут дальше и сменяют друг друга, в проёме сжимаются.
import * as THREE from 'three';
import { AT, DESKS, DOOR, ROOM } from '../core/layout';
import { clamp, rng } from '../core/anim';
import type { Ctx } from '../core/types';
import { Batch, CELL } from './sprites';
export type Smell = 'fish' | 'burnt' | 'popcorn' | 'rot';
const COLORS: Record<Smell, [main: number, alt: number, glyph: number, cell: number]> = {
  fish: [0xbcc552, 0x8dad47, 0xf2f7d8, CELL.fish],
  burnt: [0x94836f, 0x716862, 0xe0672a, CELL.ember],
  popcorn: [0xf6db86, 0xecc063, 0xfff6d6, CELL.popcorn],
  rot: [0xb795cf, 0x957ab8, 0x3f2c55, CELL.fly],
};
const SRC: [number, number, number] = [AT.micro[0], 1.06, -1.86],
  /** Дальность кухни и офиса, на которой фронт доходит до .5 и до 1. */
  FAR_K = 5.2,
  FAR_O = 3.5,
  D = { x: DOOR.x, z: (DOOR.z0 + DOOR.z1) / 2 },
  K = 14;
/** Когда фронт дойдёт до точки: 0…1. */
export function reach(x: number, z: number) {
  return x > DOOR.x
    ? clamp(Math.hypot(x - SRC[0], z - SRC[2]) / FAR_K, 0, 1) * 0.5
    : 0.5 + clamp(Math.hypot(x - D.x, z - D.z) / FAR_O, 0, 1) * 0.5;
}
interface Puff {
  path: Float32Array; // K точек xyz + s фронта
  s: number;
  len: number;
  r: number;
  ph: number;
  v: number;
  spin: number;
  cell: number;
  alt: number;
  glyph: boolean;
  /** Стелется по полу: широкий и плоский. */
  low: boolean;
  rank: number;
}
export function createSmell(ctx: Ctx) {
  const q = ctx.quality.level,
    COUNT = [64, 104, 140][q],
    GLYPHS = 9,
    batch = new Batch(ctx, COUNT + GLYPHS, 'smell', [1.1, 2.6], 6),
    puffs: Puff[] = [],
    r = rng(77),
    v = new THREE.Vector3();
  const add = (pts: [number, number, number][], low: boolean, i: number, glyph = false) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'),
      path = new Float32Array(K * 4),
      list = c.getSpacedPoints(K - 1);
    let last = 0;
    list.forEach((p, k) => {
      last = Math.max(last, k ? reach(p.x, p.z) : 0);
      path.set([p.x, p.y, p.z, last], k * 4);
    });
    puffs.push({
      path,
      s: last,
      len: c.getLength(),
      r: glyph ? 0.1 + r() * 0.035 : low ? 0.46 + r() * 0.22 : 0.36 + r() * 0.26,
      ph: (i * 0.618) % 1,
      v: 0.1 + r() * 0.06,
      spin: low ? 0 : (r() - 0.5) * 0.3,
      low,
      cell: Math.floor(r() * 4),
      alt: r(),
      glyph,
      rank: ((i * 0.618 + 0.31) % 1),
    });
  };
  const j = (k: number) => (r() - 0.5) * 2 * k;
  const kitchen = (i: number, glyph = false) => {
    // дальше от источника места больше: степень держит облако гуще у источника
    const d = 0.35 + 4.6 * Math.pow((i + 0.5) / nK, 0.62),
      a = 0.12 + r() * Math.PI * 0.94,
      x = clamp(SRC[0] + Math.cos(a) * d * 1.05, -3.2, 3.1),
      z = clamp(SRC[2] + Math.sin(a) * d * 0.85, -1.55, 1.5),
      low = !glyph && i % 5 < 2,
      y = glyph ? 1.5 + r() * 0.5 : low ? 0.16 + r() * 0.14 : 0.45 + 0.95 * r() * r() + (z < -1 ? 0.45 : 0);
    add([SRC, [SRC[0] + (x - SRC[0]) * 0.3, 1.25 + j(0.15), SRC[2] + 0.35 + (z - SRC[2]) * 0.3], [x, y, z]], low, i, glyph);
  };
  const office = (i: number, glyph = false) => {
    const trunk = i % 5 < 2 && !glyph,
      low = !glyph && i % 10 < 4 && i % 2 === 0,
      desk = DESKS[i % 4].at,
      x = trunk ? D.x + 0.35 - r() * 3.2 : desk[0] + j(0.75),
      z = trunk ? D.z + j(0.3) : desk[2] + j(0.45),
      y = glyph ? 1.5 + r() * 0.3 : low ? 0.18 + r() * 0.1 : trunk ? 0.3 + r() * 0.9 : 0.82 + r() * 0.5;
    const pts: [number, number, number][] = [SRC, [-2.05 + j(0.2), 0.95 + j(0.3), -1.1 + j(0.15)], [-2.95, 0.85 + j(0.35), D.z + j(0.28)], [D.x, 0.9 + j(0.55), D.z + j(0.2)]];
    if (x < D.x - 0.7) pts.push([D.x - 0.6, 0.9 + j(0.4), D.z + j(0.28)]);
    if (x < -5.4) pts.push([-5.2, 0.8 + j(0.3), D.z + j(0.25)]);
    pts.push([x, y, z]);
    add(pts, low, i, glyph);
  };
  const nK = Math.round(COUNT * 0.52);
  for (let i = 0; i < nK; i++) kitchen(i);
  for (let i = 0; i < COUNT - nK; i++) office(i);
  for (let i = 0; i < GLYPHS; i++) (i % 2 ? office : kitchen)(i % 2 ? i : Math.floor(((i + 1) / GLYPHS) * nK), true);
  const order = puffs.map((_, i) => i),
    depth = new Float32Array(puffs.length),
    P = new Float32Array(puffs.length * 6), // x y z размер прозрачность поворот
    main = new THREE.Color(),
    alt = new THREE.Color(),
    glyphC = new THREE.Color(),
    c = [0, 0, 0];
  let power = 0,
    want = 0,
    front = 0,
    goal = 0,
    kind: Smell = 'fish',
    thin = 1,
    time = 0;
  const paint = (k: Smell) => {
    kind = k;
    main.set(COLORS[k][0]);
    alt.set(COLORS[k][1]);
    glyphC.set(COLORS[k][2]);
  };
  paint('fish');
  // для проверок: сколько клубов и насколько облако прорежено
  ctx.scene.userData.smell = () => ({ power, front, thin, n: batch.n });
  return {
    set(k: number, spread: number, what?: Smell) {
      want = clamp(k, 0, 1);
      goal = clamp(spread, 0, 1);
      if (power < 0.01) front = 0;
      if (what && what !== kind) paint(what);
    },
    at(x: number, z: number) {
      const s = reach(x, z);
      return power * (1 - THREE.MathUtils.smoothstep(s, front - 0.05, front + 0.05));
    },
    update(dt: number) {
      power += clamp(want - power, -dt * 0.4, dt * 0.55);
      // наползает не спеша, отступает быстрее
      front += clamp((goal - front) * 0.9, -dt * 0.3, dt * 0.13);
      if (power <= 0.002) {
        if (batch.n) {
          batch.begin();
          batch.end();
        }
        return;
      }
      time += dt;
      const cam = ctx.camera.position,
        dir = ctx.camera.getWorldDirection(v),
        f = 1 / Math.tan((ctx.camera.fov * Math.PI) / 360),
        aspect = ctx.camera.aspect;
      let area = 0;
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i],
          o = i * 6;
        depth[i] = -1;
        P[o + 4] = 0;
        if (p.s > front + 0.09) continue;
        // доля маршрута, до которой дошёл фронт
        let k = 1;
        const lim = front + 0.02;
        while (k < K - 1 && p.path[k * 4 + 3] < lim) k++;
        const sa = p.path[(k - 1) * 4 + 3],
          sb = p.path[k * 4 + 3],
          stop = (k - 1 + clamp((lim - sa) / Math.max(1e-4, sb - sa), 0, 1)) / (K - 1),
          life = (time * p.v + p.ph) % 1,
          u = Math.max(0, stop - ((1 - life) * 0.75) / p.len) * (K - 1),
          a = Math.min(K - 2, Math.floor(u)),
          w = u - a,
          q0 = a * 4,
          q1 = q0 + 4;
        let x = p.path[q0] + (p.path[q1] - p.path[q0]) * w,
          y = p.path[q0 + 1] + (p.path[q1 + 1] - p.path[q0 + 1]) * w,
          z = p.path[q0 + 2] + (p.path[q1 + 2] - p.path[q0 + 2]) * w;
        x += Math.sin(time * 0.43 + p.ph * 31) * 0.09;
        z += Math.cos(time * 0.37 + p.ph * 47) * 0.08;
        y += Math.sin(time * 0.71 + p.ph * 23) * 0.06;
        // проём узкий: клубы жмутся к середине и становятся меньше
        const gate = 1 - THREE.MathUtils.smoothstep(Math.abs(x - D.x), 0.1, 0.8);
        z += (D.z - z) * 0.45 * gate;
        const env = Math.pow(Math.sin(Math.PI * life), 0.55),
          head = 1 - THREE.MathUtils.smoothstep(p.s, front - 0.05, front + 0.09),
          born = Math.min(1, 0.35 + u * 0.5),
          size = p.r * env * born * (1 - 0.32 * gate) * (0.62 + 0.38 * power) * (0.4 + 0.6 * head);
        x = Math.min(x, ROOM.x1 - size * 0.7);
        z = Math.max(z, ROOM.z0 + size * 0.75);
        y = Math.max(y, size * (p.low ? 0.36 : 0.62));
        const dx = x - cam.x,
          dy = y - cam.y,
          dz = z - cam.z,
          far = dx * dir.x + dy * dir.y + dz * dir.z;
        P[o] = x;
        P[o + 1] = y;
        P[o + 2] = z;
        P[o + 3] = size;
        P[o + 4] = env * head * Math.min(1, power * 1.6) * (p.glyph ? 0.9 : 0.46 + 0.28 * power);
        P[o + 5] = p.low ? Math.sin(p.ph * 40) * 0.12 : p.ph * 6.28 + time * p.spin;
        depth[i] = far;
        if (far > 1.2 && !p.glyph) {
          const h = (size * f) / far;
          area += Math.min(1, (h * h * 0.83) / aspect);
        }
      }
      // заливка ограничена: крупный план прореживает облако, а не роняет частоту кадров
      const budget = [1.1, 1.8, 3][q];
      thin += (Math.min(1, budget / Math.max(0.01, area)) - thin) * Math.min(1, dt * 4 + 0.05);
      // почти упорядоченный список: вставками дешевле всего
      for (let i = 1; i < order.length; i++) {
        const o = order[i],
          d = depth[o];
        let k = i - 1;
        while (k >= 0 && depth[order[k]] < d) {
          order[k + 1] = order[k];
          k--;
        }
        order[k + 1] = o;
      }
      batch.begin();
      for (const i of order) {
        const p = puffs[i],
          o = i * 6;
        if (P[o + 4] <= 0) continue;
        const keep = p.glyph ? 1 : clamp((thin * 1.08 - p.rank) * 12, 0, 1);
        if (keep <= 0) continue;
        if (p.glyph) {
          c[0] = glyphC.r;
          c[1] = glyphC.g;
          c[2] = glyphC.b;
          const s = P[o + 3] * (kind === 'burnt' ? 0.62 : 1);
          batch.add(P[o], P[o + 1] + 0.12, P[o + 2] + 0.05, s, s, Math.sin(time * 0.9 + p.ph * 20) * 0.45, c, P[o + 4], COLORS[kind][3], kind === 'burnt' ? 0.45 : 0);
        } else {
          const m = p.alt;
          c[0] = main.r + (alt.r - main.r) * m;
          c[1] = main.g + (alt.g - main.g) * m;
          c[2] = main.b + (alt.b - main.b) * m;
          batch.add(P[o], P[o + 1], P[o + 2], P[o + 3] * (p.low ? 1.45 : 1.1), P[o + 3] * (p.low ? 0.72 : 1), P[o + 5], c, P[o + 4] * keep, p.cell);
        }
      }
      batch.end();
    },
  };
}
