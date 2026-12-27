// Краска предметов: вся модель рисуется одним-двумя вызовами. Цвета материалов уходят в вершины, шероховатость, металл,
// свечение и зерно — во второй атрибут. Один шейдер на всю еду, посуду и мусор.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Ctx } from '../core/types';
import palette from '../art/palette.json';
import { dress as artLook } from '../art/shade';
const CLEAR = /^(glass|clearPlastic|jelly|liquid)/;
/** Прозрачность: остальное непрозрачно. */
const ALPHA: Record<string, number> = { glass: 0.2, glassFrost: 0.36, glassGreen: 0.72, clearPlastic: 0.26, jelly: 0.66, liquidRed: 0.85, liquidBrown: 0.84, liquidGold: 0.7 };
/** шероховатость, металл, свечение, зерно */
function surf(n: string): [number, number, number, number] {
  if (/^glow/.test(n)) return [0.5, 0, 1.6, 0];
  if (/^tinsel/.test(n)) return [0.32, 0.55, 0, 0];
  if (/^ball/.test(n)) return [0.16, 0.5, 0, 0];
  if (/^(steel|chrome|inox|aluFrame)/.test(n)) return [0.27, 0.8, 0, 0];
  if (n === 'brass') return [0.3, 0.75, 0, 0];
  if (n === 'foil') return [0.36, 0.75, 0, 0.3];
  if (/^(foodCream|foodWhite|foodBeet|foodYellow|foodMeat)/.test(n)) return [0.5, 0, 0, 0.3];
  if (/^(foodRed|foodPink|foodOrange|foodGreen)/.test(n)) return [0.36, 0, 0, 0.35];
  if (/^(foodBrown|foodGold)/.test(n)) return [0.55, 0, 0, 0.8];
  if (n === 'foodDark') return [0.5, 0, 0, 0.5];
  if (n === 'choc') return [0.3, 0, 0, 0.15];
  if (n === 'mold') return [0.95, 0, 0, 1];
  if (/^(cardboard|cork|soil|fur|santa|knit|suit|denim)/.test(n)) return [0.9, 0, 0, 0.6];
  if (/^(paper|sticky|petal|leaf|fir)/.test(n)) return [0.8, 0, 0, 0.12];
  if (/^wood/.test(n)) return [0.65, 0, 0, 0.6];
  if (n === 'ceramic') return [0.18, 0, 0, 0];
  if (/^plastic/.test(n)) return [0.34, 0, 0, 0];
  if (/^(glass|clearPlastic)/.test(n)) return [0.08, 0, 0, 0];
  if (/^liquid/.test(n)) return [0.15, 0, 0, 0];
  if (n === 'jelly') return [0.12, 0, 0, 0.35];
  if (/^leather/.test(n)) return [0.42, 0, 0, 0.3];
  return [0.5, 0, 0, 0.08];
}
const NOISE = /* glsl */ `
float iHash(vec3 p){ p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float iNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(iHash(i), iHash(i + vec3(1,0,0)), f.x), mix(iHash(i + vec3(0,1,0)), iHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(iHash(i + vec3(0,0,1)), iHash(i + vec3(1,0,1)), f.x), mix(iHash(i + vec3(0,1,1)), iHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
type Kind = 'solid' | 'clear' | 'mix' | 'dirt';
function patch(m: THREE.MeshStandardMaterial, kind: Kind) {
  // свет, лампа, окна и холодильники — из общей правки художника; здесь добавляется только краска по вершинам
  artLook(m, kind === 'clear' ? { glass: true } : { grime: 0.16, peel: 0.05, peelT: 0.12, thin: 0.22, fuzz: 0.12 });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, renderer) => {
    base.call(m, s, renderer);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf * 2.008; vObj = position;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurf; varying vec3 vObj;' + NOISE);
    if (kind === 'dirt')
      // грязь сходит островками: opacity здесь — количество грязи, а не прозрачность
      f = f.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { float q = iNoise(vObj * 55.) * .65 + iNoise(vObj * 170.) * .35, k = opacity;
          diffuseColor.a = vColor.a * smoothstep(1.02 - k * 1.1, 1.2 - k * 1.1, q + .16) ; }`,
      );
    else
      f = f.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float iGrain = vSurf.w > .01 ? iNoise(vObj * 620.) * .6 + iNoise(vObj * 190.) * .4 : .5;
        diffuseColor.rgb *= 1. + (iGrain - .5) * vSurf.w * .5;`,
      );
    f = f
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(vSurf.x${kind === 'dirt' ? '' : ' + (iGrain - .5) * vSurf.w * .35'}, .05, 1.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;');
    if (kind === 'mix') f = f.replace('if ( kGLASS > 0.5 )', 'if ( vColor.a < 0.99 )');
    if (kind === 'clear' || kind === 'mix')
      // стекло плотнее на скользящем взгляде: контур банки читается на белом
      f = f.replace(
        '#include <opaque_fragment>',
        `float iRim = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        diffuseColor.a = clamp(diffuseColor.a + iRim * iRim * iRim * .5 * (1. - diffuseColor.a), 0., 1.);
        #include <opaque_fragment>`,
      );
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'items-' + kind;
  return m;
}
export interface Paints {
  solid: THREE.MeshStandardMaterial;
  clear: THREE.MeshStandardMaterial;
  /** Стекло вместе с содержимым одним вызовом: в индексе сперва непрозрачное, потом стенки. */
  mix: THREE.MeshStandardMaterial;
  /** Для InstancedMesh: свой экземпляр, иначе three пересобирает программу при переключении. */
  inst: THREE.MeshStandardMaterial;
  dirt(): THREE.MeshStandardMaterial;
}
export function createPaints(): Paints {
  const solid = patch(new THREE.MeshStandardMaterial({ name: 'items', vertexColors: true }), 'solid'),
    inst = patch(new THREE.MeshStandardMaterial({ name: 'itemsInst', vertexColors: true }), 'solid'),
    clear = patch(new THREE.MeshStandardMaterial({ name: 'itemsClear', vertexColors: true, transparent: true, depthWrite: false }), 'clear'),
    mix = patch(new THREE.MeshStandardMaterial({ name: 'itemsMix', vertexColors: true, transparent: true }), 'mix');
  return {
    solid,
    inst,
    clear,
    mix,
    dirt: () =>
      patch(
        new THREE.MeshStandardMaterial({ name: 'itemsDirt', vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
        'dirt',
      ),
  };
}
const col = new THREE.Color();
function colorOf(name: string, mat: THREE.Material) {
  const c = (palette as Record<string, string>)[name];
  return c ? col.set(c) : col.copy((mat as THREE.MeshStandardMaterial).color ?? col.set('#888'));
}
/** Копия сетки в системе узла to с цветом в вершинах. */
function piece(m: THREE.Mesh, mx: THREE.Matrix4, tint: number | undefined, main: string, clear: boolean) {
  const mat = m.material as THREE.Material,
    n = mat.name.replace(/#.*$/, ''),
    src = m.geometry,
    g = new THREE.BufferGeometry(),
    cnt = src.attributes.position.count;
  for (const k of ['position', 'normal']) {
    const a = src.attributes[k] as THREE.BufferAttribute,
      f = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) for (let j = 0; j < 3; j++) f[i * 3 + j] = a.getComponent(i, j);
    g.setAttribute(k, new THREE.BufferAttribute(f, 3));
  }
  const c = tint !== undefined && n === main ? col.set(tint) : colorOf(n, mat),
    s = surf(n),
    q = clear ? 4 : 3,
    a = ALPHA[n] ?? 1,
    cs = new Float32Array(cnt * q),
    ss = new Uint8Array(cnt * 4);
  for (let i = 0; i < cnt; i++) {
    cs[i * q] = c.r;
    cs[i * q + 1] = c.g;
    cs[i * q + 2] = c.b;
    if (clear) cs[i * q + 3] = a;
    for (let j = 0; j < 4; j++) ss[i * 4 + j] = Math.min(255, Math.round(s[j] * 127));
  }
  g.setAttribute('color', new THREE.BufferAttribute(cs, q));
  g.setAttribute('surf', new THREE.BufferAttribute(ss, 4, true));
  if (src.index) g.setIndex(src.index.clone());
  g.applyMatrix4(mx);
  return g;
}
export interface Flat {
  solid: THREE.BufferGeometry | null;
  clear: THREE.BufferGeometry | null;
  /** Есть и то и другое: общая геометрия вместо двух. */
  mix: THREE.BufferGeometry | null;
  dirt: THREE.BufferGeometry | null;
  label: THREE.Matrix4 | null;
  /** Радиус изгиба наклейки: у банок она облегает стенку. */
  box: THREE.Box3;
}
const matName = (m: THREE.Mesh) => (m.material as THREE.Material).name.replace(/#.*$/, '');
/** Сетки узла: загрузчик кладёт материалы одного узла соседними сетками. deep — вместе с дочерними узлами. */
function collect(root: THREE.Object3D, deep: boolean, skip: (n: string) => boolean, out: THREE.Mesh[] = []) {
  const m = root as THREE.Mesh;
  if (m.isMesh) out.push(m);
  for (const c of root.children) {
    const own = (c as THREE.Mesh).isMesh && !c.userData.name;
    if (own || (deep && !skip(c.name))) collect(c, deep, skip, out);
  }
  return out;
}
const merge = (l: THREE.BufferGeometry[]) => {
  if (!l.length) return null;
  const g = l.length > 1 ? mergeGeometries(l)! : l[0];
  g.computeBoundingSphere();
  return g;
};
export function flatten(root: THREE.Object3D, o: { tint?: number; open?: boolean; deep?: boolean } = {}): Flat {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    solid: THREE.BufferGeometry[] = [],
    clear: THREE.BufferGeometry[] = [],
    dirt: THREE.BufferGeometry[] = [],
    list = collect(root, o.deep ?? true, n => n === 'dirt' || (!!o.open && n === 'lid')),
    main = list[0] ? matName(list[0]) : '',
    mx = (m: THREE.Object3D) => inv.clone().multiply(m.matrixWorld);
  for (const m of list) {
    const c = CLEAR.test(matName(m));
    (c ? clear : solid).push(piece(m, mx(m), o.tint, main, c));
  }
  const d = o.deep === false ? undefined : root.getObjectByName('dirt'),
    l = o.deep === false ? undefined : root.getObjectByName('label'),
    box = new THREE.Box3();
  if (d) for (const m of collect(d, true, () => false)) dirt.push(piece(m, mx(m), undefined, '', true));
  const f: Flat = { solid: merge(solid), clear: merge(clear), mix: null, dirt: merge(dirt), label: l ? mx(l) : null, box };
  for (const g of [f.solid, f.clear]) if (g) (g.computeBoundingBox(), box.union(g.boundingBox!));
  if (f.solid && f.clear) {
    f.mix = merge([alpha(f.solid), f.clear]);
    f.solid = f.clear = null;
  }
  return f;
}
/** Цвет с прозрачностью 1: иначе не склеить со стеклом. */
function alpha(g: THREE.BufferGeometry) {
  const c = g.attributes.color,
    a = new Float32Array(c.count * 4).fill(1);
  for (let i = 0; i < c.count; i++) for (let j = 0; j < 3; j++) a[i * 4 + j] = c.getComponent(i, j);
  g.setAttribute('color', new THREE.BufferAttribute(a, 4));
  return g;
}
const v3 = new THREE.Vector3();
/** Группа из склеенной геометрии. Мелочь меньше 5 см тени не бросает. */
export function dress(f: Flat, p: Paints, g = new THREE.Group()) {
  const big = f.box.isEmpty() ? 0 : f.box.getSize(v3).length();
  for (const k of ['solid', 'mix', 'clear'] as const) {
    const q = f[k];
    if (!q) continue;
    const m = new THREE.Mesh(q, p[k]);
    m.name = k;
    m.castShadow = k !== 'clear' && big > 0.05;
    m.receiveShadow = k !== 'clear';
    g.add(m);
  }
  return g;
}
/** Модель шедевра: каждый именованный узел Blender остаётся подвижным, внутри узла материалы склеены. */
export function rigged(ctx: Ctx, name: string, p: Paints): THREE.Group {
  const src = ctx.assets.model(name);
  const conv = (o: THREE.Object3D): THREE.Group => {
    const g = new THREE.Group();
    g.name = o.name;
    o.updateMatrixWorld(true);
    dress(flatten(o, { deep: false }), p, g);
    for (const c of o.children)
      if (c.userData.name || !(c as THREE.Mesh).isMesh) {
        const k = conv(c);
        k.position.copy(c.position);
        k.quaternion.copy(c.quaternion);
        k.scale.copy(c.scale);
        g.add(k);
      }
    return g;
  };
  return conv(src);
}
