// Карта проходимости: мебель по layout.ts, поиск пути по сетке и спрямление. Проходы WAYS дешевле — по ним и ходят.
import { AT, COUNTER, DESKS, DOOR, FRIDGE, OFFICE, ROOM, SPOTS, WAYS, type SpotId } from '../core/layout';
import { clamp } from '../core/anim';
export type P2 = [number, number];
const C = 0.1,
  X0 = OFFICE.x0,
  Z0 = OFFICE.z0,
  W = Math.round((ROOM.x1 - X0) / C),
  H = Math.round((ROOM.z1 - Z0) / C),
  R = 0.18;
/** 0 — занято, иначе цена шага. */
const base = new Float32Array(W * H);
/** Мебель: x, z, ширина, глубина. */
const RECTS: [number, number, number, number][] = [
  [(COUNTER.x0 + COUNTER.x1) / 2, (COUNTER.z0 + COUNTER.z1) / 2, COUNTER.x1 - COUNTER.x0, COUNTER.z1 - COUNTER.z0],
  [FRIDGE.left[0], FRIDGE.left[2], 0.72, 0.74],
  [FRIDGE.right[0], FRIDGE.right[2], 0.72, 0.74],
  [AT.table[0], AT.table[2], 1.7, 0.85],
  [AT.bin[0], AT.bin[2], 0.4, 0.4],
  [AT.printer[0], AT.printer[2], 0.6, 0.6],
  [AT.tree[0], AT.tree[2], 0.75, 0.75],
  // батарея и подоконник, перегородка по обе стороны проёма
  [3.5, -0.5, 0.3, 2.1],
  [DOOR.x, (ROOM.z0 + DOOR.z0) / 2, 0.1, DOOR.z0 - ROOM.z0],
  [DOOR.x, (ROOM.z1 + DOOR.z1) / 2, 0.1, ROOM.z1 - DOOR.z1],
  ...DESKS.map(d => [d.at[0], d.at[2], 1.2, 0.65] as [number, number, number, number]),
  // фикус, кулер, шкафы с папками, огнетушитель, складной табурет, гироскутер
  [-3.28, 1.68, 0.3, 0.3], [-3.92, -2.16, 0.36, 0.4], [-7.57, -1.85, 0.45, 0.85], [-7.57, 1.45, 0.45, 0.85], [-3.45, 0.42, 0.16, 0.16], [3.45, -2.05, 0.3, 0.4], [-7.32, 0.62, 0.3, 0.5],
  // места за столами: туда только через боковой подход
  [-4.75, -2.1, 1.0, 0.6], [-6.35, -2.1, 1.0, 0.6], [-4.75, 1.65, 1.0, 0.6], [-6.35, 1.65, 1.0, 0.6],
  ...(['seat0', 'seat1', 'seat2', 'seat3', 'seat4'] as const).map(s => [...SPOTS[s].at, 0.42, 0.44] as [number, number, number, number]),
];
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const x = X0 + (i + 0.5) * C,
      z = Z0 + (j + 0.5) * C;
    let d = Math.min(x - X0, ROOM.x1 - x, z - Z0, ROOM.z1 - z);
    for (const [a, b, w, h] of RECTS) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - a) - w / 2), Math.max(0, Math.abs(z - b) - h / 2)));
    base[j * W + i] = d < R ? 0 : d < 0.4 ? 2.2 : 1.5;
  }
for (const [a, b] of WAYS.links) {
  const p = WAYS.nodes[a],
    q = WAYS.nodes[b],
    n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05);
  for (let k = 0; k <= n; k++) {
    const c = cell(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n);
    if (base[c]) base[c] = 1;
  }
}
function cell(x: number, z: number) {
  return clamp(Math.floor((z - Z0) / C), 0, H - 1) * W + clamp(Math.floor((x - X0) / C), 0, W - 1);
}
export const free = (x: number, z: number) => x > X0 && x < ROOM.x1 && z > Z0 && z < ROOM.z1 && base[cell(x, z)] > 0;
const cx = (c: number) => X0 + ((c % W) + 0.5) * C,
  cz = (c: number) => Z0 + (Math.floor(c / W) + 0.5) * C;
/** Подход к месту сбоку: сначала сюда, потом к самому месту; обратно — теми же точками. */
export const GATE: Partial<Record<SpotId, P2[]>> = {
  desk0: [[-5.55, -1.08], [-5.55, -2.0]],
  desk1: [[-5.55, -1.08], [-5.55, -2.0]],
  desk2: [[-3.92, 0.5], [-3.92, 1.55]],
  desk3: [[-5.55, 0.5], [-5.55, 1.55]],
  seat0: [[-0.34, -0.36]],
  seat1: [[1.36, -0.36]],
  seat2: [[-0.34, 1.04]],
  seat3: [[1.36, 1.04]],
  seat4: [[1.64, -0.1]],
};
const g = new Float32Array(W * H),
  from = new Int32Array(W * H),
  extra = new Float32Array(W * H);
function nearest(x: number, z: number) {
  let best = cell(x, z),
    d = Infinity;
  if (base[best]) return best;
  for (let c = 0; c < W * H; c++) {
    if (!base[c]) continue;
    const q = (cx(c) - x) ** 2 + (cz(c) - z) ** 2;
    if (q < d) ((d = q), (best = c));
  }
  return best;
}
/** Прямая свободна и не дороже окружения. */
function clear(a: P2, b: P2) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
  for (let k = 1; k < n; k++) {
    const c = cell(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
    if (!base[c] || extra[c] > 0) return false;
  }
  return true;
}
/** Путь между свободными точками; avoid — кто стоит на дороге. Всегда что-то возвращает. */
export function route(a: P2, b: P2, avoid: P2[]): P2[] {
  extra.fill(0);
  for (const [x, z] of avoid) {
    if (Math.hypot(x - a[0], z - a[1]) < 0.3 || Math.hypot(x - b[0], z - b[1]) < 0.3) continue;
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++)
        if (i * i + j * j <= 17) {
          const u = x + i * C,
            v = z + j * C;
          if (u > X0 && u < ROOM.x1 && v > Z0 && v < ROOM.z1) extra[cell(u, v)] = 9;
        }
  }
  if (clear(a, b)) return [b];
  const s = nearest(a[0], a[1]),
    e = nearest(b[0], b[1]),
    ex = e % W,
    ez = Math.floor(e / W),
    open: number[] = [s],
    done = new Uint8Array(W * H),
    f = new Float32Array(W * H);
  g.fill(Infinity);
  g[s] = 0;
  from[s] = -1;
  while (open.length) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[m]]) m = i;
    const c = open[m];
    open[m] = open[open.length - 1];
    open.pop();
    if (done[c]) continue;
    done[c] = 1;
    if (c === e) break;
    const i = c % W,
      j = Math.floor(c / W);
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const x = i + di,
          y = j + dj;
        if ((!di && !dj) || x < 0 || y < 0 || x >= W || y >= H) continue;
        const n = y * W + x;
        if (!base[n] || (di && dj && (!base[j * W + x] || !base[y * W + i]))) continue;
        const q = g[c] + (di && dj ? 1.414 : 1) * (base[n] + extra[n]);
        if (q < g[n]) {
          g[n] = q;
          from[n] = c;
          f[n] = q + Math.hypot(x - ex, y - ez);
          open.push(n);
        }
      }
  }
  if (!done[e]) return [b];
  const raw: P2[] = [b];
  for (let c = from[e]; c >= 0 && c !== s; c = from[c]) raw.push([cx(c), cz(c)]);
  raw.reverse();
  const out: P2[] = [];
  let at = a,
    i = 0;
  while (i < raw.length) {
    let j = i;
    while (j + 1 < raw.length && clear(at, raw[j + 1])) j++;
    out.push(raw[j]);
    at = raw[j];
    i = j + 1;
  }
  return out;
}
