// Пятна. Все рисует один InstancedMesh: общая программа, один вызов отрисовки. Маска стирания — ячейка 32 × 32 в одной мелкой текстуре.
// Stain.obj — невидимая плоскость: игра двигает её, прячет и вешает куда угодно, а рисунок следует за её мировой матрицей.
import * as THREE from 'three';
import { STAINS, type StainKind } from '../core/looks';
import type { Ctx, Stain, Stains } from '../core/types';
import { tween } from '../core/anim';
import { dress, setLook, swap } from './shade';
import { blank, sharedTexture } from './shared';
import { COLS, coverage, DRIP_CELL, Ink, KINDS, M, ROWS } from './stain-atlas';

/** Мест на страницу: 8 × 8 ячеек маски. Кончились — заводится ещё страница. */
const SIDE = 8,
  CAP = SIDE * SIDE,
  S = SIDE * M;
const VERT_HEAD = `#include <common>
attribute vec4 aCell, aFit, aLook; varying vec4 vCell, vLook; varying vec2 vPlace, vFit, vLoc; varying vec3 vTan, vBit; varying float vFade;`;
const FRAG_HEAD = /* glsl */ `
uniform sampler2D tStain, tStainH, tMask, tInk; varying vec4 vCell, vLook; varying vec2 vPlace, vFit, vLoc; varying vec3 vTan, vBit; varying float vFade;
vec2 stCell( vec2 u, float i ) { return ( vec2( mod( i, ${COLS}.0 ), floor( i / ${COLS}.0 ) ) + clamp( u, 0.004, 0.996 ) ) / vec2( ${COLS}.0, ${ROWS}.0 ); }
/* толщина без маски; за краем ячейки пусто */
float stH( vec2 u ) {
  float h; if ( vCell.w > -0.5 ) h = texture2D( tInk, ( vec2( mod( vCell.w, ${Ink.cols}.0 ), floor( vCell.w / ${Ink.cols}.0 ) ) + clamp( u, 0.004, 0.996 ) ) / vec2( ${Ink.cols}.0, ${Ink.rows}.0 ) ).r;
  else h = texture2D( tStainH, stCell( u, vCell.x ) ).r * step( max( abs( u.x - 0.5 ), abs( u.y - 0.5 ) ), 0.5 );
  return h;
}`;
/** level 0 смешивает уже готовые sRGB-цвета, остальные — линейный свет: там та же непрозрачность выглядит бледнее. */
const fragMain = (level: number) => /* glsl */ `
  vec2 stU = vFit; vec2 stM = ( vPlace + clamp( vLoc, 0.5 / ${M}.0, 1.0 - 0.5 / ${M}.0 ) ) / ${SIDE}.0;
  float stLeft = texture2D( tMask, stM ).r, stRaw = stH( stU );
  vec3 stP = texture2D( tStainH, stCell( stU, vCell.x ) ).rgb, stC = texture2D( tStain, stCell( stU, vCell.x ) ).rgb;
  float stOp = stP.g, stThick = stRaw;
  if ( vCell.y > -0.5 ) { /* потёки вниз по стене */
    vec2 q = vCell.y < 0.5 ? vLoc : vCell.y < 1.5 ? vec2( vLoc.y, 1.0 - vLoc.x ) : vCell.y < 2.5 ? 1.0 - vLoc : vec2( 1.0 - vLoc.y, vLoc.x );
    float d = texture2D( tStainH, stCell( q, ${DRIP_CELL}.0 ) ).r; if ( d > stThick ) { stThick = d; stOp = max( stOp, 0.8 ); }
  }
  if ( vCell.w > -0.5 ) { stC = vec3( 0.012, 0.016, 0.05 ); stOp = 0.94; stP.b = 0.0; }
  else stC = pow( stC, vec3( 2.2 ) );
  /* россыпь у обрезанного края редеет */
  if ( vLook.z > 0.5 ) { vec2 e = min( vLoc, 1.0 - vLoc ); stThick -= smoothstep( 0.06, 0.0, min( e.x, e.y ) ) * 0.6; }
  /* стёртое съедает толщину: сначала пропадают тонкие места, густое держится дольше */
  float stE = stThick - ( 1.0 - stLeft ) * 0.56, stW = clamp( fwidth( stThick ) * 0.75, 0.012, 0.35 );
  ${level ? 'stOp = 1.0 - pow( 1.0 - min( stOp, 1.0 ), 1.9 );' : ''}
  float stA = smoothstep( 0.5 - stW, 0.5 + stW, stE ) * smoothstep( 0.0, 0.18, stLeft ) * vFade;
  if ( stA < 0.004 ) discard;
  diffuseColor = vec4( mix( stC * 1.12, stC, stLeft ), stA * mix( stOp * 0.75, stOp, stLeft ) );`;
class Page {
  readonly data = new Uint8Array(S * S);
  readonly mask = new THREE.DataTexture(this.data, S, S, THREE.RedFormat);
  readonly mesh: THREE.InstancedMesh;
  readonly cell = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  readonly fit = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  readonly look = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  readonly slots: (Spot | null)[] = Array(CAP).fill(null);
  /** Порядок появления: поздние пятна поверх ранних. */
  list: Spot[] = [];
  constructor(uniforms: Record<string, THREE.IUniform>, level: number) {
    this.mask.minFilter = this.mask.magFilter = THREE.LinearFilter;
    this.mask.unpackAlignment = 1;
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.setAttribute('aCell', this.cell);
    g.setAttribute('aFit', this.fit);
    g.setAttribute('aLook', this.look);
    const m = dress(new THREE.MeshStandardMaterial({ name: 'пятна', transparent: true, depthWrite: false, roughness: 0.3 }), { thin: 0.1 }, false);
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    const u = { ...uniforms, tMask: { value: this.mask } };
    m.onBeforeCompile = function (this: THREE.Material, p, r) {
      setLook.call(this, p);
      void r;
      Object.assign(p.uniforms, u);
      p.vertexShader = swap(p.vertexShader, '#include <common>', VERT_HEAD);
      p.vertexShader = swap(
        p.vertexShader,
        '#include <project_vertex>',
        `#include <project_vertex>
  { mat3 b = mat3( modelViewMatrix ) * mat3( instanceMatrix ); vTan = normalize( b[ 0 ] ); vBit = normalize( b[ 2 ] ); }
  vCell = aCell; vLook = aLook; vFade = aFit.z; vLoc = vec2( uv.x, 1.0 - uv.y );
  vPlace = vec2( mod( aCell.z, ${SIDE}.0 ), floor( aCell.z / ${SIDE}.0 ) );
  /* четверть оборота и зеркало, затем вписать в ячейку */
  { vec2 q = ( vLoc - 0.5 ) * aFit.xy; float t = mod( aFit.w, 4.0 ); q = t < 0.5 ? q : t < 1.5 ? vec2( q.y, -q.x ) : t < 2.5 ? -q : vec2( -q.y, q.x ); if ( aFit.w > 3.5 ) q.x = -q.x; vFit = q + 0.5;
    /* оси рельефа поворачиваются вместе с рисунком */
    vec3 a = vTan, b = vBit; if ( t > 0.5 ) { vTan = t < 1.5 ? b : t < 2.5 ? -a : -b; vBit = t < 1.5 ? -a : t < 2.5 ? -b : a; } if ( aFit.w > 3.5 ) vTan = -vTan; }
  /* чуть ближе к глазу: поверхность под пятном бывает выпуклой */
  { vec4 q = projectionMatrix * vec4( mvPosition.xyz * ( 1.0 - 0.004 / max( length( mvPosition.xyz ), 0.1 ) ), 1.0 ); gl_Position.z = q.z / q.w * gl_Position.w; }`,
      );
      p.fragmentShader = swap(p.fragmentShader, '#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + FRAG_HEAD);
      p.fragmentShader = swap(p.fragmentShader, '#include <map_fragment>', fragMain(level));
      p.fragmentShader = swap(p.fragmentShader, '#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.x + ( 1.0 - stOp ) * 0.1;');
      p.fragmentShader = swap(
        p.fragmentShader,
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  ${level ? `if ( vLook.y > 0.0 ) { const vec2 e = vec2( 0.006, 0.0 ); float hx = stH( stU + e.xy ) - stRaw, hy = stH( stU + e.yx ) - stRaw;
    normal = normalize( normal - ( vTan * hx + vBit * hy ) * vLook.y * 3.2 ); }` : ''}
  /* блёстка поворачивается к глазу своей гранью */
  if ( stP.b > 0.3 && vLook.z > 0.5 ) { vec2 g = floor( stU * 160.0 ); vec3 j = fract( sin( vec3( dot( g, vec2( 12.9, 78.2 ) ), dot( g, vec2( 39.3, 11.1 ) ), dot( g, vec2( 73.1, 52.2 ) ) ) ) * 43758.5 ) - 0.5;
    normal = normalize( normal + j * 1.1 ); }`,
      );
      p.fragmentShader = swap(p.fragmentShader, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = stP.b * 0.85;');
    };
    m.customProgramCacheKey = () => 'пятна' + level;
    this.mesh = new THREE.InstancedMesh(g, m, CAP);
    this.mesh.name = 'пятна';
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.renderOrder = -1;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.raycast = () => {};
  }
  /** Матрицы наклеек → инстансы. Зовётся один раз перед отрисовкой. */
  sync() {
    const im = this.mesh.instanceMatrix.array as Float32Array;
    let n = 0,
      moved = false,
      changed = false;
    for (const s of this.list) {
      let seen = s.fade > 0.002;
      let o: THREE.Object3D | null = s.obj;
      for (; seen && o; o = o.parent) {
        if (!o.visible) seen = false;
        if (!o.parent && !(o as THREE.Scene).isScene) seen = false;
      }
      if (!seen) continue;
      const e = s.obj.matrixWorld.elements,
        a = n * 16;
      for (let i = 0; i < 16; i++) {
        const v = i < 4 ? e[i] * s.w : i > 7 && i < 12 ? e[i] * s.h : e[i];
        if (Math.abs(im[a + i] - v) > 1e-6) {
          im[a + i] = v;
          moved = true;
        }
      }
      if (s.at !== n || s.dirty) {
        s.at = n;
        s.dirty = false;
        this.cell.setXYZW(n, s.cell, s.down(e), s.slot, s.ink);
        this.fit.setXYZW(n, s.fx, s.fy, s.fade, s.turn);
        const k = KINDS[s.kind];
        this.look.setXYZW(n, k.r, k.bump, k.fit === 'cover' ? 1 : 0, 0);
        changed = true;
      }
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
    if (changed) this.cell.needsUpdate = this.fit.needsUpdate = this.look.needsUpdate = true;
  }
}
/** Общая невидимая заготовка: three её не рисует, но луч в неё попадает. */
const HIDDEN = new THREE.MeshBasicMaterial({ name: 'пятно', visible: false });
const PLANE = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const inv = new THREE.Matrix4(),
  loc = new THREE.Vector3();
class Spot implements Stain {
  obj: THREE.Mesh;
  fade = 1;
  at = -1;
  dirty = true;
  fx = 1;
  fy = 1;
  turn: number;
  cell: number;
  ink = -1;
  private cover: Float32Array;
  private total = 0;
  private sum = 0;
  private x0: number;
  private y0: number;
  private gone = false;
  constructor(
    private page: Page,
    readonly slot: number,
    readonly kind: StainKind,
    readonly w: number,
    readonly h: number,
    seed: number,
    covers: Float32Array[],
    ink: { slot: number; cover: Float32Array } | null,
  ) {
    const k = KINDS[kind],
      q = Math.abs(Math.floor(seed)) >>> 0;
    this.cell = k.cells[q % k.cells.length];
    this.turn = ink ? 0 : (k.turn ? (q >> 3) % 4 : 0) + (kind === 'marker' ? 0 : ((q >> 5) % 2) * 4);
    if (k.fit !== 'stretch' && !ink) {
      const m = k.fit === 'contain' ? Math.min(w, h) : Math.max(w, h);
      this.fx = w / m;
      this.fy = h / m;
    }
    if (ink) this.ink = ink.slot;
    // плоскость нужного размера: игра может менять масштаб самой наклейки
    this.obj = new THREE.Mesh(w === 1 && h === 1 ? PLANE : new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), HIDDEN);
    this.obj.name = 'пятно:' + kind;
    this.obj.userData.dynamic = true;
    this.x0 = (slot % SIDE) * M;
    this.y0 = Math.floor(slot / SIDE) * M;
    this.cover = new Float32Array(M * M);
    const src = ink?.cover ?? covers[this.cell];
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        let u = (x + 0.5) / M - 0.5,
          v = (y + 0.5) / M - 0.5;
        if (!ink) {
          u *= this.fx;
          v *= this.fy;
          const t = this.turn % 4;
          [u, v] = t === 0 ? [u, v] : t === 1 ? [v, -u] : t === 2 ? [-u, -v] : [-v, u];
          if (this.turn > 3) u = -u;
        }
        const i = Math.floor((u + 0.5) * M),
          j = Math.floor((v + 0.5) * M),
          c = i < 0 || j < 0 || i >= M || j >= M ? 0 : src[j * M + i];
        this.cover[y * M + x] = c;
        this.total += c;
        this.page.data[(this.y0 + y) * S + this.x0 + x] = 255;
      }
    this.total = Math.max(this.total, 1e-3);
    this.sum = this.total;
    page.mask.needsUpdate = true;
  }
  /** Куда течёт: сторона наклейки, смотрящая вниз; −1 — лежит на горизонтали или не течёт. */
  down(e: ArrayLike<number>) {
    if (!KINDS[this.kind].drip || this.ink >= 0) return -1;
    const l = Math.hypot(e[4], e[5], e[6]) || 1;
    if (Math.abs(e[5] / l) > 0.6) return -1;
    const x = e[1],
      z = e[9];
    return Math.abs(z) >= Math.abs(x) ? (z < 0 ? 0 : 2) : x > 0 ? 1 : 3;
  }
  wipe(p: THREE.Vector3, r: number, power: number) {
    if (this.gone || this.sum <= 0) return this.left();
    this.obj.updateWorldMatrix(true, false);
    loc.copy(p).applyMatrix4(inv.copy(this.obj.matrixWorld).invert());
    const e = this.obj.matrixWorld.elements,
      sx = this.w * Math.hypot(e[0], e[1], e[2]),
      sz = this.h * Math.hypot(e[8], e[9], e[10]),
      cx = (loc.x / this.w + 0.5) * M - 0.5,
      cy = (loc.z / this.h + 0.5) * M - 0.5,
      // не уже полутора клеток, иначе тонкая кисть проскочит между ними
      rx = Math.max(1.5, (r / sx) * M),
      ry = Math.max(1.5, (r / sz) * M),
      xa = Math.max(0, Math.ceil(cx - rx)),
      xb = Math.min(M - 1, Math.floor(cx + rx)),
      ya = Math.max(0, Math.ceil(cy - ry)),
      yb = Math.min(M - 1, Math.floor(cy + ry)),
      d = this.page.data;
    let touched = false;
    for (let y = ya; y <= yb; y++) {
      const v = (y - cy) / ry,
        row = (this.y0 + y) * S + this.x0;
      for (let x = xa; x <= xb; x++) {
        const u = (x - cx) / rx,
          q = u * u + v * v;
        if (q >= 1) continue;
        const was = d[row + x];
        if (!was) continue;
        // середина кисти стирает ровно, край мягкий
        const now = Math.max(0, Math.round(was - Math.max(1, 255 * power * Math.min(1, (1 - q) * 1.8))));
        d[row + x] = now;
        this.sum -= ((was - now) / 255) * this.cover[y * M + x];
        touched = true;
      }
    }
    // загрузка маски одна на кадр: three отправляет её перед отрисовкой, сколько бы раз ни тёрли
    if (touched) this.page.mask.needsUpdate = true;
    return this.left();
  }
  left() {
    return this.gone ? 0 : Math.max(0, Math.min(1, this.sum / this.total));
  }
  async vanish() {
    if (this.gone) return;
    this.sum = 0;
    const from = this.fade;
    await tween(0.45, k => {
      this.fade = from * (1 - k);
      this.dirty = true;
    });
    this.dispose();
  }
  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.obj.removeFromParent();
    if (this.obj.geometry !== PLANE) this.obj.geometry.dispose();
    this.page.slots[this.slot] = null;
    this.page.list = this.page.list.filter(s => s !== this);
    for (const s of this.page.list) s.dirty = true;
  }
}
export function createStains(ctx: Ctx): Stains {
  const col = sharedTexture(ctx.assets.texture('stains')),
    hgt = sharedTexture(ctx.assets.texture('stains_h')),
    pages: Page[] = [];
  let ink: Ink | null = null,
    covers: Float32Array[] | null = null;
  for (const t of [col, hgt])
    if (t) {
      t.flipY = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = 4;
      t.needsUpdate = true;
    }
  const uniforms = { tStain: { value: col ?? blank() }, tStainH: { value: hgt ?? blank() }, tInk: { value: blank() as THREE.Texture } };
  const add = () => {
    const p = new Page(uniforms, ctx.quality.level);
    pages.push(p);
    ctx.scene.add(p.mesh);
    return p;
  };
  // первая страница сразу: её шейдер прогревается вместе со сценой
  add();
  const prev = ctx.scene.onBeforeRender;
  ctx.scene.onBeforeRender = function (...a) {
    prev.apply(this, a);
    for (const p of pages) p.sync();
  };
  return {
    make(o) {
      covers ??= coverage(hgt);
      const kind = STAINS.includes(o.kind) ? o.kind : 'grease',
        w = Math.max(0.02, o.w),
        h = Math.max(0.02, o.h);
      let written = null;
      if (kind === 'marker' && o.text) {
        if (!ink) {
          const i = (ink = new Ink(() => (t.needsUpdate = true))),
            t = new THREE.CanvasTexture(i.canvas);
          t.flipY = false;
          t.colorSpace = THREE.NoColorSpace;
          t.anisotropy = 4;
          uniforms.tInk.value = t;
        }
        written = ink.write(o.text, w / h);
      }
      const page = pages.find(p => p.slots.includes(null)) ?? add(),
        slot = page.slots.indexOf(null),
        s = new Spot(page, slot, kind, w, h, o.seed, covers, written);
      page.slots[slot] = s;
      page.list.push(s);
      return s;
    },
  };
}
