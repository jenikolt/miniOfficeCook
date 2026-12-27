// Склейка деталей разных материалов в одну сетку: цвет, блеск и свечение лежат в вершинах. Фигурка — скелет с жёсткой
// привязкой: один вызов отрисовки на человека. Настроение красит кожу лица через свои числа у каждого.
import * as THREE from 'three';
import type { Ctx, MatName } from '../core/types';
export const dyn = <T extends THREE.Object3D>(o: T): T => {
  o.userData.dynamic = true;
  return o;
};
export interface FaceU {
  /** Оттенок лица и его сила. */
  uTint: { value: THREE.Vector4 };
  /** Румянец 0..1. */
  uCheek: { value: number };
}
function material(name: string, face?: FaceU) {
  const m = new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = p => {
    if (face) Object.assign(p.uniforms, face);
    p.vertexShader = p.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRM; varying vec4 vRM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;');
    p.fragmentShader = p.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vRM;${face ? '\nuniform vec4 uTint; uniform float uCheek;' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${face ? `float sk = step(.2, vRM.w);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.2,.17), smoothstep(.45,1.,vRM.w) * uCheek);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint.rgb, uTint.a * sk);` : ''}
        // ворс и мягкая кожа: светлее к краю силуэта
        float rimK = 1. - abs(dot(normal, normalize(vViewPosition)));
        diffuseColor.rgb *= 1. + .55 * rimK * rimK * rimK * vRM.x;`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vRM.z * 3.;');
  };
  m.customProgramCacheKey = () => 'moc-mix' + (face ? '-face' : '');
  return m;
}
let rigidMat: THREE.MeshStandardMaterial | null = null;
/** Общий материал жёстких склеек (техника, реквизит). */
export const mix = () => (rigidMat ??= material('entity-mix'));
export const faceMat = (u: FaceU) => material('people-mix', u);
/** Блеск по имени материала там, где библиотечный не годится фигуркам. */
const ROUGH: [RegExp, number][] = [
  [/^skin/, 0.58],
  [/^hair/, 0.52],
  [/^(knit|fur|santa|denim|robe|dress|foodOrange|cork)/, 0.92],
  [/^(suit|shirt|ivory|plasticBlue|foodPink|black)$/, 0.78],
  [/^leather|^choc$/, 0.45],
];
export interface Piece {
  geo: THREE.BufferGeometry;
  mat: THREE.MeshStandardMaterial;
  mx: THREE.Matrix4;
  bone: number;
  color?: THREE.Color;
  /** Лицо: отметить кожу и щёки. */
  face?: (x: number, y: number, z: number) => number;
  /** Глянец глаз. */
  wet?: boolean;
}
const V = new THREE.Vector3();
/** Собрать куски в одну геометрию (индексы сохраняются). */
export function merge(list: Piece[], bones: boolean) {
  let n = 0,
    ni = 0;
  for (const p of list) {
    n += p.geo.attributes.position.count;
    ni += p.geo.index?.count ?? p.geo.attributes.position.count;
  }
  const pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    col = new Float32Array(n * 3),
    rm = new Uint8Array(n * 4),
    si = new Uint8Array(bones ? n * 4 : 0),
    sw = new Uint8Array(bones ? n * 4 : 0),
    idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0,
    q = 0;
  const N = new THREE.Matrix3();
  for (const p of list) {
    const P = p.geo.attributes.position,
      M = p.geo.attributes.normal,
      name = p.mat.name,
      lit = name.startsWith('glow'),
      c = p.color ?? (lit ? p.mat.emissive.clone() : p.mat.color.clone().multiplyScalar(p.mat.map ? 0.75 : 1)),
      rough = p.wet ? 0.12 : p.face !== undefined || bones ? (ROUGH.find(r => r[0].test(name))?.[1] ?? p.mat.roughness) : p.mat.roughness;
    N.getNormalMatrix(p.mx);
    const flip = p.mx.determinant() < 0;
    for (let i = 0; i < P.count; i++, v++) {
      V.fromBufferAttribute(P, i).applyMatrix4(p.mx).toArray(pos, v * 3);
      const w = p.face && name.startsWith('skin') ? p.face(V.x, V.y, V.z) : 0;
      V.fromBufferAttribute(M, i).applyMatrix3(N).normalize().toArray(nor, v * 3);
      c.toArray(col, v * 3);
      rm[v * 4] = rough * 255;
      rm[v * 4 + 1] = Math.min(0.9, p.mat.metalness) * 255;
      rm[v * 4 + 2] = lit ? Math.min(1, p.mat.emissiveIntensity / 3) * 255 : 0;
      rm[v * 4 + 3] = w * 255;
      if (bones) {
        si[v * 4] = p.bone;
        sw[v * 4] = 255;
      }
    }
    const b = v - P.count,
      I = p.geo.index,
      m = I?.count ?? P.count;
    for (let i = 0; i < m; i += 3) {
      const a0 = b + (I ? I.getX(i) : i),
        a1 = b + (I ? I.getX(i + 1) : i + 1),
        a2 = b + (I ? I.getX(i + 2) : i + 2);
      idx[q++] = a0;
      idx[q++] = flip ? a2 : a1;
      idx[q++] = flip ? a1 : a2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aRM', new THREE.BufferAttribute(rm, 4, true));
  if (bones) {
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
/** Узел техники: мелочь сливается в одну сетку, крупные материалы (keep) и прозрачное остаются своими. Подузлы stop не трогает. */
export function meld(root: THREE.Object3D, keep: MatName[] = [], stop: THREE.Object3D[] = []) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    bins = new Map<THREE.Material | null, Piece[]>(),
    dead: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o !== root && (stop.includes(o) || o.userData.dynamic)) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material)) {
      const s = m.material as THREE.MeshStandardMaterial,
        own = s.transparent || keep.includes(s.name as MatName),
        k = own ? s : null;
      if (!bins.has(k)) bins.set(k, []);
      bins.get(k)!.push({ geo: m.geometry, mat: s, mx: inv.clone().multiply(m.matrixWorld), bone: 0 });
      dead.push(m);
    }
    o.children.forEach(walk);
  };
  walk(root);
  for (const m of dead) {
    if (m === root || m.children.length) {
      m.geometry = new THREE.BufferGeometry();
      m.material = mix();
      m.castShadow = false;
      m.layers.disableAll();
    } else m.removeFromParent();
  }
  for (const [k, list] of bins) {
    const m = new THREE.Mesh(k ? keepUv(list) : merge(list, false), k ?? mix());
    m.castShadow = !k?.transparent;
    m.receiveShadow = true;
    if (k?.transparent) m.renderOrder = 4;
    m.name = 'meld';
    root.add(m);
  }
  return root;
}
/** Склейка одного материала с развёрткой. */
function keepUv(list: Piece[]) {
  const g = merge(list, false),
    n = g.attributes.position.count,
    uv = new Float32Array(n * 2);
  let v = 0;
  for (const p of list) {
    const u = p.geo.attributes.uv;
    for (let i = 0; i < p.geo.attributes.position.count; i++, v++) if (u) ((uv[v * 2] = u.getX(i)), (uv[v * 2 + 1] = u.getY(i)));
  }
  g.deleteAttribute('color');
  g.deleteAttribute('aRM');
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** Подвижный узел модели; нет — пустышка, чтобы движение не падало. */
export function node(root: THREE.Object3D, name: string): THREE.Object3D {
  let r: THREE.Object3D | null = null;
  root.traverse(o => {
    if (!r && o !== root && o.name === name) r = o;
  });
  if (!r) {
    r = new THREE.Group();
    (r as THREE.Object3D).name = name;
    root.add(r);
  }
  return dyn(r);
}
/** Простая форма из цилиндров и коробок: реквизит и замены моделей. */
export class Rough {
  g = new THREE.Group();
  constructor(private ctx: Ctx) {}
  add(mat: MatName, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, color?: number) {
    const m = new THREE.Mesh(geo, color === undefined ? this.ctx.mats.get(mat) : this.ctx.mats.tint(mat, color));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    this.g.add(m);
    return this;
  }
  /** y — низ. */
  box(mat: MatName, w: number, h: number, d: number, x = 0, y = 0, z = 0, color?: number) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, 0, 0, 0, color);
  }
  cyl(mat: MatName, r1: number, r0: number, h: number, x = 0, y = 0, z = 0, seg = 14, open = false) {
    return this.add(mat, new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), x, y + h / 2, z);
  }
  sub(name: string, x: number, y: number, z: number, o?: THREE.Object3D) {
    const n = dyn(new THREE.Group());
    n.name = name;
    n.position.set(x, y, z);
    if (o) n.add(o);
    this.g.add(n);
    return this;
  }
}
export const take = (ctx: Ctx, name: string, rough: (r: Rough) => Rough) => {
  if (ctx.assets.has(name)) return ctx.assets.model(name);
  const g = rough(new Rough(ctx)).g;
  g.name = name;
  return g;
};
