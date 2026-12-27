// Инструменты оркестра: по нескольку нот каждого, остальные — сдвигом скорости.
import { bar, hiss, modes, tone, type Recipe, type Take } from './dsp';
import { wood } from './bodies';
export const SR = 22050;
export const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Щипок: струна Карплуса — Стронга. soft — мягкость пальца, ring — как долго звенит. */
function pluck(s: Take, f: number, g: number, soft: number, ring: number) {
  const { d, r, sr } = s,
    period = sr / f - 0.5,
    L = Math.floor(period),
    fr = period - L,
    buf = new Float32Array(L + 1);
  let lp = 0,
    mean = 0;
  for (let q = 0; q < 2; q++)
    for (let i = 0; i <= L; i++) {
      lp += (r() * 2 - 1 - lp) * (1 - soft);
      if (q) mean += (buf[i] = lp) / (L + 1);
    }
  for (let i = 0; i <= L; i++) buf[i] -= mean;
  let p = 0,
    prev = 0;
  for (let i = 0; i < d.length; i++) {
    const q = p + 1 > L ? 0 : p + 1,
      x = buf[p] * fr + buf[q] * (1 - fr);
    buf[p] = 0.5 * (x + prev) * ring;
    prev = x;
    d[i] += x * g * Math.min(1, i / 14);
    p = q;
  }
}
const vib =
  (f: number, k: number, hzv = 5.2) =>
  (t: number) =>
    f * (1 + k * Math.sin(2 * Math.PI * hzv * t) * Math.min(1, t / 0.5));
interface Inst {
  sec: number;
  notes: number[];
  make(s: Take, f: number, n: number): void | Generator<void>;
}
/** lv у всех один: баланс — в партитуре. */
export const INST = {
  /** Электропианино. */
  ep: {
    sec: 1.7,
    notes: [48, 54, 60, 66, 72, 78],
    make(s, f) {
      modes(
        s,
        [
          [f, 1.7, 1],
          [f * 1.0016, 1.5, 0.35],
          [f * 2, 0.9, 0.2],
          [f * 3, 0.5, 0.07],
          [f * 7.1, 0.09, 0.12],
        ],
        0.4,
      );
      hiss(s, { d: 0.004, g: 0.03, f: 900 });
    },
  },
  vibes: {
    sec: 1.6,
    notes: [60, 66, 72, 78, 84, 90],
    make(s, f) {
      modes(
        s,
        [
          [f, 1.8, 1],
          [f * 1.0018, 1.7, 0.5],
          [f * 4, 0.5, 0.12],
        ],
        0.4,
      );
    },
  },
  /** Музыкальная шкатулка. */
  box: {
    sec: 1.9,
    notes: [66, 72, 78, 84, 90],
    make(s, f) {
      modes(
        s,
        [
          [f, 1.9, 1],
          [f * 1.0012, 1.6, 0.4],
          [f * 3.01, 0.6, 0.13],
          [f * 5.8, 0.16, 0.09],
        ],
        0.4,
      );
      hiss(s, { d: 0.002, g: 0.05, f: 3200 });
    },
  },
  /** Контрабас пиццикато. */
  bass: {
    sec: 0.95,
    notes: [30, 35, 40, 45],
    make(s, f) {
      tone(s, {
        dur: 0.95,
        f: t => f * (1 + 0.02 * Math.exp(-t * 40)),
        h: [1, 0.62, 0.3, 0.16, 0.08, 0.04],
        g: 0.5,
        a: 0.004,
        d: 0.27,
        rel: 0.3,
      });
      hiss(s, { d: 0.012, g: 0.07, f: 500, t: 'lp' });
    },
  },
  /** Скрипки пиццикато: крадутся. */
  pizz: { sec: 0.6, notes: [50, 56, 62, 68, 74], make: (s, f) => pluck(s, f, 0.6, 0.45, 0.972) },
  guitar: { sec: 1.7, notes: [46, 52, 58, 64, 70, 76], make: (s, f) => pluck(s, f, 0.6, 0.6, 0.9965) },
  clar: {
    sec: 2.2,
    notes: [55, 61, 67, 73, 79],
    make(s, f) {
      tone(s, { dur: 2.2, f: vib(f, 0.005), h: [1, 0.05, 0.4, 0.05, 0.18, 0.03, 0.07], g: 0.4, a: 0.05, rel: 0.4 });
      hiss(s, { a: 0.05, dur: 2.1, rel: 0.4, g: 0.006, f: f * 3, q: 1 });
    },
  },
  /** Аккордеон вполголоса: два языка с разливом. */
  accord: {
    sec: 2.2,
    notes: [55, 61, 67, 73, 79],
    make(s, f) {
      for (const k of [0.9975, 1.0032])
        tone(s, { dur: 2.2, f: f * k, h: [0.7, 0.42, 0.34, 0.2, 0.16, 0.08, 0.05], g: 0.25, a: 0.07, rel: 0.4 });
    },
  },
  strings: {
    sec: 3,
    notes: [52, 58, 64, 70, 76],
    *make(s, f) {
      for (const [k, v] of [
        [0.997, 4.9],
        [1.0004, 5.4],
        [1.0036, 5.8],
      ]) {
        tone(s, { dur: 3, f: vib(f * k, 0.004, v), h: [1, 0.6, 0.42, 0.26, 0.2, 0.12, 0.09, 0.05], g: 0.2, a: 0.4, rel: 1 });
        yield;
      }
    },
  },
  /** Бас дискотеки: пила с фильтром. */
  saw: {
    sec: 0.4,
    notes: [33, 39, 45, 51],
    make: (s, f) => tone(s, { dur: 0.4, f, h: [1, 0.6, 0.45, 0.32, 0.22, 0.14, 0.08], g: 0.5, a: 0.004, d: 0.16, rel: 0.08 }),
  },
  // ——— ударные: одна «нота»
  kick: {
    sec: 0.3,
    notes: [0],
    make(s) {
      tone(s, { dur: 0.3, f: t => 52 + 110 * Math.exp(-t * 38), h: [1, 0.2], g: 0.9, a: 0.001, d: 0.07, rel: 0.1 });
      hiss(s, { d: 0.004, g: 0.12, f: 1400 });
    },
  },
  snap: {
    sec: 0.2,
    notes: [0],
    make(s) {
      hiss(s, { d: 0.007, g: 0.5, f: 2100, q: 1.6 });
      hiss(s, { at: 0.004, d: 0.03, g: 0.14, f: 1500, q: 1.2 });
      wood(s, 1150, 0.16, 0, 0.02);
    },
  },
  shaker: {
    sec: 0.14,
    notes: [0],
    make: s => hiss(s, { a: 0.028, dur: 0.12, rel: 0.07, g: 0.3, f: 5600, q: 0.7 }),
  },
  brush: {
    sec: 0.4,
    notes: [0],
    make: s => hiss(s, { a: 0.07, dur: 0.36, rel: 0.26, g: 0.3, f: 3000, q: 0.5 }),
  },
  rim: { sec: 0.1, notes: [0], make: s => wood(s, 1050, 0.5, 0, 0.03, 0.1) },
  tri: { sec: 1.4, notes: [0], make: s => modes(s, bar(1980, 1.5, 0.1), 0.2, 0, 0.02) },
  clap: {
    sec: 0.25,
    notes: [0],
    make(s) {
      for (const at of [0, 0.012, 0.025]) hiss(s, { at, d: at ? 0.035 : 0.006, g: 0.4, f: 1300, q: 0.8 });
    },
  },
  hat: { sec: 0.16, notes: [0], make: s => hiss(s, { d: 0.035, dur: 0.15, g: 0.4, f: 7000, q: 0.6 }) },
} satisfies Record<string, Inst>;
export type InstName = keyof typeof INST;
export const DRUMS = new Set<InstName>(['kick', 'snap', 'shaker', 'brush', 'rim', 'tri', 'clap', 'hat']);
export const keyOf = (i: InstName, n: number) => `i-${i}-${n}`;
/** Рецепты для кладовой: по записи на каждую ноту. */
export const INSTRUMENTS: Record<string, Recipe> = Object.fromEntries(
  Object.entries(INST as Record<string, Inst>).flatMap(([k, v]) =>
    v.notes.map(n => [
      keyOf(k as InstName, n),
      { sec: v.sec, lv: -30, sr: DRUMS.has(k as InstName) ? 32000 : SR, make: s => v.make(s, hz(n), n) } satisfies Recipe,
    ]),
  ),
);
/** Ближайшая записанная нота. */
export function nearest(i: InstName, n: number) {
  const list: readonly number[] = INST[i].notes;
  let best = list[0];
  for (const q of list) if (Math.abs(q - n) < Math.abs(best - n)) best = q;
  return best;
}
