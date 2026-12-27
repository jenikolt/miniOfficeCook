// Оболочка: подставка макета, плита с пустотами, полы, стены в три слоя (штукатурка, кирпич, фасад) с открытым срезом.
import * as THREE from 'three';
import { COUNTER, OFFICE, OFFICE_WINDOW, ROOM, WINDOW } from '../core/layout';
import { rng } from '../core/anim';
import type { Ctx } from '../core/types';
import { canvasTex, Kit, type Mat, type Zones } from './kit';
/** Слои стены: граница от чистовой поверхности наружу, м. */
const T = { plaster: 0.025, brick: 0.17, out: 0.205 } as const;
export const WALL_T = T.out;
/** Граница зон по середине перегородки. */
const MID = -3.65;
interface Hole { a: number; b: number; y0: number; y1: number }
const HOLE_R: Hole = { a: WINDOW.z - WINDOW.w / 2, b: WINDOW.z + WINDOW.w / 2, y0: WINDOW.y0, y1: WINDOW.y1 },
  HOLE_O: Hole = { a: OFFICE_WINDOW.x - OFFICE_WINDOW.w / 2, b: OFFICE_WINDOW.x + OFFICE_WINDOW.w / 2, y0: OFFICE_WINDOW.y0, y1: OFFICE_WINDOW.y1 };

function brick() {
  // 0.5 × 0.3 м: два кирпича в ряду, четыре ряда
  const map = canvasTex(256, 160, (x, w, h) => {
    const r = rng(11);
    x.fillStyle = '#d8cfc0';
    x.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++)
      for (let i = -1; i < 3; i++) {
        const l = 52 + r() * 9;
        x.fillStyle = `hsl(${13 + r() * 7} ${34 + r() * 10}% ${l}%)`;
        x.beginPath();
        x.roundRect(i * 128 + (j % 2) * 64 + 4, j * 40 + 4, 120, 32, 5);
        x.fill();
      }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1 / 0.3);
  return new THREE.MeshStandardMaterial({ name: 'brick', map, roughness: 0.9 });
}
/** Полоса стены с проёмами: put(от, до, низ, верх). */
function cut(a: number, b: number, y0: number, y1: number, holes: Hole[], put: (a: number, b: number, y0: number, y1: number) => void) {
  const xs = [...new Set([a, b, ...holes.flatMap(q => [q.a, q.b])])].filter(v => v >= a && v <= b).sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i++) {
    const c = (xs[i] + xs[i + 1]) / 2,
      q = holes.find(h => h.a < c && h.b > c);
    if (!q) put(xs[i], xs[i + 1], y0, y1);
    else {
      if (q.y0 > y0) put(xs[i], xs[i + 1], y0, Math.min(q.y0, y1));
      if (q.y1 < y1) put(xs[i], xs[i + 1], Math.max(q.y1, y0), y1);
    }
  }
}
/** Фасад, плита и откосы — один материал на всё наружное. */
export const facade = (ctx: Ctx) => ctx.mats.tint('wall', 0xdcdad1);
export function buildShell(ctx: Ctx, z: Zones) {
  const K = new Kit(ctx, z.kitchen),
    O = new Kit(ctx, z.office),
    core = brick(),
    out = facade(ctx),
    { z0, z1, h } = ROOM,
    x0 = OFFICE.x0,
    x1 = ROOM.x1;
  // ── задняя стена ──
  const back = (k: Kit, m: Mat, a: number, b: number, y0: number, y1: number, d0: number, d1: number, holes: Hole[] = []) =>
    cut(a, b, y0, y1, holes, (p, q, r, s) => k.span(m, [p, q], [r, s], [z0 - d1, z0 - d0]));
  // кухня: мятная ниша за холодильниками, плитка над столешницей, дальше светлая стена
  const c0 = COUNTER.x0,
    c1 = COUNTER.x1;
  back(K, 'wallAccent', MID, c0, 0, h, 0, T.plaster);
  back(K, 'wall', c0, c1, 0, COUNTER.y, 0, T.plaster);
  back(K, 'tile', c0, c1, COUNTER.y, 1.5, 0, T.plaster);
  back(K, 'wall', c0, c1, 1.5, h, 0, T.plaster);
  back(K, 'wall', c1, x1, 0, h, 0, T.plaster);
  back(O, 'wall', x0, MID, 0, h, 0, T.plaster, [HOLE_O]);
  back(K, core, MID, x1 + T.brick, 0, h, T.plaster, T.brick);
  back(O, core, x0 - T.brick, MID, 0, h, T.plaster, T.brick, [HOLE_O]);
  back(K, out, MID, x1 + T.out, 0, h, T.brick, T.out);
  back(O, out, x0 - T.out, MID, 0, h, T.brick, T.out, [HOLE_O]);
  // ── боковые ──
  const right = (m: Mat, y0: number, y1: number, d0: number, d1: number) =>
    cut(z0 - d0, z1, y0, y1, [HOLE_R], (p, q, r, s) => K.span(m, [x1 + d0, x1 + d1], [r, s], [p, q]));
  // боковая стена отвёрнута от света студии: днём чуть подсвечена, иначе рядом с задней кажется грязной
  const side = ctx.mats.tint('wall', 0xf2ecde) as THREE.MeshStandardMaterial;
  side.emissive?.set(0xf2ecde);
  right(side, 0, h, 0, T.plaster);
  right(core, 0, h, T.plaster, T.brick);
  right(out, 0, h, T.brick, T.out);
  O.span('wall', [x0 - T.plaster, x0], [0, h], [z0, z1]);
  O.span(core, [x0 - T.brick, x0 - T.plaster], [0, h], [z0 - T.plaster, z1]);
  O.span(out, [x0 - T.out, x0 - T.brick], [0, h], [z0 - T.brick, z1]);
  // ── полы и плита ──
  const e = T.out;
  for (const [k, a, b, m] of [[K, MID, x1, 'lino'], [O, x0, MID, 'carpet']] as [Kit, number, number, Mat][]) {
    k.span(m, [a, b], [-0.022, 0], [z0, z1]);
    const l = k === O ? a - e : a,
      r = k === O ? b : b + e;
    k.span('grey', [l, r], [-0.06, -0.022], [z0 - e, z1 - 0.004]);
    k.span(out, [l, r], [-0.205, -0.06], [z0 - e, z1]);
    // пустоты плиты на срезе
    const n = Math.round((r - l) / 0.19);
    for (let i = 0; i < n; i++) k.geo('dark', new THREE.CircleGeometry(0.05, 16).translate(l + ((i + 0.5) * (r - l)) / n, -0.133, z1 + 0.0015));
  }
  // порог в проёме
  K.box('brass', [0.05, 0.006, 0.95], [MID, 0, -0.275], { r: 0.002 });
  // подставка: одна доска под обе зоны, стоит на столе художника (y = -.35), её край совпадает с тенью на столе
  const cx = (x0 + x1) / 2;
  K.span('dark', [x0 - e + 0.03, x1 + e - 0.03], [-0.222, -0.205], [z0 - e + 0.03, z1 - 0.03]);
  K.span('woodDark', [x0 - 0.35, x1 + 0.35], [-0.35, -0.22], [z0 - 0.35, z1 + 0.35], { r: 0.025, cast: true });
  plaque(K, cx, z1 + 0.35);
  // ── плинтусы ──
  const p = 0.07,
    t = 0.014;
  const skirt = (k: Kit, a: number, b: number) => k.span('baseboard', [a, b], [0, p], [z0, z0 + t]);
  skirt(K, MID + 0.05, c0);
  skirt(K, c1, x1);
  skirt(O, x0, MID - 0.05);
  K.span('baseboard', [x1 - t, x1], [0, p], [z0 + t, z1]);
  O.span('baseboard', [x0, x0 + t], [0, p], [z0 + t, z1]);
  return () => {
    side.emissiveIntensity = 0.2 * (1 - ctx.env.mood) + 0.14 * ctx.env.mood * ctx.env.dawn;
  };
}
/** Латунная табличка на подставке, как у настоящего макета. */
function plaque(k: Kit, x: number, z: number) {
  const w = 1.5,
    h = 0.07,
    y = -0.285,
    map = canvasTex(1024, 48, (c, W, H) => {
      c.fillStyle = '#d8b566';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#4a3516';
      c.textAlign = 'center';
      c.font = '700 29px "Golos Text", sans-serif';
      c.fillText('ОФИСНАЯ КУХНЯ · 30 ДЕКАБРЯ 2016 · МАКЕТ 1:12', W / 2, 34, W - 50);
    });
  k.box('brass', [w + 0.02, h + 0.014, 0.01], [x, y - h / 2 - 0.007, z], { r: 0.004 });
  k.geo(new THREE.MeshStandardMaterial({ name: 'plaque', map, roughness: 0.42, metalness: 0.35 }), new THREE.PlaneGeometry(w, h).translate(x, y, z + 0.006));
}
