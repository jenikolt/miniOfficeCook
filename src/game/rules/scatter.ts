// Раскладка беспорядка по поверхностям: без нахлёста, без выхода за край, в метрах.
import { ZONES } from '../../core/layout';
import type { Look, StainKind, ZoneId } from '../schema';
import type { Rnd } from './rnd';

/** Радиус предмета на поверхности, м. */
export const RADIUS: Partial<Record<Look, number>> = {
  cupPlastic: 0.06, cupPaper: 0.06, platePaper: 0.1, napkin: 0.055, bottleChampagne: 0.125, bottleJuice: 0.12, can: 0.06, cork: 0.03, streamer: 0.11, tinsel: 0.12, peel: 0.06, forkPlastic: 0.08, partyHat: 0.09, balloon: 0.09, pizzaOpen: 0.21, sparkler: 0.1, cracker: 0.1, boneFish: 0.085, paperBall: 0.05, giftWrap: 0.12, coffeePod: 0.05, candyWrap: 0.04,
  mugTea: 0.065, plateDirty: 0.11, panDirty: 0.18, forkSteel: 0.09, glassWine: 0.06, salatnik: 0.13, ladle: 0.13,
  badge: 0.08, earring: 0.04, phone: 0.08, keys: 0.07, glove: 0.09, tie: 0.14, shoe: 0.09, beard: 0.1, mic: 0.09, polaroid: 0.06, glasses: 0.08, flashdrive: 0.04, contract: 0.13, toupee: 0.09, plushBull: 0.08, calculator: 0.08,
};
export const radius = (l: Look) => RADIUS[l] ?? 0.08;
/** Обычный размер пятна и чем берётся: 1 губка, 2 с нажимом, 3 скребок. */
export const STAIN: Record<StainKind, { w: number; h: number; hard: 1 | 2 | 3 }> = {
  wine: { w: 0.22, h: 0.18, hard: 2 }, coffee: { w: 0.18, h: 0.16, hard: 1 }, tea: { w: 0.13, h: 0.13, hard: 1 }, beet: { w: 0.18, h: 0.15, hard: 2 }, mayo: { w: 0.16, h: 0.13, hard: 1 }, ketchup: { w: 0.18, h: 0.13, hard: 1 },
  champagne: { w: 0.3, h: 0.24, hard: 1 }, grease: { w: 0.2, h: 0.17, hard: 2 }, footprint: { w: 0.14, h: 0.3, hard: 1 }, handprint: { w: 0.16, h: 0.18, hard: 1 }, confetti: { w: 0.42, h: 0.32, hard: 1 }, wax: { w: 0.12, h: 0.11, hard: 3 },
  kiss: { w: 0.1, h: 0.08, hard: 2 }, slush: { w: 0.36, h: 0.28, hard: 1 }, marker: { w: 0.4, h: 0.13, hard: 3 }, glitter: { w: 0.3, h: 0.24, hard: 2 }, soot: { w: 0.24, h: 0.2, hard: 2 }, crumbs: { w: 0.24, h: 0.18, hard: 1 },
};
export const vertical = (z: ZoneId) => ZONES[z].n[1] < 0.5;
const GAP = 0.015;
interface Spot { x: number; y: number }

export class Scatter {
  private items = new Map<ZoneId, (Spot & { r: number })[]>();
  private stains = new Map<ZoneId, (Spot & { w: number; h: number })[]>();
  constructor(
    private rnd: Rnd,
    private blocked: ReadonlySet<ZoneId>,
  ) {}
  /** Место предмету в первой зоне, где нашлось; null — всё занято. */
  item(look: Look, zones: ZoneId[]): { zone: ZoneId; u: number; v: number } | null {
    const r = radius(look);
    for (const zone of zones) {
      const [W, H] = ZONES[zone].size;
      if (this.blocked.has(zone) || vertical(zone) || W / 2 < r || H / 2 < r * 0.8) continue;
      const mx = Math.min(r, W / 2),
        my = Math.min(r, H / 2),
        list = this.items.get(zone) ?? [];
      for (let i = 0; i < 50; i++) {
        const x = this.rnd.range(mx, W - mx),
          y = this.rnd.range(my, H - my);
        if (list.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + GAP)) continue;
        this.items.set(zone, [...list, { x, y, r }]);
        return { zone, u: x / W, v: y / H };
      }
    }
    return null;
  }
  /** Место пятну; размер ужимается, чтобы не вылезти за край. */
  stain(kind: StainKind, zones: ZoneId[], text?: string): { zone: ZoneId; u: number; v: number; w: number; h: number } | null {
    const base = STAIN[kind],
      k = this.rnd.range(0.85, 1.2);
    for (const zone of zones) {
      if (this.blocked.has(zone)) continue;
      const [W, H] = ZONES[zone].size,
        w = Math.min(text ? Math.max(0.24, text.length * 0.042) : base.w * k, W * 0.92),
        h = Math.min(base.h * k, H * 0.92),
        list = this.stains.get(zone) ?? [],
        things = this.items.get(zone) ?? [];
      for (let i = 0; i < 60; i++) {
        const x = this.rnd.range(w / 2, W - w / 2),
          y = this.rnd.range(h / 2, H - h / 2);
        if (list.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 0.01 && Math.abs(o.y - y) < (o.h + h) / 2 + 0.01)) continue;
        // Сначала ищем свободное от вещей место, потом соглашаемся на пятно под чашкой.
        if (i < 30 && things.some(o => Math.abs(o.x - x) < w / 2 + o.r * 0.6 && Math.abs(o.y - y) < h / 2 + o.r * 0.6)) continue;
        this.stains.set(zone, [...list, { x, y, w, h }]);
        return { zone, u: x / W, v: y / H, w, h };
      }
    }
    return null;
  }
}
