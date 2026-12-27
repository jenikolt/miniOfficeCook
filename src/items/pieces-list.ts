// Двенадцать шедевров абсурда. Модели — tools/blender/i_pieces_*.py (координаты от точки, где шедевр стоит).
import * as THREE from 'three';
import { ease, rng } from '../core/anim';
import { AT, FREEZER_Y, FRIDGE } from '../core/layout';
import type { Ctx, PieceId, V3 } from '../core/types';
import { rigged, type Paints } from './paint';
import { all, fly, part, wipe, type Built } from './pieces';
type Make = (ctx: Ctx, p: Paints) => Built;
const V = (a: V3) => new THREE.Vector3(...a);
/** Группа в точке мира и доступ к узлам модели; нет узла — пустышка, чтобы игра не падала. */
function base(ctx: Ctx, p: Paints, at: V3, ...models: string[]) {
  const root = new THREE.Group();
  root.position.set(...at);
  for (const m of models) root.add(rigged(ctx, m, p));
  const node = (n: string) => {
    let o = root.getObjectByName(n);
    if (!o) {
      o = new THREE.Group();
      root.add(o);
    }
    return o;
  };
  return { root, node };
}
const treeInSink: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, AT.sink, 'pc_tree_root'),
    tree = new THREE.Group(),
    wire = rigged(ctx, 'pc_tree_wire', p);
  tree.add(ctx.assets.model('tree'), rigged(ctx, 'pc_tree_toys', p), wire);
  tree.scale.setScalar(0.63);
  tree.position.set(0, -0.168, 0.05);
  // над раковиной шкафы: макушка смотрит на зрителя
  tree.rotation.set(0.38, 0.1, 0);
  const note = ctx.paper.make('НЕ ВЫНИМАТЬ!\nона пьёт', 'sticky', { w: 0.3, h: 0.3 });
  note.position.set(0.02, 0.62, 0.44);
  note.rotation.x = -0.26;
  tree.add(note);
  root.add(tree);
  return {
    root,
    pose: 'sink',
    twins: [tree],
    // в ctx.live лежит и сам шедевр с такой же ёлкой: ищем только среди прямых детей
    hide: { until: 2, list: () => [ctx.live.children.find(o => o.name === 'tree')] },
    steps: [
      { target: node('roots'), sec: 1.9, fx: [{ kind: 'drops', at: [0, 0.02, 0.1], n: 14 }], run: all(fly(ctx, node('roots'), { t1: 0.7, arc: 0.4 }), fly(ctx, wire, { t0: 0.2, arc: 0.6, spin: 9 })) },
      {
        target: tree,
        sec: 2.4,
        fx: [{ kind: 'splash', at: [0, 0, 0.1], n: 16 }],
        run: all(k => (note.visible = k <= 0), fly(ctx, tree, { t1: 0.9, arc: 0.7, to: AT.tree, stay: { k: 1 } }), wipe(node('needles'), 0.4, 1), fly(ctx, node('can'), { t0: 0.4 })),
      },
    ],
  };
};
const tapedFridge: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, FRIDGE.right, 'pc_tape'),
    text = ctx.paper.make('ОН\nЗНАЕТ', 'marker', { w: 0.62, h: 0.56, color: 0xf7f2e4 });
  text.position.set(0, 1.1, 0.349);
  root.add(text);
  const wrap = node('wrap'),
    sheet: (k: number) => void = k => {
      const u = ease.io(part(k, 0.15, 0.95));
      text.scale.set(Math.max(0.01, 1 - u), 1, 1);
      text.position.x = 0.28 * u;
      text.visible = u < 1;
    };
  const peel = fly(ctx, wrap, { t0: 0.25, arc: 0.5, spin: 7 });
  return {
    root,
    pose: 'fridges',
    hide: {
      until: 2,
      // записки есть на обеих дверях: нужны те, что на правой
      list: () => {
        const l: THREE.Object3D[] = [],
          b = new THREE.Box3();
        ctx.scene.traverse(o => o.name === 'fridgeNotes' && l.push(o));
        const d = (o: THREE.Object3D) => Math.abs(b.setFromObject(o).getCenter(new THREE.Vector3()).x - FRIDGE.right[0]);
        return l.filter(o => d(o) < 0.36);
      },
    },
    steps: [
      {
        target: wrap,
        sec: 2.2,
        run: all(
          k => {
            peel(k);
            // скотч сперва отходит от корпуса, потом комкается
            const u = part(k, 0, 0.3);
            if (k > 0 && k < 1) {
              wrap.scale.x *= 1 + 0.12 * u;
              wrap.scale.z *= 1 + 0.12 * u;
              wrap.scale.multiplyScalar(1 - 0.72 * ease.io(part(k, 0.2, 0.55)));
            }
          },
          fly(ctx, node('garlic'), { t1: 0.6, arc: 0.3 }),
        ),
      },
      { target: text, sec: 1.6, fx: [{ kind: 'foam', at: [0, 1.2, 0.38], n: 16 }], run: all(sheet, wipe(node('salt'), 0.2, 0.9)) },
    ],
  };
};
const olivierKettle: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, AT.kettle, 'pc_kettle'),
    heap = node('heap');
  // гора больше чайника: видна из-под лампы
  heap.scale.set(1.35, 1.25, 1.35);
  return {
    root,
    pose: 'counter',
    steps: [
      { target: heap, sec: 1.8, fx: [{ kind: 'crumbs', at: [0, 0.32, 0.05], n: 18, color: 0x6fa83d }], run: fly(ctx, heap, { arc: 0.4, spin: 4 }) },
      { target: node('spill'), sec: 1.4, fx: [{ kind: 'foam', at: [-0.05, 0.03, 0.14], n: 12 }], run: wipe(node('spill')) },
    ],
  };
};
const pureeSnowman: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, [FRIDGE.right[0], FREEZER_Y, FRIDGE.right[2] + 0.08], 'pc_snowman'),
    kid = node('kid'),
    note = ctx.paper.make('папа\nвнутри', 'sticky', { w: 0.1, h: 0.1 });
  // под свод морозилки: цилиндр не должен упираться
  node('man').scale.setScalar(0.88);
  node('hat').scale.setScalar(0.88);
  node('hat').position.y -= 0.03;
  kid.position.x += 0.13;
  kid.scale.setScalar(1.6);
  note.position.set(-0.075, 0.055, 0.075);
  note.rotation.set(-0.15, -0.1, 0.06);
  kid.add(note);
  return {
    root,
    pose: 'freezer',
    steps: [
      { target: node('man'), sec: 2.2, fx: [{ kind: 'stars', at: [0, 0.3, 0.1], n: 6 }], run: all(fly(ctx, node('hat'), { t1: 0.55 }), fly(ctx, node('man'), { t0: 0.25, t1: 0.9, arc: 0.25 }), fly(ctx, kid, { t0: 0.45 })) },
      { target: node('puddle'), sec: 1.4, fx: [{ kind: 'foam', at: [0.1, -0.12, 0.6], n: 14 }], run: wipe(node('puddle')) },
    ],
  };
};
const flowerCoffee: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, AT.coffee, 'pc_flowers'),
    b = node('bouquet');
  let shown = -1;
  root.addEventListener('removed', () => {
    shown = -1;
    ctx.entities.equip.coffee.display('КОФЕ?');
  });
  b.scale.setScalar(1.25);
  return {
    root,
    pose: 'coffee',
    tick(_dt, t, s) {
      if (shown !== s) ctx.entities.equip.coffee.display((shown = s) ? 'КОФЕ?' : 'ГОТОВО');
      if (s === 0) b.rotation.z = Math.sin(t * 0.9) * 0.012;
    },
    steps: [
      { target: b, sec: 1.8, fx: [{ kind: 'dust', at: [-0.05, 0.6, 0], n: 14, color: 0x4b3a2d }], run: fly(ctx, b, { arc: 0.45, spin: 1.5 }) },
      { target: node('soil'), sec: 1.4, fx: [{ kind: 'dust', at: [-0.05, 0.1, 0.2], n: 12, color: 0x4b3a2d }], run: wipe(node('soil')) },
    ],
  };
};
/** Зайчики диско-шара: плоскости кухни, по которым они едут. [ось: 0 — стена XY, 1 — пол XZ], x0, x1, y0, y1, глубина. */
const RAYS: [0 | 1, number, number, number, number, number][] = [
  [0, -1.75, 0.95, 1.56, 2.1, -2.062],
  [0, -1.75, 2.1, 0.98, 1.42, -2.38],
  [0, 1.1, 2.4, 1.5, 2.6, -2.38],
  [1, -2.6, 2.3, -1.5, 0.1, 0.008],
];
const discoMicro: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, AT.micro, 'pc_disco'),
    ball = node('ball'),
    dj = node('dj'),
    N = 34,
    spots = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.055, 12),
      new THREE.MeshBasicMaterial({ name: 'зайчики', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }),
      N,
    ),
    R = rng(5),
    q = Array.from({ length: N }, (_, i) => ({ r: RAYS[i % 4], u: R(), v: R(), s: 0.6 + R() * 0.8, k: 0.7 + R() * 0.7 })),
    m = new THREE.Matrix4(),
    e = new THREE.Euler(),
    rot = new THREE.Quaternion(),
    pos = new THREE.Vector3(),
    sc = new THREE.Vector3(),
    colors = [0xff5a4a, 0x59b8ff, 0xffd257, 0x7dff9a, 0xff7ad9].map(c => new THREE.Color(c));
  q.forEach((_, i) => spots.setColorAt(i, colors[i % 5]));
  spots.position.copy(root.position).negate();
  spots.frustumCulled = false;
  spots.renderOrder = 3;
  // касание ловит шедевр, а не зайчика на стене
  spots.raycast = () => {};
  root.add(spots);
  let on = 1;
  dj.scale.setScalar(1.15);
  const y0 = dj.position.y;
  return {
    root,
    pose: 'micro',
    tick(_dt, t, s) {
      if (s > 0) return;
      ball.rotation.y = t * 1.3;
      // разбирают — диджей уже не танцует
      if (on === 1) {
        dj.position.y = y0 + Math.abs(Math.sin(t * 5.2)) * 0.012;
        dj.rotation.z = Math.sin(t * 2.6) * 0.05;
      }
      for (let i = 0; i < N; i++) {
        const a = q[i],
          [ax, x0, x1, b0, b1, d] = a.r,
          u = (a.u + t * 0.045 * a.k) % 1,
          x = x0 + (x1 - x0) * u,
          b = b0 + (b1 - b0) * (0.5 + 0.5 * Math.sin(a.v * 6.28 + t * 0.35 * a.k)),
          z = a.s * Math.min(1, 6 * Math.min(u, 1 - u)) * on;
        rot.setFromEuler(e.set(ax ? -Math.PI / 2 : 0, 0, 0));
        m.compose(pos.set(x, ax ? d : b, ax ? b : d), rot, sc.set(z * 1.25, z, 1));
        spots.setMatrixAt(i, m);
      }
      spots.instanceMatrix.needsUpdate = true;
    },
    steps: [
      {
        target: ball,
        sec: 2,
        fx: [{ kind: 'spark', at: [-0.04, 0.15, 0.2], n: 14 }],
        run: all(k => {
          on = 1 - part(k, 0, 0.4);
          spots.visible = on > 0;
        }, fly(ctx, dj, { t0: 0.05, t1: 0.75, arc: 0.3 }), fly(ctx, ball, { t0: 0.35, arc: 0.12 })),
      },
      { target: node('glitter'), sec: 1.3, fx: [{ kind: 'confetti', at: [0, 0.05, 0.25], n: 18 }], run: wipe(node('glitter')) },
    ],
  };
};
const chairThrone: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, [AT.table[0], 0.75, AT.table[2]], 'pc_throne');
  // трон сдвинут от лампы: она висит ровно над серединой стола
  const X = -0.38;
  // стулья кухни прячутся, а на столе стоят их двойники
  const S: { at: V3; r?: V3 }[] = [
      { at: [X - 0.225, 0, -0.1] },
      { at: [X + 0.225, 0, -0.1] },
      { at: [X, 0.46, -0.06] },
      { at: [0.5, 0.86, -0.06], r: [0, 0.25, Math.PI] },
    ],
    real = (i: number) => ctx.live.getObjectByName('chair' + i),
    home = (i: number) => {
      const c = real(i);
      return c ? c.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(i % 2 ? 1.1 : -0.1, 0, i < 2 ? -0.32 : 1.02);
    },
    runs = S.map((s, i) => {
      const c = ctx.assets.model('chair');
      c.name = 'трон' + i;
      c.position.set(...s.at);
      if (s.r) c.rotation.set(...s.r);
      root.add(c);
      const ry = i < 2 ? 0 : Math.PI;
      return fly(ctx, c, { t0: [0.3, 0.4, 0, 0.12][i], t1: [0.85, 1, 0.55, 0.65][i], arc: 0.45, to: () => home(i), stay: { ry } });
    }),
    crown = node('crown'),
    pillow = node('pillow'),
    top = root.getObjectByName('трон2')!;
  crown.position.set(X, 0.985, -0.02);
  crown.rotation.z = 0.1;
  node('rug').position.x += X;
  pillow.position.set(X, 0.92, -0.04);
  return {
    root,
    pose: 'floor',
    twins: root.children.filter(c => c.name.startsWith('трон')),
    hide: { until: 2, list: () => [0, 1, 2, 3].map(real) },
    steps: [
      { target: crown, sec: 1.6, fx: [{ kind: 'stars', at: [0, 1.1, 0], n: 8 }], run: all(fly(ctx, crown, { t1: 0.7 }), fly(ctx, pillow, { t0: 0.3 })) },
      { target: top, sec: 2.6, run: all(...runs) },
      { target: node('rug'), sec: 1.5, fx: [{ kind: 'crumbs', at: [0, 0.03, 0.3], n: 16 }], run: fly(ctx, node('rug'), { arc: 0.3 }) },
    ],
  };
};
const shubaPrinter: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, AT.printer, 'pc_printer');
  root.rotation.y = Math.PI / 2;
  return {
    root,
    pose: 'office',
    steps: [
      {
        target: node('salad'),
        sec: 2.2,
        fx: [{ kind: 'crumbs', at: [0, 1.05, 0.1], n: 20, color: 0x9c1f55 }],
        run: all(fly(ctx, node('fish'), { t1: 0.65, arc: 0.35, spin: 5 }), fly(ctx, node('salad'), { t0: 0.35, arc: 0.3 })),
      },
      { target: node('sheets'), sec: 1.7, fx: [{ kind: 'paper', at: [0, 0.3, 0.5], n: 12 }], run: fly(ctx, node('sheets')) },
      { target: node('scan'), sec: 1.4, fx: [{ kind: 'foam', at: [0, 0.96, 0.1], n: 14 }], run: all(wipe(node('scan'), 0, 0.7), wipe(node('smear'), 0.3, 1)) },
    ],
  };
};
const frozenBeard: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, [FRIDGE.right[0], FREEZER_Y, FRIDGE.right[2]], 'pc_beard'),
    ice = node('ice'),
    z = ice.position.clone();
  return {
    root,
    pose: 'freezer',
    steps: [
      {
        target: ice,
        sec: 1.8,
        fx: [
          { kind: 'splash', at: [0, 0.2, 0.25], n: 20, color: 0xdff1ff },
          { kind: 'dust', at: [0, 0.2, 0.25], n: 14, color: 0xffffff },
        ],
        run: k => {
          // колют: вздрагивает, потом осыпается
          const u = ease.in(part(k, 0.45, 1)),
            h = k > 0 && k < 0.5 ? Math.sin(k * 60) * 0.006 : 0;
          ice.position.set(z.x + h, z.y - 0.08 * u, z.z);
          ice.scale.set(1 + 0.1 * u, Math.max(0.02, 1 - u), 1 + 0.1 * u);
          ice.visible = u < 1;
        },
      },
      { target: node('beard'), sec: 1.9, fx: [{ kind: 'drops', at: [0, -0.1, 0.5], n: 14 }], run: all(fly(ctx, node('beard'), { t1: 0.75, arc: 0.4 }), wipe(node('puddle'), 0.4, 1)) },
    ],
  };
};
const sausageLamp: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, AT.lamp, 'pc_lamp'),
    g = node('garland'),
    s = node('spiral'),
    // трут весь абажур, а не отдельные пятна: невидимая мишень вокруг него
    shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.24, 12).translate(0, 0.1, 0));
  shade.visible = false;
  root.add(shade);
  return {
    root,
    pose: 'counter',
    tick(_dt, t, n) {
      if (n === 0) g.rotation.y = Math.sin(t * 0.5) * 0.05;
    },
    steps: [
      { target: g, sec: 2.2, fx: [{ kind: 'drops', at: [0, -0.1, 0.1], n: 10, color: 0xf2c53d }], run: all(fly(ctx, g, { t1: 0.65, arc: 0.1, spin: 6 }), fly(ctx, s, { t0: 0.3, arc: 0.2, spin: 12 })) },
      { target: shade, sec: 1.6, fx: [{ kind: 'foam', at: [0, 0.1, 0.2], n: 16 }], run: all(wipe(node('grease'), 0, 0.7), wipe(node('drips'), 0.3, 1)) },
    ],
  };
};
const foodOffice: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, [AT.table[0], 0.75, AT.table[2]], 'pc_office'),
    people = node('people');
  root.scale.setScalar(1.3);
  root.position.z -= 0.02;
  return {
    root,
    pose: 'table',
    steps: [
      { target: people, sec: 1.8, fx: [{ kind: 'hearts', at: [0, 0.12, 0], n: 6 }], run: fly(ctx, people, { arc: 0.4 }) },
      { target: node('desks'), sec: 2, fx: [{ kind: 'crumbs', at: [0, 0.05, 0.1], n: 26 }], run: all(fly(ctx, node('desks'), { t1: 0.7 }), fly(ctx, node('floor'), { t0: 0.35, arc: 0.2 })) },
    ],
  };
};
const mugPyramid: Make = (ctx, p) => {
  const { root, node } = base(ctx, p, [AT.table[0], 0.75, AT.table[2]], 'pc_book'),
    // тридцать шесть кружек: 16 + 12 + 6 + 2
    ROWS: [number, number][] = [[4, 4], [4, 3], [3, 2], [2, 1]],
    K = 1.2,
    STEP = 0.09 * K,
    H = 0.091 * K,
    R = rng(12),
    tints = [0xffffff, 0xffffff, 0xe8b4a8, 0xa9c9dc, 0xf0d890, 0xb8d4b0, 0xf4efe2, 0xd66a5c, 0x7fa9c9].map(c => new THREE.Color(c));
  const src = rigged(ctx, 'pc_mug', p).getObjectByName('solid') as THREE.Mesh | undefined,
    list: { p: THREE.Vector3; ry: number; l: number; d: number; to: THREE.Vector3 }[] = [];
  ROWS.forEach(([nx, nz], l) => {
    for (let i = 0; i < nx * nz; i++)
      list.push({
        p: new THREE.Vector3(((i % nx) - (nx - 1) / 2) * STEP + (R() - 0.5) * 0.006, l * H, (Math.floor(i / nx) - (nz - 1) / 2) * STEP + (R() - 0.5) * 0.006),
        ry: Math.PI / 4 + (Math.floor(R() * 4) * Math.PI) / 2 + (R() - 0.5) * 0.3,
        l,
        d: R(),
        to: new THREE.Vector3(AT.cabinets[0] - 1.1 + R() * 2.2, AT.cabinets[1] + 0.12 + R() * 0.3, AT.cabinets[2] + 0.2).sub(root.position),
      });
  });
  const mugs = new THREE.InstancedMesh(src?.geometry ?? new THREE.CylinderGeometry(0.04, 0.04, 0.09, 12).translate(0, 0.045, 0), src ? p.inst : ctx.mats.get('ceramic'), list.length),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    pos = new THREE.Vector3(),
    sc = new THREE.Vector3(),
    // круги от кружек: по одному на каждую, честно
    rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.036, 0.043, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ name: 'круги', color: 0x6b3a1c, transparent: true, opacity: 0.6, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 36);
  let kk = 0;
  mugs.castShadow = mugs.receiveShadow = true;
  mugs.frustumCulled = false;
  list.forEach((_, i) => mugs.setColorAt(i, tints[Math.floor(R() * tints.length)]));
  root.add(mugs);
  const place = () => {
    list.forEach((a, i) => {
      // сверху вниз: ряд за рядом
      const t0 = (3 - a.l) * 0.17 + a.d * 0.14,
        k = part(kk, t0, t0 + 0.35),
        e = ease.io(k);
      pos.lerpVectors(a.p, a.to, e);
      pos.y += Math.sin(Math.PI * e) * 0.35;
      m.compose(pos, q.setFromAxisAngle(up, a.ry + e * 5), sc.setScalar(k >= 1 ? 0 : K * (1 - 0.75 * part(k, 0.8, 1))));
      mugs.setMatrixAt(i, m);
    });
    mugs.instanceMatrix.needsUpdate = true;
    mugs.visible = kk < 1;
    // рамка по нынешнему виду: по ней ловится касание
    mugs.boundingSphere = null;
  };
  list.forEach((a, i) => {
    const low = a.l === 0;
    pos.set(low ? a.p.x : (R() - 0.5) * 1.1, 0.0015 + i * 0.00002, low ? a.p.z : (R() - 0.5) * 0.5);
    rings.setMatrixAt(i, m.compose(pos, q.identity(), sc.setScalar(low ? 1 : 0.9 + R() * 0.2)));
  });
  root.add(rings);
  const film = rings.material as THREE.MeshStandardMaterial,
    set = (k: number) => {
      kk = k;
      place();
    },
    book = node('pc_book');
  book.position.y = ROWS.length * H;
  book.rotation.y = 0.12;
  place();
  return {
    root,
    pose: 'table',
    steps: [
      { target: book, sec: 1.5, fx: [{ kind: 'stars', at: [0, 0.55, 0], n: 8 }], run: fly(ctx, book, { arc: 0.3, spin: 1 }) },
      { target: mugs, sec: 3.6, run: set },
      {
        target: rings,
        sec: 1.6,
        fx: [{ kind: 'foam', at: [0, 0.03, 0.1], n: 18 }],
        run: k => {
          film.opacity = 0.6 * (1 - k);
          rings.visible = k < 1;
        },
      },
    ],
  };
};
export const BUILD: Record<PieceId, Make> = { treeInSink, tapedFridge, olivierKettle, pureeSnowman, flowerCoffee, discoMicro, chairThrone, shubaPrinter, frozenBeard, sausageLamp, foodOffice, mugPyramid };
