// Наполнение холодильников: что сегодня принесли, забыли и подписали.
import type { FridgeId, Thing } from '../schema';
import { WIDE } from '../../core/looks';
import { FOODS, SEREGA, type FoodDef } from '../content/food';
import type { World } from './world';

const SHELVES = 4, COLS = 3, DEPTHS = 3;
/** Чаще остальных: на этих вещах держатся ситуации. */
const OFTEN: Record<string, number> = { cake: 6, olivier: 4, holodetsBox: 5, miraBowl: 5, bossBroc: 5, puree: 5, pulse: 4, genaPasta: 2, internRice: 2, granny: 2.5, fishHek: 2.5, kombucha: 2.5, cutlets: 2, champagne: 2.2, mandarins: 2, caviar: 2, greenBox: 2.5, genaV1: 2.5, foilDuck: 1.6, popcorn: 1.8, pot: 1.8 };
const swappable = (d: FoodDef) => d.look.startsWith('box') && !!d.label;
const wide = (d: FoodDef) => WIDE[d.look] ?? 1;

function choose(w: World, side: FridgeId, wides: number, singles: number): FoodDef[] {
  const pool = FOODS.filter(f => f.side === side),
    out: FoodDef[] = [];
  const take = (n: number, ok: (f: FoodDef) => boolean) => {
    for (let i = 0; i < n; i++) {
      const f = w.rnd.weigh(pool.filter(p => ok(p) && !out.includes(p)), p => OFTEN[p.id] ?? 1);
      if (f) out.push(f);
    }
  };
  take(wides, f => wide(f) > 1);
  // Без пары одинаковых контейнеров этикетки менять не с чем.
  if (side === 'left') {
    take(2, f => f.look === 'boxBlue');
    take(2, f => f.look === 'boxGreen');
  }
  // Не больше двух предметов одного вида подряд: полка читается.
  while (out.length < wides + singles) take(1, f => wide(f) === 1 && (out.filter(o => o.look === f.look).length < 2 || swappable(f)));
  return out;
}

function place(w: World, side: FridgeId, defs: FoodDef[]) {
  const busy = new Set<string>(),
    key = (s: number, c: number, d: number) => `${s}${c}${d}`;
  const put = (f: FoodDef, shelf: number, col: number, depth: number) => {
    const k = wide(f) as 1 | 2 | 3;
    // Широкое занимает полку на всю глубину.
    for (let c = col; c < col + k; c++) for (let d = 0; d < DEPTHS; d++) if (k > 1 || d === depth) busy.add(key(shelf, c, d));
    const fresh = Math.round(w.rnd.range(f.fresh[0], f.fresh[1])),
      at = { fridge: side, shelf, col, depth, wide: k };
    const t = w.add(
      { name: f.name, look: f.look, owner: f.owner, label: f.label, note: f.note, fresh, nose: fresh < 40 && f.old ? f.old : f.nose, tags: [...f.tags], food: f.food, at: { ...at }, ...(swappable(f) ? { swappable: true } : {}), ...(f.tint === undefined ? {} : { tint: f.tint }) },
      f.id,
    );
    w.home.set(t.uid, at);
  };
  const shelves = w.rnd.shuffle([0, 1, 2, 3]),
    singles = defs.filter(f => wide(f) === 1);
  for (const f of defs.filter(f => wide(f) > 1)) put(f, shelves.pop()!, w.rnd.int(0, COLS - wide(f)), 1);
  if (side === 'right') {
    // Серёга ждёт у задней стенки, перед ним две вещи.
    const shelf = shelves[0],
      col = w.rnd.int(0, COLS - 1);
    put(SEREGA, shelf, col, 2);
    put(singles.pop()!, shelf, col, 1);
    put(singles.pop()!, shelf, col, 0);
  }
  const cells: [number, number, number][] = [];
  for (let s = 0; s < SHELVES; s++) for (let c = 0; c < COLS; c++) for (let d = 0; d < DEPTHS; d++) cells.push([s, c, d]);
  for (const f of singles) {
    const cell = w.rnd.weigh(cells.filter(([s, c, d]) => !busy.has(key(s, c, d))), ([, , d]) => [6, 3, 1][d])!;
    put(f, ...cell);
  }
}
export function stock(w: World) {
  place(w, 'left', choose(w, 'left', 2, w.rnd.int(11, 13)));
  place(w, 'right', choose(w, 'right', w.rnd.int(0, 2), w.rnd.int(12, 14)));
}
/** Что стоит перед предметом и мешает его достать. */
export function blocker(things: Thing[], t: Thing): Thing | undefined {
  if (typeof t.at !== 'object') return undefined;
  const a = t.at;
  return things
    .filter(o => {
      if (o === t || typeof o.at !== 'object') return false;
      const b = o.at;
      return b.fridge === a.fridge && b.shelf === a.shelf && b.depth < a.depth && b.col < a.col + a.wide && a.col < b.col + b.wide;
    })
    .sort((x, y) => (x.at as { depth: number }).depth - (y.at as { depth: number }).depth)[0];
}
