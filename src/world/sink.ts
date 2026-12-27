// Вода в раковине: гладь с рябью и шапка мыльной пены. Чаша .52×.4, дно на .18 ниже столешницы.
import * as THREE from 'three';
import { AT } from '../core/layout';
import { clamp, damp, rng } from '../core/anim';
import type { Ctx } from '../core/types';
const BOWL = { w: 0.5, d: 0.38, r: 0.06, deep: 0.17 };
export function createSink(ctx: Ctx) {
  const g = new THREE.Group(),
    { w, d, r } = BOWL,
    s = new THREE.Shape();
  g.name = 'fx:sink';
  g.position.set(AT.sink[0], AT.sink[1], AT.sink[2]);
  s.moveTo(-w / 2 + r, -d / 2);
  s.lineTo(w / 2 - r, -d / 2).quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  s.lineTo(w / 2, d / 2 - r).quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  s.lineTo(-w / 2 + r, d / 2).quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  s.lineTo(-w / 2, -d / 2 + r).quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  const mat = new THREE.MeshStandardMaterial({ name: 'water', transparent: true, roughness: 0.06, metalness: 0, normalMap: ripples(), depthWrite: false }),
    water = new THREE.Mesh(new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2), mat);
  mat.normalScale.setScalar(0.35);
  mat.normalMap!.repeat.setScalar(3);
  water.renderOrder = 1;
  const N = 46,
    foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ name: 'foam', color: 0xffffff, roughness: 0.35 }), N),
    rnd = rng(5),
    balls = Array.from({ length: N }, (_, i) => {
      const a = i * 2.4,
        q = Math.sqrt((i + 0.5) / N);
      return { x: Math.cos(a) * q * 0.2, z: Math.sin(a) * q * 0.145, r: (0.018 + rnd() * 0.022) * (1.2 - q * 0.45), at: q * 0.75 + rnd() * 0.2, ph: rnd() * 6 };
    }),
    m = new THREE.Matrix4(),
    clean = new THREE.Color(0xa9d4de),
    dirty = new THREE.Color(0x6b5a34);
  foam.frustumCulled = false;
  g.add(water, foam);
  g.visible = false;
  ctx.live.add(g);
  const cur = { l: 0, d: 0, f: 0 },
    to = { l: 0, d: 0, f: 0 };
  let shown = -1;
  return {
    set(level: number, dirt: number, foamK: number) {
      to.l = clamp(level, 0, 1);
      to.d = clamp(dirt, 0, 1);
      to.f = clamp(foamK, 0, 1);
    },
    update(dt: number, t: number) {
      cur.l = damp(cur.l, to.l, 2.2, dt);
      cur.d = damp(cur.d, to.d, 1.6, dt);
      cur.f = damp(cur.f, to.f, 2.4, dt);
      g.visible = cur.l > 0.012 || cur.f > 0.02;
      if (!g.visible) return;
      const y = -BOWL.deep + cur.l * (BOWL.deep - 0.006);
      water.position.y = y;
      water.visible = cur.l > 0.012;
      mat.color.lerpColors(clean, dirty, cur.d);
      mat.opacity = 0.42 + 0.5 * cur.d;
      mat.normalMap!.offset.set(t * 0.02, t * 0.013);
      foam.visible = cur.f > 0.02;
      // пузыри дышат едва заметно: пересчёт только при смене количества или десять раз в секунду
      const key = Math.round(cur.f * 90) * 1e5 + Math.floor(t * 10);
      if (foam.visible && key !== shown) {
        shown = key;
        balls.forEach((b, i) => {
          const k = clamp((cur.f * 1.15 - b.at) * 5, 0, 1) * (1 + 0.05 * Math.sin(t * 1.4 + b.ph)),
            q = Math.max(1e-4, b.r * k);
          foam.setMatrixAt(i, m.makeScale(q, q * 0.85, q).setPosition(b.x, y + q * 0.35, b.z));
        });
        foam.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
function ripples() {
  const n = 64,
    d = new Uint8Array(n * n * 4),
    T = (Math.PI * 2) / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = Math.cos((i + 2 * j) * T) + Math.cos((3 * i - j) * T) * 0.6 + Math.cos((2 * i + 3 * j) * T + 1) * 0.5,
        b = Math.cos((2 * i - 3 * j) * T) + Math.cos((i + 4 * j) * T + 2) * 0.5;
      d.set([128 + a * 26, 128 + b * 26, 235, 255], (j * n + i) * 4);
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
