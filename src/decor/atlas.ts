// Общий атлас: все постоянные бумажки и вся мелкая краска одним материалом. Цвет — в вершинах, блеск — в их альфе.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Ctx } from '../core/types';
import type { G } from './text';
export interface Cell {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}
/** Непрозрачное (sheet) или чернила и мягкие тени (ink: с прозрачностью). */
export class Atlas {
  readonly g: G;
  readonly tex: THREE.CanvasTexture;
  readonly mat: THREE.MeshStandardMaterial;
  readonly white: [number, number];
  /** Полки атласа: новый лист встаёт на самую подходящую по высоте. */
  private rows: { x: number; y: number; h: number }[] = [{ x: 12, y: 0, h: 64 }];
  private canvas = document.createElement('canvas');
  constructor(
    ctx: Ctx,
    readonly size: number,
    readonly ink: boolean,
    name: string,
  ) {
    this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d')!;
    if (!ink) {
      this.g.fillStyle = '#fff';
      this.g.fillRect(0, 0, size, size);
    }
    this.white = [4 / size, 1 - 4 / size];
    this.tex = canvasTexture(this.canvas, ctx);
    this.mat = paperMaterial(name, this.tex, ink);
    this.mat.vertexColors = !ink;
  }
  /** Место w×h пикселей; draw рисует в своих координатах. */
  cell(w: number, h: number, draw: (g: G, w: number, h: number) => void): Cell {
    const pad = 4,
      s = this.size;
    w = Math.ceil(w);
    h = Math.ceil(h);
    const H = h + pad,
      W = w + pad,
      last = this.rows[this.rows.length - 1],
      end = last.y + last.h;
    let row = this.rows.filter(r => r.h >= H && r.h < H * 1.35 && r.x + W <= s).sort((p, q) => p.h - q.h)[0];
    if (!row && end + H <= s) this.rows.push((row = { x: 0, y: end, h: H }));
    row ??= this.rows.filter(r => r.h >= H && r.x + W <= s).sort((p, q) => p.h - q.h)[0];
    if (!row) {
      console.warn('Атлас декора полон', this.mat.name, w, h);
      return { u0: 0, v0: 1, u1: 0.001, v1: 0.999 };
    }
    const x = row.x + pad / 2,
      y = row.y + pad / 2,
      g = this.g;
    g.save();
    g.beginPath();
    g.rect(x - pad / 2, y - pad / 2, w + pad, h + pad);
    g.clip();
    g.translate(x, y);
    draw(g, w, h);
    g.restore();
    row.x += W;
    this.tex.needsUpdate = true;
    return { u0: x / s, v0: 1 - (y + h) / s, u1: (x + w) / s, v1: 1 - y / s };
  }
  get used() {
    const r = this.rows[this.rows.length - 1];
    return (r.y + r.h) / this.size;
  }
}
export function canvasTexture(c: HTMLCanvasElement, ctx: Ctx) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ctx.quality.mobile ? 4 : 8;
  return t;
}
/** Альфа цвета вершины — глянец: 0 матовая бумага, 1 эмаль. */
export function paperMaterial(name: string, map: THREE.Texture, ink: boolean) {
  const m = new THREE.MeshStandardMaterial({ name, map, roughness: 0.82, metalness: 0 });
  if (ink) Object.assign(m, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  return m;
}
export function glossy(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\nroughnessFactor = mix( roughnessFactor, 0.24, vColor.a );\n#endif',
    );
  };
  m.customProgramCacheKey = () => 'decor-gloss';
  return m;
}
/** Лист w×h лицом к +Z, центр в нуле. curl — загиб свободного края (доля высоты), sway — волна. */
export function sheetGeo(w: number, h: number, cell: Cell | null, o: { curl?: number; sway?: number; corner?: number; nx?: number; ny?: number; torn?: number; seed?: number } = {}) {
  const curl = o.curl ?? 0,
    sway = o.sway ?? 0,
    corner = o.corner ?? 0,
    bent = curl || sway || corner,
    g = new THREE.PlaneGeometry(w, h, o.nx ?? (bent ? 4 : 1), o.ny ?? (bent ? 5 : 1)),
    p = g.attributes.position as THREE.BufferAttribute,
    uv = g.attributes.uv as THREE.BufferAttribute,
    c = cell ?? { u0: 0, v0: 0, u1: 1, v1: 1 },
    ph = (o.seed ?? 1) * 2.4;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i),
      t = 1 - v,
      e = Math.abs(u - 0.5) * 2,
      side = Math.sin(ph) > 0 ? u : 1 - u;
    p.setZ(i, h * (curl * t * t + corner * Math.pow(t, 4) * side * side * side) + sway * Math.sin(u * 5 + ph) * (0.3 + t) + 0.0004 * e);
    if (o.torn) {
      if (u === 0 || u === 1) p.setX(i, p.getX(i) + Math.sin(i * 12.9 + ph) * o.torn * w * (u ? 1 : -1));
      if (v === 0) p.setY(i, p.getY(i) + Math.sin(i * 7.7 + ph) * o.torn * h);
    }
    uv.setXY(i, c.u0 + (c.u1 - c.u0) * u, c.v0 + (c.v1 - c.v0) * v);
  }
  if (bent) g.computeVertexNormals();
  return g;
}
export function tone(g: THREE.BufferGeometry, color: THREE.Color, gloss: number) {
  const n = g.attributes.position.count,
    a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([color.r, color.g, color.b, gloss], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(a, 4));
  return g;
}
const GLOSS = /^(plastic|ceramic|glow|ball|choc|leather|fridgeRed|white$|chrome|steel|inox|brass|foil|tinsel)/;
/** Живой блеск, прозрачность и свет остаются на своих материалах; матовое и мелкое переходит в атлас. */
export function painter(atlas: Atlas) {
  const white: [number, number] = atlas.white;
  /** Перекрасить группу в материал атласа: дальше всё склеится в один вызов. keep — имена материалов, которые оставить. */
  return function paint<T extends THREE.Object3D>(root: T, keep: RegExp = /^(glass$|clearPlastic|liquid|glow)/): T {
    root.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material) || m.material === atlas.mat || (m as any).isInstancedMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (keep.test(mat.name)) return;
      const g = m.geometry.clone(),
        n = g.attributes.position.count,
        uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) uv.set(white, i * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      m.geometry = tone(g, mat.color, GLOSS.test(mat.name) ? 0.75 : 0.1);
      m.material = atlas.mat;
    });
    return root;
  };
}
/** Слить все сетки группы в как можно меньше: по одной на материал, в координатах группы. */
export function fuse(root: THREE.Object3D, name: string) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    bins = new Map<THREE.Material, THREE.BufferGeometry[]>(),
    out = new THREE.Group();
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible || Array.isArray(m.material)) return;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    const keep = ['position', 'normal', 'uv', ...(m.material.vertexColors ? ['color'] : [])];
    for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k);
    // вершины из GLB могут быть сжаты: приводим к обычным числам
    for (const k of keep) {
      const a = g.attributes[k] as THREE.BufferAttribute;
      if (!a) {
        g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        continue;
      }
      if ((a as any).isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) {
        const f = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
        g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
      }
    }
    g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    const b = bins.get(m.material);
    b ? b.push(g) : bins.set(m.material, [g]);
  });
  for (const [mat, list] of bins) {
    const g = mergeGeometries(list);
    if (!g) {
      console.warn('Декор: не слилось', name, mat.name);
      continue;
    }
    list.forEach(q => q.dispose());
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.receiveShadow = true;
    out.add(m);
  }
  out.name = name;
  return out;
}
