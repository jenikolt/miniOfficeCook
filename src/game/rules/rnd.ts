// Случай только от зерна: одно зерно — та же история.
export interface Rnd {
  (): number;
  int(a: number, b: number): number;
  range(a: number, b: number): number;
  chance(p: number): boolean;
  pick<T>(a: readonly T[]): T;
  shuffle<T>(a: readonly T[]): T[];
  /** Выбор с весами; пустой список — undefined. */
  weigh<T>(a: readonly T[], w: (t: T) => number): T | undefined;
}
export function makeRnd(seed: number): Rnd {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  const r = (() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rnd;
  r.int = (x, y) => x + Math.floor(r() * (y - x + 1));
  r.range = (x, y) => x + r() * (y - x);
  r.chance = p => r() < p;
  r.pick = l => l[Math.floor(r() * l.length)];
  r.shuffle = l => {
    const o = [...l];
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  };
  r.weigh = (l, w) => {
    const ws = l.map(x => Math.max(0, w(x))),
      sum = ws.reduce((x, y) => x + y, 0);
    if (!sum) return undefined;
    let k = r() * sum;
    for (let i = 0; i < l.length; i++) if ((k -= ws[i]) < 0) return l[i];
    return l[l.length - 1];
  };
  return r;
}
/** Минуты от 13:00 → «13:07». */
export const clock = (m: number) => `${13 + Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
export const clamp = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
