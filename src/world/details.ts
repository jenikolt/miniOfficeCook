// Мелочи здания: светильники на консолях, короба и розетки, вентиляция, рубильник, наружный блок кондиционера.
import * as THREE from 'three';
import { AT, OFFICE, OFFICE_WINDOW, ROOM } from '../core/layout';
import { tapBox } from '../core/taps';
import type { Ctx } from '../core/types';
import { BEAM_Y } from './furniture';
import { Kit, type Zones } from './kit';
import { WALL_T } from './shell';
export function buildDetails(ctx: Ctx, zones: Zones) {
  const K = new Kit(ctx, zones.kitchen),
    O = new Kit(ctx, zones.office),
    { z0, x1 } = ROOM;
  // ── потолка нет, от него остались две балки и светильники на консолях ──
  const glow = (ctx.mats.get('glowLamp') as THREE.MeshStandardMaterial).clone();
  glow.name = 'glowCeiling';
  const swap = (g: THREE.Object3D, from: number) => {
    // светильники живут своим накалом: утром 31 декабря верхний свет выключен
    for (const m of g.children.slice(from) as THREE.Mesh[]) {
      m.castShadow = false; // тень от висящего в воздухе светильника выглядит ошибкой
      if ((m.material as THREE.Material)?.name === 'glowLamp') m.material = glow;
    }
  };
  const arm = (k: Kit, x: number, z: number, t = 0.034) => {
    k.box('white', [t, t * 0.85, z - z0], [x, BEAM_Y, (z + z0) / 2], { r: 0.006 });
    k.box('white', [0.1, 0.1, 0.012], [x, BEAM_Y - 0.035, z0 + 0.006], { r: 0.004 });
  };
  const lamp = (k: Kit, x: number, z: number) => {
    const n = k.zone.children.length;
    k.model('ceiling_lamp', [x, BEAM_Y - 0.08, z]);
    swap(k.zone, n);
    for (const s of [-0.38, 0.38]) arm(k, x + s, z + 0.12);
  };
  lamp(K, -2.78, -1.85);
  lamp(K, 2.35, -1.85);
  lamp(O, -5.8, -1.85);
  arm(K, AT.lamp[0], AT.lamp[2] + 0.02, 0.014); // тонкий прут: перед ним висит гирлянда декоратора
  // ── розетки и короба ──
  const socket = (k: Kit, x: number, y: number, z: number, ry = 0, n = 1) => {
    const L = k.at(x, y, z, ry);
    L.box('plasticWhite', [0.075 * n + 0.008, 0.083, 0.01], [0, -0.04, 0.005], { r: 0.003 });
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 0.075;
      L.geo('grey', new THREE.CircleGeometry(0.023, 16).translate(u, 0.0015, 0.0108));
      for (const s of [-0.009, 0.009]) L.geo('black', new THREE.CircleGeometry(0.0035, 8).translate(u + s, 0.0015, 0.0114));
    }
  };
  socket(K, 1.24, 1.13, z0, 0, 2);
  socket(K, 2.08, 1.13, z0);
  socket(K, x1, 0.3, 1.35, -Math.PI / 2, 2);
  // короб по стене офиса на высоте столов и спуски к розеткам
  O.box('plasticWhite', [2.75, 0.05, 0.022], [-5.6, 0.72, z0 + 0.011], { r: 0.004 });
  O.box('plasticWhite', [0.03, 2.03, 0.018], [-4.12, 0.77, z0 + 0.009], { r: 0.004 });
  for (const x of [-6.6, -5.0]) socket(O, x, 0.62, z0, 0, 2);
  for (const z of [0.55, 0.9]) socket(O, OFFICE.x0, 0.3, z, Math.PI / 2, 2);
  K.box('plasticWhite', [0.03, h(1.5, 2.8), 0.018], [2.08, 1.18, z0 + 0.009], { r: 0.004 });
  // выключатель у проёма кухни, на стене за бойлером его никто не находит
  K.box('plasticWhite', [0.08, 0.08, 0.012], [2.3, 1.15, z0 + 0.006], { r: 0.004 });
  K.box('white', [0.05, 0.056, 0.008], [2.3, 1.162, z0 + 0.014], { r: 0.003 });
  // ── вентиляция над холодильниками ──
  const v = K.at(-2.6, 2.2, z0);
  v.box('white', [0.5, 0.26, 0.018], [0, 0, 0.009], { r: 0.005 });
  v.box('dark', [0.44, 0.2, 0.004], [0, 0.03, 0.019]);
  for (let i = 0; i < 7; i++) v.geo('white', new THREE.BoxGeometry(0.44, 0.006, 0.026).rotateX(0.6).translate(0, 0.045 + i * 0.028, 0.022));
  // ── снаружи: блок кондиционера, чтобы боковой вид не был пустой стеной ──
  const a = K.at(x1 + WALL_T, 0.55, 1.35, Math.PI / 2);
  a.box('white', [0.72, 0.5, 0.24], [0, 0, 0.16], { r: 0.02, cast: true });
  a.geo('dark', new THREE.CircleGeometry(0.19, 28).translate(-0.12, 0.25, 0.2815));
  for (const r of [0.07, 0.13, 0.19]) a.geo('grey', new THREE.TorusGeometry(r, 0.006, 5, 24).translate(-0.12, 0.25, 0.284));
  for (const s of [-0.25, 0.25]) a.box('steel', [0.03, 0.03, 0.3], [s, -0.03, 0.15]);
  a.box('snow', [0.7, 0.05, 0.23], [0, 0.49, 0.16], { r: 0.024 });
  a.cyl('white', 0.02, 1.2, [0.42, 0.2, 0.03], { seg: 8 });
  // ── касания ──
  let i = 0;
  const views = [
    'Снег идёт с обеда. Дворник смотрит на него как на личного врага.',
    'Там город, пробки, корпоративы. А тут тепло и пахнет чьей-то едой.',
    'До Нового года чуть больше суток. Во дворе уже кто-то испытывает салют.',
  ];
  for (const [id, size, at] of [
    ['w:window', [0.1, 1.3, 1.8], [x1, 1.65, -0.5]],
    ['w:window2', [2.5, 1.3, 0.1], [OFFICE_WINDOW.x, 1.65, z0]],
  ] as [string, [number, number, number], [number, number, number]][])
    ctx.taps.add({
      id,
      obj: tapBox(ctx.live, size, at),
      label: 'Окно',
      say: () => (ctx.env.mood > 0.5 ? 'Город спит. Только в девятиэтажке напротив кто-то уже режет оливье.' : views[i++ % views.length]),
    });
  ctx.taps.add({
    id: 'w:radiator',
    obj: tapBox(ctx.live, [0.14, 0.6, 1.5], [x1 - 0.09, 0.45, -0.5]),
    label: 'Батарея',
    say: 'Два положения: «Африка» и «сломана». Сегодня Африка.',
  });
  return () => {
    glow.emissiveIntensity = 0.05 + 1.35 * (1 - ctx.env.mood);
  };
}
const h = (a: number, b: number) => b - a + 0.32;
