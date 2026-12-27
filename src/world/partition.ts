// Стеклянная перегородка с проёмом. Кухонная сторона — ровно x = -3.6: на неё ложатся пятна зоны partition.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR, ROOM } from '../core/layout';
import type { Ctx } from '../core/types';
import { Kit, type Zones } from './kit';
const X = DOOR.x,
  W = 0.09,
  TOP = 2.7,
  KICK = 0.3,
  FROST = 0.78;
export function buildPartition(ctx: Ctx, zones: Zones) {
  const k = new Kit(ctx, zones.kitchen),
    { z0, z1 } = ROOM,
    q = 0.045;
  const post = (z: number, y1 = TOP) => k.box('aluFrame', [W, y1, q], [X, 0, z], { r: 0.006, cast: true }),
    rail = (a: number, b: number, y: number, h = q) => k.span('aluFrame', [X - W / 2 + 0.002, X + W / 2 - 0.002], [y, y + h], [a, b], { cast: true });
  const d0 = DOOR.z0 - q / 2,
    d1 = DOOR.z1 + q / 2,
    bays: [number, number][] = [[z0 + q / 2, -1.6], [-1.6, d0], [d1, z1 - q / 2]];
  [...new Set(bays.flat())].forEach(z => post(z));
  rail(z0, z1, TOP - q);
  const clear: THREE.BufferGeometry[] = [],
    frost: THREE.BufferGeometry[] = [];
  const pane = (list: THREE.BufferGeometry[], a: number, b: number, y0: number, y1: number) =>
    list.push(new THREE.PlaneGeometry(b - a, y1 - y0).rotateY(Math.PI / 2).translate(X + W / 2 - 0.012, (y0 + y1) / 2, (a + b) / 2));
  for (const [a, b] of bays) {
    k.span('wallAccent', [X - 0.03, X + 0.03], [0.02, KICK], [a, b], { cast: true });
    rail(a, b, 0, 0.03);
    rail(a, b, KICK - q / 2);
    rail(a, b, DOOR.h);
    pane(frost, a, b, KICK, FROST);
    pane(clear, a, b, FROST, DOOR.h);
    pane(clear, a, b, DOOR.h, TOP);
  }
  // над проёмом: ригель и фрамуга
  rail(d0, d1, DOOR.h, 0.06);
  pane(clear, d0, d1, DOOR.h, TOP);
  // доводить нечего: дверь сняли в 2009-м, остались петли
  for (const y of [0.35, 1.05, 1.8]) k.box('steel', [0.02, 0.09, 0.012], [X + 0.03, y, DOOR.z0 + 0.004], { r: 0.003 });
  k.geo('glass', mergeGeometries(clear));
  k.geo('glassFrost', mergeGeometries(frost));
}
