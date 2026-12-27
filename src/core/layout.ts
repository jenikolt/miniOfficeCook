// Карта места: размеры, позы камеры, точки людей, поверхности. Меняет только ведущий.
// Метры; +X вправо, +Y вверх, +Z к зрителю. Передней стены и потолка нет: это макет в разрезе.
export type V3 = readonly [number, number, number];
/** Кухня и соседний кусок офиса слева, между ними стеклянная перегородка с дверным проёмом. */
export const ROOM = { x0: -3.6, x1: 3.6, z0: -2.4, z1: 2.4, h: 2.8 };
export const OFFICE = { x0: -7.8, x1: -3.7, z0: -2.4, z1: 2.4, h: 2.8 };
/** Проём без двери в перегородке x = -3.65. */
export const DOOR = { x: -3.65, z0: -0.75, z1: 0.2, h: 2.1 };
/** Окно в правой стене x = 3.6 (подоконник y = .92, глубина .25, под ним батарея) и окно в задней стене офиса. */
export const WINDOW = { x: 3.6, z: -0.5, w: 1.9, y0: 0.95, y1: 2.35 };
export const OFFICE_WINDOW = { z: -2.4, x: -5.8, w: 2.6, y0: 0.95, y1: 2.35 };
export type FridgeId = 'left' | 'right';
/** Холодильники: центр основания; ширина .7, высота 1.85, глубина .68. Морозилка снизу (y .1–.56), полки выше. Петли снаружи: у левого слева, у правого справа. */
export const FRIDGE: Record<FridgeId, V3> = { left: [-2.98, 0, -2.04], right: [-2.2, 0, -2.04] };
export const SHELF_Y = [0.64, 0.92, 1.2, 1.48] as const;
export const FREEZER_Y = 0.16;
export const COLS = 3;
export const DEPTHS = 3;
/** Место предмета в холодильнике: полка 0 (низ)–3, столбец 0–2, ряд 0 (у двери)–2 (у задней стенки). wide — сколько столбцов занимает. Ячейка .19×.27×.17. */
export function slotPos(f: FridgeId, shelf: number, col: number, depth: number, wide = 1): [number, number, number] {
  const c = FRIDGE[f];
  return [c[0] + (col + (wide - 1) / 2 - 1) * 0.19, SHELF_Y[shelf], c[2] + 0.18 - depth * 0.17];
}
/** Столешница вдоль задней стены: x -1.8…2.2, глубина .62, верх y = .9. На ней слева направо: */
export const COUNTER = { x0: -1.8, x1: 2.2, z0: -2.4, z1: -1.78, y: 0.9 };
export const AT = {
  micro: [-1.4, 0.9, -2.12] as V3, // .5×.3×.38, дверца петлями слева
  sink: [-0.1, 0.9, -2.08] as V3, // чаша .52×.4, глубина .18; кран сзади
  mugs: [0.48, 0.9, -2.12] as V3, // поднос с чайными стаканами, которые никто не моет, .34×.28
  kettle: [0.95, 0.9, -2.2] as V3,
  coffee: [1.5, 0.9, -2.12] as V3, // .42×.58×.46: бункер зёрен сверху, контейнер молока сбоку
  cups: [1.92, 0.9, -2.14] as V3, // блок стаканчиков, .12×.42×.12
  cabinets: [-0.4, 1.5, -2.24] as V3, // навесные шкафы x -1.8…1.0, y 1.5…2.15, глубина .32
  board: [2.85, 1.62, -2.38] as V3, // пробковая доска 1.1×.85
  bin: [2.55, 0, -2.1] as V3, // большое мусорное ведро .4×.6×.4
  table: [0.5, 0, 0.35] as V3, // стол 1.7×.75×.85
  tree: [2.95, 0, 1.15] as V3, // ёлка высотой 1.75, радиус .5
  lamp: [0.5, 2.15, 0.35] as V3, // низ подвесной лампы над столом
  clock: [1.6, 2.25, -2.37] as V3, // стенные часы, радиус .17
  calendar: [2.85, 2.35, -2.38] as V3,
  printer: [-7.35, 0, -0.3] as V3, // напольный МФУ .55×.95×.55, лицом к +X
};
/** Дальний ряд отодвинут от окна: спинка кресла выступает на .32 за точку сидящего, подоконник доходит до z = -2.15.
 * Столы офиса 1.2×.74×.65: центр и куда лицом сидящий (градусы, 0 — к зрителю). Экран монитора между ним и проходом. */
export const DESKS: { at: V3; ry: number }[] = [
  { at: [-4.75, 0, -1.25], ry: 0 },
  { at: [-6.35, 0, -1.25], ry: 0 },
  { at: [-4.75, 0, 1.45], ry: 180 },
  { at: [-6.35, 0, 1.45], ry: 180 },
];
/** Точки, где стоят и сидят люди: место, поворот лица в градусах (0 — к зрителю +Z, 90 — к +X, 180 — к задней стене), сидит ли. */
export type SpotId =
  | 'desk0' | 'desk1' | 'desk2' | 'desk3' | 'printer' | 'aisle' | 'door'
  | 'fridgeL' | 'fridgeR' | 'micro' | 'queue1' | 'queue2' | 'sink' | 'kettle' | 'coffee' | 'board' | 'window' | 'tree' | 'center' | 'bin'
  | 'seat0' | 'seat1' | 'seat2' | 'seat3' | 'seat4'
  | 'photo0' | 'photo1' | 'photo2' | 'photo3' | 'photo4' | 'photo5' | 'photo6' | 'photo7';
export const SPOTS: Record<SpotId, { at: [number, number]; ry: number; sit?: boolean }> = {
  desk0: { at: [-4.75, -1.62], ry: 0, sit: true },
  desk1: { at: [-6.35, -1.62], ry: 0, sit: true },
  desk2: { at: [-4.75, 1.9], ry: 180, sit: true },
  desk3: { at: [-6.35, 1.9], ry: 180, sit: true },
  printer: { at: [-6.85, -0.3], ry: -90 },
  aisle: { at: [-5, -0.3], ry: 90 },
  door: { at: [-3.2, -0.3], ry: 90 },
  fridgeL: { at: [-2.9, -1.05], ry: 180 },
  fridgeR: { at: [-2.15, -1.05], ry: 180 },
  micro: { at: [-1.4, -1.42], ry: 180 },
  queue1: { at: [-1.25, -0.85], ry: 180 },
  queue2: { at: [-1.6, -0.35], ry: 170 },
  sink: { at: [-0.1, -1.42], ry: 180 },
  kettle: { at: [0.85, -1.42], ry: 180 },
  coffee: { at: [1.5, -1.42], ry: 180 },
  board: { at: [2.75, -1.55], ry: 180 },
  window: { at: [2.95, -0.55], ry: 90 },
  tree: { at: [2.3, 1.35], ry: 60 },
  center: { at: [-1.6, 0.4], ry: 20 },
  bin: { at: [2.2, -1.5], ry: 160 },
  seat0: { at: [0.1, -0.32], ry: 0, sit: true },
  seat1: { at: [0.95, -0.32], ry: 0, sit: true },
  seat2: { at: [0.1, 1.02], ry: 180, sit: true },
  seat3: { at: [0.95, 1.02], ry: 180, sit: true },
  seat4: { at: [1.62, 0.35], ry: -90, sit: true },
  photo0: { at: [-2.55, 1.35], ry: 10 },
  photo1: { at: [-2.0, 1.5], ry: 5 },
  photo2: { at: [-1.45, 1.35], ry: 0 },
  photo3: { at: [-0.9, 1.5], ry: 0 },
  photo4: { at: [-2.3, 0.85], ry: 8 },
  photo5: { at: [-1.72, 0.85], ry: 3 },
  photo6: { at: [-1.15, 0.85], ry: 0 },
  photo7: { at: [-2.95, 0.95], ry: 14 },
};
/** Проходы: люди ходят по этим отрезкам, к своей точке сворачивают от ближайшего узла. */
export const WAYS: { nodes: Record<string, [number, number]>; links: [string, string][] } = {
  nodes: { o2: [-6.35, -0.3], o1: [-4.75, -0.3], d: [-3.65, -0.28], a: [-2.7, -0.3], b: [-1.6, -0.85], c: [-0.1, -0.95], e: [1.5, -0.95], f: [2.5, -0.85], g: [2.35, 0.4], h: [-1.5, 0.45], k: [-1.0, 1.55], l: [0.5, 1.6], m: [2.2, 1.55] },
  links: [['o2', 'o1'], ['o1', 'd'], ['d', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'e'], ['e', 'f'], ['f', 'g'], ['a', 'h'], ['h', 'k'], ['k', 'l'], ['l', 'm'], ['m', 'g'], ['b', 'h']],
};
/** Поверхности для беспорядка. at — центр, u и v — оси (единичные), size — размах вдоль u и v, n — нормаль. */
export type ZoneId =
  | 'table' | 'counterL' | 'counterR' | 'floor' | 'floorFront' | 'officeFloor' | 'fridgeLDoor' | 'fridgeRDoor' | 'fridgeTop' | 'freezer'
  | 'sinkIn' | 'microIn' | 'backsplash' | 'cabinetDoors' | 'wallRight' | 'wallBack' | 'sill' | 'glass' | 'partition' | 'desk0' | 'desk1' | 'desk2' | 'desk3' | 'printerTop';
export interface Zone { at: V3; u: V3; v: V3; n: V3; size: [number, number] }
const flat = (x: number, y: number, z: number, w: number, d: number): Zone => ({ at: [x, y, z], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], size: [w, d] });
const face = (x: number, y: number, z: number, w: number, h: number): Zone => ({ at: [x, y, z], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], size: [w, h] });
export const ZONES: Record<ZoneId, Zone> = {
  table: flat(0.5, 0.75, 0.35, 1.5, 0.68),
  counterL: flat(-0.78, 0.9, -2.03, 0.55, 0.4),
  counterR: flat(0.95, 0.9, -1.93, 0.5, 0.22),
  floor: flat(0.4, 0, -0.85, 4.6, 0.75),
  floorFront: flat(-0.6, 0, 1.72, 5, 0.75),
  officeFloor: flat(-5.6, 0, 0.05, 3.2, 0.8),
  fridgeLDoor: face(-2.98, 1.2, -1.695, 0.56, 1.1),
  fridgeRDoor: face(-2.2, 1.2, -1.695, 0.56, 1.1),
  fridgeTop: flat(-2.6, 1.85, -2.04, 1.35, 0.5),
  freezer: flat(-2.2, 0.16, -2.02, 0.54, 0.4),
  sinkIn: flat(-0.1, 0.74, -2.08, 0.42, 0.3),
  microIn: flat(-1.44, 0.935, -2.1, 0.3, 0.26),
  backsplash: face(-0.2, 1.2, -2.395, 2.0, 0.44),
  cabinetDoors: face(-0.4, 1.82, -2.07, 2.6, 0.52),
  wallRight: { at: [3.595, 1.5, 1.25], u: [0, 0, -1], v: [0, 1, 0], n: [-1, 0, 0], size: [1.2, 1.1] },
  wallBack: face(1.62, 1.75, -2.395, 1.0, 0.6),
  sill: { at: [3.45, 0.92, -0.5], u: [0, 0, 1], v: [1, 0, 0], n: [0, 1, 0], size: [1.7, 0.2] },
  glass: { at: [3.57, 1.65, -0.5], u: [0, 0, -1], v: [0, 1, 0], n: [-1, 0, 0], size: [1.6, 1.1] },
  partition: { at: [-3.59, 1.3, 1.1], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], size: [1.4, 1.0] },
  desk0: flat(-4.75, 0.74, -1.1, 1.0, 0.28),
  desk1: flat(-6.35, 0.74, -1.1, 1.0, 0.28),
  desk2: flat(-4.75, 0.74, 1.3, 1.0, 0.28),
  desk3: flat(-6.35, 0.74, 1.3, 1.0, 0.28),
  printerTop: flat(-7.35, 0.95, -0.3, 0.45, 0.45),
};
/** Точка поверхности; a, b — 0…1 вдоль u и v, up — отступ по нормали. */
export function zonePos(z: ZoneId, a: number, b: number, up = 0): [number, number, number] {
  const q = ZONES[z], s = (a - 0.5) * q.size[0], t = (b - 0.5) * q.size[1];
  return [0, 1, 2].map(i => q.at[i] + q.u[i] * s + q.v[i] * t + q.n[i] * up) as [number, number, number];
}
/** Позы камеры: цель, что должно войти в кадр (w×h метров; pw — ширина для вертикального экрана), азимут, наклон, пределы вращения. */
export interface Pose { t: V3; w: number; h: number; pw?: number; az: number; el: number; lim: [number, number] }
const P = (t: V3, w: number, h: number, az = 0, el = 0.4, lim: [number, number] = [0.5, 0.3], pw?: number): Pose => ({ t, w, h, az, el, lim, pw });
export const POSES = {
  title: P([-2.0, 0.8, 0], 13.9, 6.4, -0.28, 0.5, [0.6, 0.35], 9),
  home: P([-2.05, 0.7, 0], 13.8, 5.8, -0.12, 0.5, [0.75, 0.45], 8.4),
  kitchen: P([-0.1, 1.0, -0.45], 7.7, 4.05, 0, 0.42, [0.7, 0.45], 5.4),
  office: P([-5.6, 0.95, 0], 4.9, 3.4, -0.1, 0.5, [0.6, 0.4], 4.2),
  fridges: P([-2.59, 1.0, -1.8], 2.4, 2.2, 0, 0.16, [0.5, 0.25], 1.9),
  fridgeL: P([-2.98, 1.18, -1.9], 0.95, 1.32, 0, 0.12, [0.35, 0.3], 0.78),
  fridgeR: P([-2.2, 1.18, -1.9], 0.95, 1.32, 0, 0.12, [0.35, 0.3], 0.78),
  freezer: P([-2.2, 0.4, -1.8], 1.0, 0.8, 0, 0.34, [0.35, 0.25], 0.8),
  micro: P([-1.4, 1.05, -2.0], 1.05, 0.66, 0.04, 0.22, [0.5, 0.3], 0.7),
  sink: P([-0.1, 0.98, -2.0], 1.5, 0.95, 0, 0.62, [0.5, 0.4], 0.9),
  coffee: P([1.6, 1.2, -2.0], 1.25, 0.95, 0.05, 0.2, [0.5, 0.3], 0.85),
  counter: P([0.2, 1.2, -2.0], 4.2, 1.7, 0, 0.3, [0.5, 0.35], 2.6),
  table: P([0.5, 0.8, 0.35], 2.4, 1.5, 0, 0.6, [0.9, 0.5], 1.8),
  board: P([2.85, 1.68, -2.3], 1.5, 1.2, 0, 0.05, [0.4, 0.25], 1.15),
  window: P([3.1, 1.3, 0.1], 3.0, 2.3, -0.75, 0.25, [0.4, 0.3], 2.2),
  wall: P([1.65, 1.7, -2.3], 1.9, 1.3, 0, 0.1, [0.4, 0.25], 1.2),
  partition: P([-3.5, 1.2, 1.0], 2.4, 1.9, 0.85, 0.2, [0.4, 0.25], 2.0),
  floor: P([0.2, 0.1, 0.25], 6.5, 3.65, 0, 0.85, [0.7, 0.4], 4.4),
  photo: P([-1.75, 1.0, 1.1], 3.3, 2.2, 0.05, 0.1, [0.3, 0.2], 2.7),
} satisfies Record<string, Pose>;
export type PoseId = keyof typeof POSES;
