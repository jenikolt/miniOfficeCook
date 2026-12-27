// Огоньки и мишура. Все лампочки — один InstancedMesh, мерцание считает шейдер.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { rng } from '../core/anim';
import type { Kit } from './kit';
const COLORS = [0xff4a2e, 0xffc23a, 0x43d672, 0x4a9dff, 0xff6fb0];
export class Lights {
  private at: THREE.Vector3[] = [];
  private tint: number[] = [];
  private time = { value: 0 };
  private power = { value: 1 };
  constructor(private kit: Kit) {}
  /** Провод по точкам с провисом и лампочки через step метров. */
  string(pts: THREE.Vector3[], step: number, to: THREE.Object3D, o: { sag?: number; wire?: number; one?: number } = {}) {
    const full: THREE.Vector3[] = [];
    pts.forEach((p, i) => {
      full.push(p);
      const q = pts[i + 1];
      if (q && o.sag) for (const t of [0.25, 0.5, 0.75]) full.push(p.clone().lerp(q, t).add(new THREE.Vector3(0, -o.sag * 4 * t * (1 - t), 0)));
    });
    const c = new THREE.CatmullRomCurve3(full, false, 'centripetal'),
      L = c.getLength(),
      n = Math.max(2, Math.round(L / step)),
      wire = this.kit.mesh(this.kit.flat(new THREE.TubeGeometry(c, Math.min(260, Math.round(L / 0.05)), 0.0026, 3)), 0.2, new THREE.Color(o.wire ?? 0x24402e));
    to.add(wire);
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n);
      p.y -= 0.012;
      this.at.push(p);
      this.tint.push(o.one ?? COLORS[i % COLORS.length]);
    }
  }
  bulb(p: THREE.Vector3, color: number) {
    this.at.push(p);
    this.tint.push(color);
  }
  /** to — чья это гирлянда: прячется вместе с хозяином. Точки заданы в мире, хозяин не повёрнут. */
  build(ctx: Ctx, to: THREE.Object3D = ctx.live) {
    const g = new THREE.SphereGeometry(0.0125, 6, 5).scale(1, 1.45, 1),
      m = new THREE.MeshBasicMaterial({ name: 'garland', color: 0xffffff });
    m.onBeforeCompile = s => {
      s.uniforms.uT = this.time;
      s.uniforms.uP = this.power;
      s.vertexShader = 'uniform float uT, uP; varying float vL;\n' + s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  float id = float( gl_InstanceID ); float h = fract( sin( id * 12.9898 ) * 43758.5453 );
  /* три бегущие группы плюс своя фаза; одна из двадцати пяти барахлит */
  float w = 0.62 + 0.38 * sin( uT * 1.7 + mod( id, 3.0 ) * 2.094 + h );
  if ( h > 0.96 ) w = step( 0.2, fract( uT * 0.7 + h * 9.0 ) ) * step( 0.3, fract( uT * 2.3 ) );
  vL = w * uP;`,
      );
      s.fragmentShader = 'varying float vL;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = diffuseColor.rgb * ( 0.3 + vL );');
    };
    m.customProgramCacheKey = () => 'decor-garland';
    const inst = new THREE.InstancedMesh(g, m, this.at.length),
      mx = new THREE.Matrix4(),
      c = new THREE.Color();
    this.at.forEach((p, i) => (inst.setMatrixAt(i, mx.makeTranslation(p.x, p.y, p.z)), inst.setColorAt(i, c.set(this.tint[i]))));
    inst.computeBoundingSphere();
    inst.name = 'decor:garland';
    inst.position.copy(to.position).negate();
    to.add(inst);
    return inst;
  }
  get count() {
    return this.at.length;
  }
  update(t: number, mood: number) {
    this.time.value = t % 1000;
    this.power.value = 0.75 + mood * 1.5;
  }
}
/** Мишура вдоль пути: пучки блестящих полосок; r — пушистость. Краска атласа: металл в тёмной комнате казался бы бурым. */
export function tinsel(kit: Kit, pts: THREE.Vector3[], color: number, r = 0.03, seed = 1, dens = 170) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'),
    n = Math.round(c.getLength() * dens),
    R = rng(seed),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    t = new THREE.Vector3(),
    q = new THREE.Vector3(),
    base = new THREE.Color(color),
    light = base.clone().lerp(new THREE.Color(0xffffff), 0.55),
    deep = base.clone().multiplyScalar(0.55);
  for (let i = 0; i < n; i++) {
    const p = c.getPointAt((i + 0.5) / n);
    c.getTangentAt((i + 0.5) / n, t);
    a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(t).normalize();
    b.crossVectors(t, a);
    const l = r * (0.7 + R() * 0.5),
      k = R(),
      tone = k < 0.3 ? light : k < 0.62 ? deep : base;
    // полоска насквозь: ромб, видимый с обеих сторон
    q.copy(t).multiplyScalar(0.005).addScaledVector(b, 0.003);
    const A = p.clone().addScaledVector(a, l),
      B = p.clone().add(q),
      C = p.clone().addScaledVector(a, -l).addScaledVector(t, 0.006),
      D = p.clone().sub(q);
    for (const v of [A, B, C, A, C, D, A, C, B, A, D, C]) {
      const s = v === C ? -1 : 1;
      pos.push(v.x, v.y, v.z);
      nor.push(a.x * s + b.x * 0.5, a.y * s + b.y * 0.5 + 0.3, a.z * s + b.z * 0.5);
      col.push(tone.r, tone.g, tone.b, 0.95);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.normalizeNormals();
  kit.flat(g);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return new THREE.Mesh(g, kit.sheet.mat);
}
