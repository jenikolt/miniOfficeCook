// Реквизит жестов: телефон у уха, вилка, стаканчик, бокал, микрофон, швабра. Одна сетка на вещь, геометрия общая.
import * as THREE from 'three';
import type { Act, Ctx } from '../core/types';
import { meld, Rough, take } from './mix';
export type PropId = 'phone' | 'fork' | 'cup' | 'glass' | 'mic' | 'mop' | 'box';
export const PROP: Partial<Record<Act, PropId>> = { phone: 'phone', eat: 'fork', drink: 'cup', toast: 'glass', sing: 'mic', mop: 'mop', carry: 'box' };
const cache = new Map<PropId, THREE.Group>();
export function prop(ctx: Ctx, id: PropId): THREE.Object3D {
  let g = cache.get(id);
  if (!g) {
    const r = new Rough(ctx);
    if (id === 'phone') r.box('plasticBlack', 0.012, 0.15, 0.072, 0, -0.03, 0).box('glowScreen', 0.003, 0.125, 0.062, 0.008, -0.018, 0);
    if (id === 'fork') {
      r.box('steel', 0.01, 0.006, 0.15, 0, 0.0, 0.05);
      for (const x of [-0.011, 0, 0.011]) r.box('steel', 0.005, 0.005, 0.045, x, 0, 0.145);
      r.add('foodGold', new THREE.IcosahedronGeometry(0.02, 0), 0, 0.006, 0.165);
    }
    if (id === 'cup') r.cyl('paper', 0.036, 0.027, 0.085, 0, -0.04, 0.03).cyl('fridgeRed', 0.0345, 0.031, 0.03, 0, -0.01, 0.03).cyl('liquidBrown', 0.032, 0.032, 0.004, 0, 0.036, 0.03);
    if (id === 'glass') r.cyl('ceramic', 0.024, 0.026, 0.005, 0, -0.06, 0.03).cyl('ceramic', 0.005, 0.005, 0.07, 0, -0.055, 0.03).cyl('liquidGold', 0.024, 0.012, 0.09, 0, 0.012, 0.03).cyl('ceramic', 0.0255, 0.024, 0.02, 0, 0.1, 0.03, 14, true);
    if (id === 'mic') r.cyl('plasticBlack', 0.016, 0.011, 0.13, 0, -0.05, 0.02).add('steel', new THREE.SphereGeometry(0.027, 12, 8), 0, 0.095, 0.02);
    if (id === 'box') r.box('cardboard', 0.32, 0.2, 0.24, 0, -0.1, 0).box('foodGold', 0.05, 0.202, 0.242, 0, -0.1, 0);
    g = r.g;
    if (id === 'mop') {
      const m = take(ctx, 'tool_mop', q => q.cyl('plasticBlue', 0.012, 0.012, 1.3, 0, 0.05, 0).cyl('ceramic', 0.09, 0.12, 0.07));
      m.position.set(-0.06, -0.72, 0.3);
      m.rotation.set(-0.36, 0, 0.1);
      g.add(m);
    }
    meld(g);
    cache.set(id, g);
  }
  return g.clone();
}
