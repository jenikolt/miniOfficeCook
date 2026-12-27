// Ёлка: модель модельера, игрушки офиса, мишура и гирлянда. Всё в группе 'tree' (ctx.live): прятать целиком.
import * as THREE from 'three';
import { AT } from '../core/layout';
import { rng } from '../core/anim';
import { fuse } from './atlas';
import { tinsel, type Lights } from './garland';
import type { Kit } from './kit';
const BANDS = 24,
  SECT = 18,
  TOP = 1.75;
export function createTree(kit: Kit, lights: Lights) {
  const { ctx } = kit,
    root = new THREE.Group(),
    has = ctx.assets.has('tree'),
    tree = has ? ctx.assets.model('tree') : new THREE.Group();
  root.name = 'tree';
  if (!has) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 20).translate(0, 0.95, 0), ctx.mats.get('fir'));
    m.castShadow = true;
    tree.add(m);
  }
  root.position.set(AT.tree[0], 0, AT.tree[2]);
  root.add(tree);
  ctx.live.add(root);
  root.updateWorldMatrix(true, true);
  // докуда достают ветки на каждой высоте и с каждой стороны
  const reach = Array.from({ length: BANDS }, () => new Float32Array(SECT)),
    v = new THREE.Vector3();
  let top = 0;
  tree.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).sub(root.position);
      top = Math.max(top, v.y);
      const b = Math.min(BANDS - 1, Math.max(0, Math.floor((v.y / TOP) * BANDS))),
        s = Math.floor(((Math.atan2(v.z, v.x) + Math.PI * 2) / (Math.PI * 2)) * SECT) % SECT;
      reach[b][s] = Math.max(reach[b][s], Math.hypot(v.x, v.z));
    }
  });
  if (!has) for (let b = 0; b < BANDS; b++) reach[b].fill(Math.max(0.03, 0.5 * (1 - (b / BANDS) * 1.02)));
  const rad = (y: number, a: number) => {
    const b = Math.min(BANDS - 1, Math.max(0, Math.floor((y / TOP) * BANDS))),
      s = Math.floor((((a % 6.2832) + 6.2832) / 6.2832) * SECT) % SECT;
    return Math.max(reach[b][s], (reach[b][(s + 1) % SECT] + reach[b][(s + SECT - 1) % SECT]) / 2);
  };
  const at = (y: number, a: number, k = 1, add = 0) => {
    const r = rad(y, a) * k + add;
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  };
  const toys = new THREE.Group(),
    R = rng(31),
    spiral = (y0: number, y1: number, turns: number, k: number, ph: number, n: number) => {
      const P: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = ph + t * turns * Math.PI * 2;
        // средний радиус по соседям, чтобы гирлянда не прыгала по веткам
        const y = y0 + (y1 - y0) * t,
          r = (rad(y, a) + rad(y, a + 0.5) + rad(y, a - 0.5) + rad(y + 0.06, a) + rad(y - 0.06, a)) / 5;
        P.push(new THREE.Vector3(Math.cos(a) * r * k, y + Math.sin(i * 1.9) * 0.012, Math.sin(a) * r * k));
      }
      return P;
    };
  const wire = new THREE.Group(),
    first = spiral(0.36, 1.5, 5, 0.94, 0.6, 64).map(p => p.add(root.position));
  lights.string(first, 0.092, wire);
  wire.position.copy(root.position).negate();
  toys.add(wire);
  toys.add(tinsel(kit, spiral(0.46, 1.42, 3.2, 0.96, 2.4, 40), 0xf0c040, 0.03, 7, 120));
  // шары по золотому углу, дальше — именные игрушки со стороны зрителя
  const ball = kit.flat(new THREE.SphereGeometry(1, 14, 10)),
    cap = kit.flat(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 7).translate(0, 1.05, 0)),
    HUE = [0xc9181a, 0xe8ae2a, 0x2559b8, 0xc9181a, 0xe8ae2a].map(c => new THREE.Color(c));
  for (let i = 0; i < 30; i++) {
    const y = 0.42 + 1.05 * Math.pow(i / 29, 1.15),
      a = i * 2.39996 + 0.35,
      s = 0.034 - 0.011 * (i / 29) + R() * 0.004,
      p = at(y, a, 0.93);
    p.y -= s;
    for (const m of [kit.mesh(ball.clone(), 1, HUE[i % 5]), kit.mesh(cap.clone(), 0.6, new THREE.Color(0xd9b260))]) {
      m.position.copy(p);
      m.scale.setScalar(s);
      toys.add(m);
    }
  }
  const TOYS = ['toy_ginger', 'toy_disc', 'toy_cane', 'toy_teabag', 'toy_cone', 'toy_icicle', 'toy_chain'];
  for (let i = 0; i < 27; i++) {
    const y = 0.4 + 1.02 * (i / 26),
      a = 0.9 + i * 1.94,
      p = at(y, a, 1, 0.006),
      g = kit.model(TOYS[i % TOYS.length], {}, toys);
    g.position.copy(p);
    g.rotation.y = Math.PI / 2 - a + (R() - 0.5) * 0.7;
    g.scale.setScalar(1.15 - (i / 26) * 0.35);
  }
  // звезда набекрень: выше Артур не достал
  const star = kit.model('toy_star', { rz: -13 }, toys, /^$/),
    tip = (has ? top : 1.74) - 0.05;
  star.position.set(0, tip, 0);
  star.updateMatrix();
  // звезда краской, а светят лампочки на лучах
  for (let i = 0; i < 5; i++) {
    const a = ((90 + i * 72) * Math.PI) / 180;
    lights.bulb(new THREE.Vector3(Math.cos(a) * 0.092, 0.12 + Math.sin(a) * 0.092, 0.008).applyMatrix4(star.matrix).add(root.position), 0xffd070);
  }
  lights.bulb(new THREE.Vector3(0, 0.12, 0.03).applyMatrix4(star.matrix).add(root.position), 0xffd070);
  const f = fuse(toys, 'treeToys');
  root.add(f); // тень даёт сама ёлка
  kit.tap(
    'tree',
    'Ёлка',
    [
      'Диски повесил Гена, скрепки — бухгалтерия, чайные пакетики — бедность.',
      'Звезда чуть набекрень. Артур сказал, что так динамичнее, и закрыл сделку со стремянкой.',
      'Пряничный человечек в галстуке. Уже третий год сотрудник месяца.',
      'Ёлка искусственная, иголки сыплются настоящие. Никто не может объяснить.',
    ],
    [0.75, 1.35, 0.75],
    [0, 1.05, 0],
    root,
  );
  // под ёлкой: ватный дед и коробки
  const P = (n: string, x: number, z: number, ry: number, k = 1) => kit.model(n, { at: [x, 0, z], ry, k });
  P('ded_moroz', 2.52, 1.62, -14, 1.02);
  P('gift_m', 3.02, 1.74, 14, 0.95);
  P('gift_s', 3.38, 1.6, -30, 1);
  P('gift_t', 3.4, 0.72, 20, 0.9);
  kit.tap('ded', 'Ватный Дед Мороз', ['Дед Мороз 1974 года выпуска. Старше его в этом офисе только Зинины тряпки.', 'Смотрит на холодильники. Видел, кто ел. Молчит.'], [0.28, 0.44, 0.24], [2.52, 0.22, 1.62]);
  kit.tap('gifts', 'Подарки', ['Коробки пустые, для красоты. Костик проверил. Дважды.', 'На бирке: «Сотруднику от коллектива». Внутри чек и скрепка.'], [0.75, 0.24, 0.4], [3.2, 0.12, 1.68]);
  return { root, wire };
}
