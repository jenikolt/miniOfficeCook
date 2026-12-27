// Неподвижная мебель кухни и офиса по layout.ts. Узлы, которые двигает аниматор, остаются живыми.
import * as THREE from 'three';
import { AT, COUNTER, DESKS, OFFICE, ROOM, SPOTS } from '../core/layout';
import type { Ctx } from '../core/types';
import { buildChairs } from './chairs';
import { compact, Kit, type Zones } from './kit';
const PI = Math.PI;
export function buildFurniture(ctx: Ctx, zones: Zones) {
  const K = new Kit(ctx, zones.kitchen),
    O = new Kit(ctx, zones.office);
  // ── кухня ──
  K.model('counter', [(COUNTER.x0 + COUNTER.x1) / 2, 0, (COUNTER.z0 + COUNTER.z1) / 2], 0, { keep: ['doorL', 'doorR'] });
  const tap = ctx.assets.model('faucet');
  tap.name = 'faucet';
  tap.userData.dynamic = true;
  const lever = tap.getObjectByName('lever');
  if (lever) compact(ctx, lever, { steel: 'chrome' }, false);
  compact(ctx, tap.children[0] ?? tap, { steel: 'chrome' });
  tap.position.set(AT.sink[0], AT.sink[1], AT.sink[2] - 0.245);
  ctx.fixed.add(tap);
  K.model('cabinets', [...AT.cabinets], 0, { keep: ['cab0', 'cab1', 'cab2', 'cab3'] });
  // сушилка живёт на шкафах: на столешнице ей места не нашлось
  K.model('dish_rack', [-1.25, AT.cabinets[1] + 0.65, -2.23], 0.08);
  K.model('table', [...AT.table]);
  const chairs = buildChairs(ctx);
  // лампа: провод модели уходит вверх на метр, над потолочной балкой он не нужен
  K.model('lamp', [...AT.lamp], 0, { edit: g => clampY(g, BEAM_Y) });
  K.model('stool_folded', [ROOM.x1 - 0.12, 0, -2.05], -PI / 2);
  // ── офис ──
  DESKS.forEach((d, i) => {
    // локально: +Z — к сидящему
    const D = O.at(d.at[0], 0, d.at[2], (d.ry * PI) / 180 + PI),
      y = 0.74,
      m = i % 2 ? 1 : -1;
    D.model('desk', [0, 0, 0]);
    D.model('monitor', [0.02 * m, y, 0.02], 0.12 * m);
    D.model('keyboard_mouse', [0.03 * m, y, 0.21], 0.03 * m);
    D.model('pc', [0.42 * m, 0, 0.02], 0);
    D.model('desk_phone', [-0.44 * m, y, 0.12], 0.3 * m);
    const s = SPOTS[`desk${i}` as 'desk0'];
    O.model('office_chair', [s.at[0], 0, s.at[1]], (s.ry * PI) / 180 + [0.1, -0.16, 0.12, -0.08][i]);
  });
  O.model('printer', [...AT.printer], PI / 2);
  O.model('cabinet_files', [OFFICE.x0 + 0.225, 0, -1.85], PI / 2);
  O.model('cabinet_files', [OFFICE.x0 + 0.225, 0, 1.45], PI / 2);
  O.model('cooler', [-3.92, 0, -2.16], 0);
  return chairs;
}
/** Высота потолочных балок: на них держатся лампа и светильники. */
export const BEAM_Y = 2.74;
function clampY(g: THREE.BufferGeometry, y: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > y) p.setY(i, y);
}
