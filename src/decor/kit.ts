// Набор декоратора: атласы, готовые листы, тени под бумагой, модели, касания.
import * as THREE from 'three';
import { tapBox } from '../core/taps';
import type { Ctx } from '../core/types';
import { Atlas, fuse, glossy, painter, sheetGeo, tone, type Cell } from './atlas';
import { PAGES, type Draw } from './pages';
import { drawPaper, paperGeo, type PaperOpt, type Style } from './paper';
import { hash } from './text';
export type At = readonly [number, number, number];
export interface Pose {
  at?: At;
  ry?: number;
  rx?: number;
  rz?: number;
  k?: number;
}
const DENS = 1500,
  D = Math.PI / 180,
  WHITE = new THREE.Color(1, 1, 1);
export class Kit {
  /** Непрозрачный атлас: бумаги и мелкая краска. */
  readonly sheet: Atlas;
  /** Прозрачный: тени, снежинки, надписи маркером. */
  readonly ink: Atlas;
  readonly paint: ReturnType<typeof painter>;
  /** Неподвижный декор кухни и офиса: в finish() сольётся в систему зон архитектора. */
  readonly room = new THREE.Group();
  readonly office = new THREE.Group();
  readonly inkK = new THREE.Group();
  private soft: Cell;
  private cells = new Map<string, Cell>();
  taps = 0;
  constructor(readonly ctx: Ctx) {
    this.sheet = new Atlas(ctx, 2048, false, 'decor');
    glossy(this.sheet.mat);
    this.ink = new Atlas(ctx, 1024, true, 'decorInk');
    this.paint = painter(this.sheet);
    this.soft = this.ink.cell(64, 64, g => {
      g.shadowColor = 'rgba(20,14,8,.55)';
      g.shadowBlur = 11;
      g.shadowOffsetX = 200;
      g.fillStyle = '#000';
      g.fillRect(12 - 200, 12, 40, 40);
    });
    // крупное вперёд: так листы плотнее ложатся в атлас, а двери холодильников одеваются уже после сборки
    const px = (p: (typeof PAGES)[string]) => p.h * (p.dens ?? DENS);
    for (const [id, p] of Object.entries(PAGES).sort((a, b) => px(b[1]) - px(a[1]))) this.cell(id, p.w, p.h, p.draw, this.sheet, p.dens ?? DENS);
  }
  /** Ячейка с рисунком, один раз на имя. w, h — в метрах. */
  cell(key: string, w: number, h: number, draw: Draw, atlas = this.sheet, dens = DENS) {
    let c = this.cells.get(key);
    if (!c) this.cells.set(key, (c = atlas.cell(w * dens, h * dens, draw)));
    return c;
  }
  mesh(g: THREE.BufferGeometry, gloss = 0, color = WHITE) {
    const m = new THREE.Mesh(tone(g, color, gloss), this.sheet.mat);
    m.receiveShadow = true;
    return m;
  }
  /** Готовая страница из pages.ts. */
  page(id: string, k = 1) {
    const p = PAGES[id];
    return this.mesh(paperGeo('sheet', p.w * k, p.h * k, hash(id), this.cell(id, p.w, p.h, p.draw, this.sheet, p.dens ?? DENS)));
  }
  /** Постоянная записка: как paper.make, но в общем атласе. */
  note(text: string, style: Style, o: PaperOpt & { w: number; h: number }) {
    const c = this.cell('n:' + style + text, o.w, o.h, (g, w, h) => drawPaper(g, w, h, text, style, o), this.sheet, 1700);
    return this.mesh(paperGeo(style, o.w, o.h, hash(text), c));
  }
  /** Плоская картинка w×h: рисунок draw. */
  pic(key: string, w: number, h: number, draw: Draw, gloss = 0, dens = DENS) {
    return this.mesh(sheetGeo(w, h, this.cell(key, w, h, draw, this.sheet, dens)), gloss);
  }
  /** Рисунок на прозрачном: мел, паста, маркер. */
  inkPic(key: string, w: number, h: number, draw: Draw, dens = 700) {
    return new THREE.Mesh(sheetGeo(w, h, this.cell(key, w, h, draw, this.ink, dens)), this.ink.mat);
  }
  /** Мягкая тень под листом w×h. */
  shade(w: number, h: number) {
    return new THREE.Mesh(sheetGeo(w * 1.32 + 0.008, h * 1.32 + 0.008, this.soft), this.ink.mat);
  }
  /** Повесить лист на стену: поворот стены ry, наклон rz; тень — отдельно, в прозрачный слой. */
  hang(o: THREE.Object3D, size: [number, number], at: At, p: { ry?: number; rz?: number; to?: THREE.Object3D; ink?: THREE.Object3D } = {}) {
    const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), (p.ry ?? 0) * D),
      s = this.shade(...size);
    for (const [q, up] of [[o, 0.008], [s, 0.0025]] as const) {
      q.rotation.set(0, (p.ry ?? 0) * D, (p.rz ?? 0) * D, 'YXZ');
      q.position.set(at[0], at[1], at[2]).addScaledVector(n, up);
    }
    s.position.y -= size[1] * 0.03;
    (p.to ?? this.side(at[0])).add(o);
    // тени под листами офиса издали не видны: слой чернил только в кухне
    if (p.ink ?? at[0] > -3.65) (p.ink ?? this.inkK).add(s);
    return o;
  }
  /** Модель набора decor, перекрашенная в атлас. */
  model(name: string, p: Pose = {}, to?: THREE.Object3D | null, keep?: RegExp) {
    const g = this.paint(this.ctx.assets.model(name), keep);
    this.pose(g, p);
    // весь прозрачный пластик — одним материалом с обычным стеклом
    g.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).name === 'clearPlastic') m.material = this.ctx.mats.get('glass');
    });
    if (to !== null) (to ?? this.side(g.position.x)).add(g);
    return g;
  }
  side(x: number) {
    return x < -3.65 ? this.office : this.room;
  }
  pose<T extends THREE.Object3D>(g: T, p: Pose) {
    if (p.at) g.position.set(p.at[0], p.at[1], p.at[2]);
    g.rotation.set((p.rx ?? 0) * D, (p.ry ?? 0) * D, (p.rz ?? 0) * D, 'YXZ');
    if (p.k) g.scale.setScalar(p.k);
    return g;
  }
  box(w: number, h: number, d: number, color: number, at: At, gloss = 0.1) {
    const m = this.mesh(this.flat(new THREE.BoxGeometry(w, h, d)), gloss, new THREE.Color(color));
    m.position.set(...at);
    m.castShadow = true;
    return m;
  }
  /** Все точки UV — в белый угол атласа: дальше красит цвет вершин. */
  flat(g: THREE.BufferGeometry) {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...this.sheet.white);
    return g;
  }
  /** Шутка по касанию: одна или несколько по кругу. */
  tap(id: string, label: string, say: string | string[] | (() => string), size: At, at: At, to: THREE.Object3D = this.ctx.live, onTap?: () => void) {
    const L = Array.isArray(say) ? say : [say as string];
    let n = -1;
    this.ctx.taps.add({ id: 'decor:' + id, label, obj: tapBox(to, [...size], [...at]), say: typeof say === 'function' ? say : () => L[(n = (n + 1) % L.length)], onTap });
    this.taps++;
  }
  /** Луч по уже стоящей мебели: точка и нормаль поверхности. */
  hit(from: At, dir: At, root: THREE.Object3D = this.ctx.fixed, far = 1) {
    const ray = new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...dir).normalize(), 0, far);
    root.updateWorldMatrix(true, true);
    const h = ray.intersectObject(root, true).find(q => q.object.visible && !((q.object as THREE.Mesh).material as THREE.Material).transparent);
    return h ? { p: h.point, n: h.face!.normal.clone().transformDirection(h.object.matrixWorld) } : null;
  }
  /** Слить всё неподвижное: по сетке на материал в каждой комнате. Начала совпадают с зонами архитектора, чтобы ядро склеило и тени, и общее стекло. */
  finish() {
    for (const [g, n, x] of [[this.room, 'decor', 0.5], [this.office, 'decorOffice', -6], [this.inkK, 'decorInk', 0.5]] as const) {
      const f = fuse(g, n);
      for (const m of [...f.children] as THREE.Mesh[]) {
        const mat = m.material as THREE.Material;
        m.geometry.translate(-x, 0, -0.5);
        m.position.set(x, 0, 0.5);
        m.castShadow = !mat.transparent;
        if (/^(glass|clear)/.test(mat.name)) m.renderOrder = 2;
        this.ctx.fixed.add(m);
      }
    }
  }
}
