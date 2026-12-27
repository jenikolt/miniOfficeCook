// Фигурка: модель Blender → один SkinnedMesh и чистое дерево суставов. Праздничный колпак и мишура лежат в той же сетке.
import * as THREE from 'three';
import type { Ctx, MatName, PersonId } from '../core/types';
import { rng } from '../core/anim';
import { dyn, faceMat, merge, Rough, type FaceU, type Piece } from './mix';
const PARTY: Record<PersonId, { hat: 'cone' | 'santa'; c: [number, number]; tinsel: MatName }> = {
  boss: { hat: 'santa', c: [0, 0], tinsel: 'tinselGold' },
  buh: { hat: 'cone', c: [0xd8b13a, 0x7a3a63], tinsel: 'tinselRed' },
  admin: { hat: 'cone', c: [0x2f63b0, 0xf0f0ea], tinsel: 'tinselBlue' },
  hr: { hat: 'cone', c: [0x3fa06a, 0xf2d04a], tinsel: 'tinselGold' },
  sales: { hat: 'santa', c: [0, 0], tinsel: 'tinselRed' },
  design: { hat: 'cone', c: [0xd2372c, 0xf3f1ea], tinsel: 'tinselBlue' },
  law: { hat: 'cone', c: [0x3a3d40, 0xd9b260], tinsel: 'tinselGold' },
  intern: { hat: 'cone', c: [0x8a4fb0, 0x7fd0c0], tinsel: 'tinselBlue' },
  you: { hat: 'cone', c: [0xc9211f, 0xffe27a], tinsel: 'tinselGold' },
  zina: { hat: 'cone', c: [0xe2ad36, 0xd2372c], tinsel: 'tinselRed' },
  serega: { hat: 'santa', c: [0, 0], tinsel: 'tinselGold' },
};
/** Простая фигура, пока набора people нет: те же узлы. */
function plain(ctx: Ctx, id: PersonId) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const color = new THREE.Color().setHSL((h % 97) / 97, 0.5, 0.45).getHex(),
    r = (f: (r: Rough) => unknown) => {
      const q = new Rough(ctx);
      f(q);
      return q.g;
    },
    ball = (s: number) => new THREE.SphereGeometry(s, 14, 10),
    face = r(q => {
      q.add('skin', ball(0.18), 0, 0.2, 0).add('hairBrown', ball(0.185), 0, 0.235, -0.025);
      for (const s of [-1, 1]) {
        q.sub(s > 0 ? 'eyeL' : 'eyeR', s * 0.06, 0.2, 0.165, r(e => e.add('black', ball(0.02))));
        q.sub(s > 0 ? 'browL' : 'browR', s * 0.06, 0.26, 0.165, r(e => e.box('hairBrown', 0.06, 0.012, 0.02)));
      }
      q.sub('mOk', 0, 0.11, 0.16, r(e => e.box('foodRed', 0.06, 0.01, 0.02)));
      q.sub('mGrin', 0, 0.11, 0.16, r(e => e.box('white', 0.09, 0.03, 0.02)));
      q.sub('mFrown', 0, 0.1, 0.16, r(e => e.box('foodRed', 0.08, 0.012, 0.02)));
      q.sub('mOh', 0, 0.1, 0.16, r(e => e.add('choc', ball(0.028))));
      q.sub('mWave', 0, 0.1, 0.16, r(e => e.box('foodDark', 0.08, 0.014, 0.02)));
    }),
    fore = () => r(q => q.cyl('suit', 0.045, 0.04, 0.2, 0, -0.2, 0).add('skin', ball(0.045), 0, -0.24, 0)),
    arm = (n: string) => r(q => q.cyl('suit', 0.06, 0.05, 0.2, 0, -0.2, 0).sub('fore' + n, 0, -0.2, 0, fore())),
    shin = () => r(q => q.cyl('suit', 0.06, 0.055, 0.28, 0, -0.28, 0).box('black', 0.1, 0.07, 0.2, 0, -0.35, 0.03)),
    leg = (n: string) => r(q => q.cyl('suit', 0.08, 0.065, 0.3, 0, -0.3, 0).sub('shin' + n, 0, -0.3, 0, shin()));
  const g = r(q => {
    q.sub('body', 0, 0.65, 0, r(b => {
      b.cyl('suit', 0.16, 0.14, 0.5, 0, 0, 0, 18).sub('head', 0, 0.55, 0, face);
      b.sub('armL', 0.2, 0.46, 0, arm('L')).sub('armR', -0.2, 0.46, 0, arm('R'));
    }));
    q.sub('legL', 0.09, 0.65, 0, leg('L')).sub('legR', -0.09, 0.65, 0, leg('R'));
  });
  g.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.material as THREE.Material).name === 'suit') m.material = ctx.mats.tint('suit', color);
  });
  return g;
}
export interface Figure {
  /** Ось у ступней. */
  root: THREE.Group;
  inner: THREE.Group;
  n: Record<string, THREE.Object3D>;
  /** Есть ли узел в модели (юбка бывает не у всех). */
  has(k: string): boolean;
  u: FaceU;
  mesh: THREE.SkinnedMesh;
  /** Верх головы над осью head, кисть под локтем. */
  top: number;
  hand: THREE.Object3D;
  chest: THREE.Object3D;
}
export function figure(ctx: Ctx, id: PersonId, scale = 1): Figure {
  const src = ctx.assets.has(id) ? ctx.assets.model(id) : plain(ctx, id),
    names: string[] = [],
    nodes: THREE.Object3D[] = [],
    list: Piece[] = [],
    root = dyn(new THREE.Group()),
    inner = new THREE.Group(),
    n: Record<string, THREE.Object3D> = {};
  root.name = 'person-' + id;
  inner.scale.setScalar(scale);
  root.add(inner);
  src.updateWorldMatrix(true, true);
  const inv = src.matrixWorld.clone().invert(),
    KEY = /^(body|head|arm[LR]|fore[LR]|leg[LR]|shin[LR]|skirt|eye[LR]|brow[LR]|m(Ok|Grin|Frown|Oh|Wave)|case)$/,
    add = (name: string, parent: THREE.Object3D, p: THREE.Vector3) => {
      const o = new THREE.Object3D();
      o.name = name;
      o.position.copy(p);
      parent.add(o);
      n[name] = o;
      names.push(name);
      return nodes.push(o) - 1;
    };
  add('base', inner, new THREE.Vector3());
  const headY = new THREE.Vector3(),
    q = new THREE.Vector3(),
    fit = { x: 0.16, top: 0.4, z: 0 },
    cheek = (x: number, y: number, z: number) => {
      // кожа головы 0.35, к щекам до 1
      const dx = (Math.abs(x) - 0.098) / 0.05,
        dy = (y - headY.y - 0.142) / 0.042,
        k = z > 0.05 ? Math.exp(-(dx * dx + dy * dy)) : 0;
      return y > headY.y - 0.02 ? 0.35 + 0.65 * k : 0;
    };
  const walk = (o: THREE.Object3D, bone: number, holder: THREE.Object3D, at: THREE.Vector3, inHead: boolean) => {
    let b = bone,
      h = holder,
      p = at;
    if (KEY.test(o.name) && !n[o.name]) {
      p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
      b = add(o.name, holder, p.clone().sub(at));
      h = nodes[b];
      if (o.name === 'head') headY.copy(p);
    }
    const head = inHead || o.name === 'head',
      m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material)) {
      const mat = m.material as THREE.MeshStandardMaterial,
        nm = names[b];
      list.push({ geo: m.geometry, mat, mx: inv.clone().multiply(m.matrixWorld), bone: b, face: head ? cheek : undefined, wet: /^eye/.test(nm) && !mat.name.startsWith('skin') });
      if (nm === 'head') {
        m.geometry.computeBoundingBox();
        fit.top = Math.max(fit.top, q.copy(m.geometry.boundingBox!.max).applyMatrix4(m.matrixWorld).y - headY.y);
      }
    }
    for (const k of [...o.children]) walk(k, b, h, p, head);
  };
  walk(src, 0, nodes[0], new THREE.Vector3(), false);
  // праздничное: спрятано масштабом, пока не вечер
  const deco = PARTY[id],
    R = new Rough(ctx),
    T = new Rough(ctx),
    ry = fit.top;
  if (deco.hat === 'santa') {
    R.add('fur', new THREE.TorusGeometry(0.142, 0.032, 7, 20).rotateX(Math.PI / 2), 0, 0, 0);
    let x = 0,
      y = 0;
    for (const [r1, r0, h, a] of [[0.112, 0.14, 0.07, 0.05], [0.082, 0.112, 0.06, 0.3], [0.05, 0.082, 0.06, 0.75], [0.028, 0.05, 0.06, 1.35]] as const) {
      const g = new THREE.CylinderGeometry(r1, r0, h * 1.25, 14, 1, false).translate(0, h / 2, 0).rotateZ(-a);
      R.add('santa', g, x, y, 0);
      x += Math.sin(a) * h;
      y += Math.cos(a) * h;
    }
    R.add('fur', new THREE.IcosahedronGeometry(0.038, 1), x + 0.02, y - 0.015, 0);
  } else {
    for (let i = 0; i < 5; i++) {
      const a = 0.098 * (1 - i / 5),
        b = 0.098 * (1 - (i + 1) / 5);
      R.add('paper', new THREE.CylinderGeometry(b, a, 0.046, 14, 1, true), 0, 0.023 + i * 0.046, 0, 0, 0, 0, deco.c[i % 2]);
    }
    R.add(deco.tinsel, new THREE.IcosahedronGeometry(0.03, 0), 0, 0.235, 0);
    const r = rng(7);
    for (let i = 0; i < 12; i++) R.add(deco.tinsel, new THREE.ConeGeometry(0.011, 0.045, 3), Math.sin(i * 0.5236) * 0.1, 0.004, Math.cos(i * 0.5236) * 0.1, r() * 3, r() * 3, r() * 3);
  }
  const r = rng(id.length * 91);
  for (let i = 0; i < 74; i++) {
    // мишура вокруг шеи со свисающим концом
    const k = i / 52,
      a = k * Math.PI * 2 + 0.5,
      tail = i >= 52,
      d = (i - 52) * 0.012;
    T.add(
      deco.tinsel,
      new THREE.ConeGeometry(0.011, 0.07, 3),
      tail ? Math.sin(0.5) * 0.125 + (r() - 0.5) * 0.02 : Math.sin(a) * 0.128,
      tail ? -0.045 - d : -0.03 * Math.cos(a) + (r() - 0.5) * 0.016,
      tail ? 0.128 + Math.min(0.035, d * 0.5) : Math.cos(a) * 0.122,
      r() * 6, r() * 6, r() * 6,
    );
  }
  const base = nodes[0],
    inTree = (o: THREE.Object3D) => {
      const v = new THREE.Vector3();
      for (let p: THREE.Object3D | null = o; p && p !== base; p = p.parent) v.add(p.position);
      return v;
    },
    extra = (name: string, parent: string, at: THREE.Vector3, g: THREE.Group, rz = 0) => {
      const b = add(name, n[parent] ?? base, at),
        w = inTree(n[name]);
      g.position.copy(w);
      g.rotation.z = rz;
      g.updateMatrixWorld(true);
      g.traverse(o => {
        const m = o as THREE.Mesh;
        if (m.isMesh) list.push({ geo: m.geometry, mat: m.material as THREE.MeshStandardMaterial, mx: m.matrixWorld.clone(), bone: b });
      });
    };
  extra('party', 'head', new THREE.Vector3(0.03, ry - (deco.hat === 'santa' ? 0.105 : 0.03), -0.01), R.g, -0.1);
  extra('tinsel', 'body', new THREE.Vector3(0, (n.head?.position.y ?? 0.5) - 0.045, 0), T.g);
  const u: FaceU = { uTint: { value: new THREE.Vector4(1, 1, 1, 0) }, uCheek: { value: 0.15 } },
    geo = merge(list, true),
    mesh = new THREE.SkinnedMesh(geo, faceMat(u)),
    // привязка — чистые сдвиги: косточкой служит сам узел
    skel = new THREE.Skeleton(nodes as unknown as THREE.Bone[], nodes.map(o => new THREE.Matrix4().setPosition(inTree(o).negate())));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.35);
  mesh.boundingSphere = geo.boundingSphere;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'person-' + id;
  mesh.bind(skel, new THREE.Matrix4());
  inner.add(mesh);
  // кисть: низ предплечья
  let low = 0;
  const fr = names.indexOf('foreR');
  for (const p of list)
    if (p.bone === fr) {
      p.geo.computeBoundingBox();
      low = Math.min(low, q.copy(p.geo.boundingBox!.min).applyMatrix4(p.mx).y - inTree(nodes[fr]).y);
    }
  const hand = new THREE.Object3D(),
    chest = new THREE.Object3D();
  hand.position.set(0.006, low + 0.075, 0.02);
  (n.foreR ?? base).add(hand);
  chest.position.set(0, (n.head?.position.y ?? 0.5) * 0.42, 0.3);
  (n.body ?? base).add(chest);
  for (const k of ['party', 'tinsel']) n[k].scale.setScalar(1e-4);
  return { root, inner, n, has: k => names.includes(k), u, mesh, top: ry, hand, chest };
}
