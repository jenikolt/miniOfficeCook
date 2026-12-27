// Примитивы здания. Вершины сразу переводятся в систему зоны (кухня или офис), сетки стоят в её начале:
// ядро склеит каждую зону в одну сетку на материал, а при виде на кухню офис целиком отсекается.
//   const k = new Kit(ctx, zones.kitchen);
//   k.box('wall', [ш, в, г], [x, y, z], { r })   x, z — середина, y — низ; развёртка в метрах и без швов
//   k.at(x, y, z, ry)                            новый Kit с тем же материалом, но в повёрнутой системе
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Ctx, MatName, V3 } from '../core/types';
export type Mat = MatName | THREE.Material;
export interface Opts {
  /** Скругление кромок, м. */
  r?: number;
  cast?: boolean;
  recv?: boolean;
}
/** Начала зон: по ним ядро делит сцену на ячейки для отсечения. */
export function createZones(ctx: Ctx) {
  const zone = (name: string, x: number) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, 0, 0.5);
    ctx.fixed.add(g);
    g.updateWorldMatrix(true, false);
    return g;
  };
  return { kitchen: zone('world:kitchen', 0.5), office: zone('world:office', -6) };
}
export type Zones = ReturnType<typeof createZones>;

/** Мелочь неподвижной мебели, которой не нужен свой материал (и свой вызов отрисовки). */
const SAME: Partial<Record<MatName, MatName>> = {
  foodRed: 'plasticRed', foodPink: 'plasticRed', foodGold: 'plasticYellow', foodBrown: 'cardboard', ivory: 'laminate',
  glowAmber: 'glowGreen', glowBlue: 'glowScreen', clearPlastic: 'glass',
};
export const same = (ctx: Ctx, m: THREE.Material, extra?: Partial<Record<MatName, MatName>>) => {
  const n = m.name as MatName,
    to = extra?.[n] ?? SAME[n];
  return to ? ctx.mats.get(to) : m;
};
/** Собрать сетки узла (без подвижных потомков) по одной на материал. */
export function compact(ctx: Ctx, node: THREE.Object3D, extra?: Partial<Record<MatName, MatName>>, cast = true) {
  node.updateWorldMatrix(true, true);
  const inv = node.matrixWorld.clone().invert(),
    bins = new Map<THREE.Material, THREE.BufferGeometry[]>(),
    old: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material)) {
      const mat = same(ctx, m.material, extra);
      bins.set(mat, [...(bins.get(mat) ?? []), plain(m.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))]);
      old.push(m);
    }
    // именованный узел — чья-то ось вращения, его содержимое остаётся при нём
    for (const c of o.children) if ((c as THREE.Mesh).isMesh) walk(c);
  };
  walk(node);
  for (const m of old) if (m !== node) m.removeFromParent();
  for (const [mat, list] of bins) {
    const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mat);
    m.castShadow = cast && !mat.transparent;
    m.receiveShadow = true;
    node.add(m);
  }
}
/** Копия геометрии с одинаковым набором данных: иначе разные модели не склеить. */
function plain(g: THREE.BufferGeometry) {
  const q = g.index ? g.toNonIndexed() : g.clone(),
    n = q.attributes.position.count;
  for (const k of Object.keys(q.attributes)) {
    if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    else {
      const a = q.attributes[k],
        f = new Float32Array(n * a.itemSize);
      for (let i = 0; i < n; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
      q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
    }
  }
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return q;
}
/** Прозрачное ядро не склеивает: копим сами, по сетке на материал и зону. */
const clear = new Map<string, { zone: THREE.Group; mat: THREE.Material; geo: THREE.BufferGeometry[] }>();
function addClear(zone: THREE.Group, mat: THREE.Material, g: THREE.BufferGeometry) {
  const k = zone.name + mat.uuid,
    q = clear.get(k);
  q ? q.geo.push(plain(g)) : clear.set(k, { zone, mat, geo: [plain(g)] });
}
export function flushClear() {
  for (const { zone, mat, geo } of clear.values()) {
    const m = new THREE.Mesh(mergeGeometries(geo), mat);
    m.name = 'clear:' + mat.name;
    m.renderOrder = 2;
    zone.add(m);
  }
  clear.clear();
}

const WOOD = new Set(['wood', 'woodDark']);
/** Коробка с развёрткой в метрах; at — сдвиг развёртки, grain — длинная сторона вдоль U. */
export function boxGeo(w: number, h: number, d: number, r = 0, at: V3 = [0, 0, 0], grain = false) {
  const q = Math.min(r, w / 2.02, h / 2.02, d / 2.02),
    g = q > 0.0015 ? new RoundedBoxGeometry(w, h, d, q < 0.02 ? 1 : 2, q) : new THREE.BoxGeometry(w, h, d).toNonIndexed(),
    pos = g.attributes.position,
    uv = new Float32Array(pos.count * 2),
    side = pos.count / 6,
    s = [w, h, d];
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i) + at[0], pos.getY(i) + at[1], pos.getZ(i) + at[2]],
      f = Math.floor(i / side) >> 1;
    let a = f === 0 ? 2 : 0,
      b = f === 1 ? 2 : 1;
    if (grain && s[b] > s[a]) [a, b] = [b, a];
    uv[i * 2] = p[a];
    uv[i * 2 + 1] = p[b];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export class Kit {
  private frame: THREE.Matrix4;
  constructor(
    public ctx: Ctx,
    public zone: THREE.Group,
    private world = new THREE.Matrix4(),
  ) {
    this.frame = zone.matrixWorld.clone().invert().multiply(world);
  }
  at(x: number, y: number, z: number, ry = 0) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    return new Kit(this.ctx, this.zone, this.world.clone().multiply(m));
  }
  mat(m: Mat) {
    return typeof m === 'string' ? this.ctx.mats.get(m) : m;
  }
  geo(m: Mat, g: THREE.BufferGeometry, o: Opts = {}) {
    const mat = this.mat(m);
    if (mat.transparent) return addClear(this.zone, mat, g.applyMatrix4(this.frame));
    const q = new THREE.Mesh(g.applyMatrix4(this.frame), mat);
    q.castShadow = o.cast ?? false;
    q.receiveShadow = o.recv ?? true;
    this.zone.add(q);
  }
  box(m: Mat, [w, h, d]: V3, [x, y, z]: V3, o: Opts = {}) {
    const grain = typeof m === 'string' && WOOD.has(m);
    return this.geo(m, boxGeo(w, h, d, o.r ?? 0, [x, y + h / 2, z], grain).translate(x, y + h / 2, z), o);
  }
  /** Коробка по границам. */
  span(m: Mat, x: [number, number], y: [number, number], z: [number, number], o: Opts = {}) {
    return this.box(m, [x[1] - x[0], y[1] - y[0], z[1] - z[0]], [(x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2], o);
  }
  /** Цилиндр: начало в p, тянется в плюс по оси. */
  cyl(m: Mat, r: number, h: number, [x, y, z]: V3, o: Opts & { axis?: 'x' | 'y' | 'z'; seg?: number; top?: number } = {}) {
    const g = new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 14).translate(0, h / 2, 0);
    if (o.axis === 'x') g.rotateZ(-Math.PI / 2);
    if (o.axis === 'z') g.rotateX(Math.PI / 2);
    return this.geo(m, g.translate(x, y, z), o);
  }
  /** Неподвижная модель Blender. Узлы из keep остаются живыми и не склеиваются. */
  model(name: string, p: V3, ry = 0, o: { keep?: string[]; scale?: V3; edit?(g: THREE.BufferGeometry): void } = {}) {
    const root = this.ctx.assets.model(name),
      m = this.world.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(...p));
    m.decompose(root.position, root.quaternion, root.scale);
    if (o.scale) root.scale.set(...o.scale);
    root.position.sub(this.zone.position);
    root.name = name;
    this.zone.add(root);
    for (const n of o.keep ?? []) {
      const q = root.getObjectByName(n);
      if (!q) continue;
      q.userData.dynamic = true;
      // закрытые дверцы и так в тени корпуса: своя им не нужна
      compact(this.ctx, q, { steel: 'chrome', dark: 'chrome' }, false);
    }
    root.updateWorldMatrix(true, true);
    const inv = this.zone.matrixWorld.clone().invert(),
      flat: THREE.Mesh[] = [];
    const walk = (q: THREE.Object3D) => {
      if (q.userData.dynamic) return;
      const s = q as THREE.Mesh;
      if (s.isMesh && !Array.isArray(s.material)) flat.push(s);
      q.children.forEach(walk);
    };
    walk(root);
    for (const s of flat) {
      const g = s.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, s.matrixWorld));
      o.edit?.(g);
      const mat = same(this.ctx, s.material as THREE.Material);
      if (mat.transparent) addClear(this.zone, mat, g);
      else {
        const c = new THREE.Mesh(g, mat);
        c.castShadow = c.receiveShadow = true;
        this.zone.add(c);
      }
      if (s.children.length) {
        s.geometry = new THREE.BufferGeometry();
        s.visible = true;
        s.layers.disableAll();
      } else s.removeFromParent();
    }
    return root;
  }
}
export type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
export function canvasTex(w: number, h: number, draw: Draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d', { willReadFrequently: !srgb })!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
