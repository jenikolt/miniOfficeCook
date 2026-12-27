// Петли: непрерывные звуки кухни. Каждая бесшовна; силу, скорость и срез ведёт loops.ts.
import { bar, bed, crackle, drone, hiss, jit, modes, span, tone, wob, type Recipe } from './dsp';
import { drop, glass, glug, plastic, wood } from './bodies';
import { chatter } from './vox';
import { squeal } from './shots-clean';
const LOW = 22050;
export const BEDS = {
  // ——— офис: вентиляция, системники, клавиатуры и неразборчивые разговоры
  air: {
    sec: 7,
    lv: -46,
    sr: LOW,
    wrap: true,
    *make(s) {
      const w = wob(s.r, 0.4, 7);
      yield* bed(s, { g: 0.17, t: 'lp', f: 190, mod: t => 1 + 0.2 * w(t) });
      yield* bed(s, { g: 0.05, f: 640, q: 0.5, mod: t => 1 + 0.25 * w(t + 3) });
      yield* drone(
        s,
        [
          [100, 1],
          [119, 0.5],
          [200, 0.4],
          [238, 0.2],
          [400, 0.1],
        ],
        0.012,
      );
    },
  },
  desks: {
    sec: 12,
    lv: -44,
    sr: LOW,
    wrap: true,
    *make(s) {
      yield* chatter(s, 12, 9, 0.3, 0.1);
      yield;
      // печатают очередями
      for (let q = 0; q < 9; q++) {
        let at = q * 1.33 + s.r() * 0.5;
        const g = span(s.r, 0.04, 0.12),
          n = 4 + ((s.r() * 7) | 0);
        for (let i = 0; i < n; i++) {
          plastic(s, jit(s.r, 420, 0.2), g * span(s.r, 0.5, 1), at % 12);
          at += span(s.r, 0.07, 0.19);
        }
      }
      yield;
      for (const at of [3.1, 3.24, 8.7]) plastic(s, 900, 0.09, at);
    },
  },
  // ——— два старых компрессора поют чуть вразнобой
  fridge: {
    sec: 8,
    lv: -40,
    sr: LOW,
    wrap: true,
    *make(s) {
      const w = wob(s.r, 0.8, 8);
      yield* drone(
        s,
        [
          [50, 0.8],
          [100, 1],
          [100.5, 0.6],
          [150, 0.45],
          [200, 0.4],
          [250, 0.16],
          [300, 0.2],
          [401, 0.09],
          [552, 0.05],
        ],
        0.07,
        t => 1 + 0.12 * w(t),
      );
      yield* bed(s, { g: 0.05, f: 330, q: 0.7, mod: t => 1 + 0.2 * w(t + 2) });
      // правый булькает хладагентом и позвякивает
      for (let i = 0; i < 9; i++) drop(s, 2.2 + s.r() * 1.3, span(s.r, 300, 620), 0.05 * s.r(), 0.06);
      for (let i = 0; i < 16; i++) modes(s, glass(s.r, 1500, 0.05), 0.018 * (1 - i / 16), 5.4 + i * 0.041, 0.12);
    },
  },
  // ——— магнетрон, вентилятор, тарелка на роликах
  micro: {
    sec: 6,
    lv: -36,
    sr: LOW,
    wrap: true,
    *make(s) {
      yield* drone(
        s,
        [
          [50, 0.5],
          [100, 1],
          [200, 0.62],
          [300, 0.42],
          [400, 0.26],
          [500, 0.16],
          [600, 0.14],
          [800, 0.07],
        ],
        0.075,
        t => 1 + 0.06 * Math.sin((2 * Math.PI * t) / 1.5),
      );
      yield* bed(s, { g: 0.13, f: 820, q: 0.4, mod: t => 1 + 0.1 * Math.sin((2 * Math.PI * t) / 3) });
      yield* bed(s, { g: 0.04, f: 2700, q: 0.5 });
      for (let i = 0; i < 24; i++) wood(s, jit(s.r, 520, 0.08), i % 4 ? 0.035 : 0.08, i * 0.25 + s.r() * 0.02, 0.03);
      for (const at of [1.4, 4.4]) for (let i = 0; i < 5; i++) modes(s, glass(s.r, 1750, 0.06), 0.03 * 0.8 ** i, at + i * 0.045, 0.12);
    },
  },
  // ——— рёв кофемашины: старый трактор в белой коробке. Почти всё ниже 2 кГц, верх мягкий
  coffee: {
    sec: 6,
    lv: -23,
    sr: LOW,
    wrap: true,
    *make(s) {
      const w = wob(s.r, 2.5, 6),
        // захлёбывается дважды в секунду и на миг собирается с силами
        chug = (t: number) => 0.8 + 0.2 * Math.sin(2 * Math.PI * 13 * t) + 0.16 * Math.sin(2 * Math.PI * 2 * t) + 0.12 * w(t);
      yield* drone(
        s,
        [
          [52, 0.9],
          [104, 1],
          [156, 0.85],
          [208, 0.7],
          [260, 0.6],
          [312, 0.55],
          [416, 0.45],
          [520, 0.36],
          [624, 0.3],
          [780, 0.24],
          [936, 0.17],
          [1144, 0.11],
          [1404, 0.07],
        ],
        0.1,
        chug,
      );
      // жалобное подвывание мотора
      for (const [f, g] of [
        [312, 0.05],
        [471, 0.03],
      ])
        tone(s, {
          at: 0,
          dur: 6,
          f: t => f * (1 + 0.05 * Math.sin((2 * Math.PI * t) / 3) + 0.012 * Math.sin(2 * Math.PI * 6 * t)),
          h: [1, 0.7, 0.45, 0.3, 0.15],
          g,
          a: 0.3,
          rel: 0.3,
        });
      yield;
      yield* bed(s, { g: 0.34, t: 'lp', f: 780, q: 0.6, mod: t => chug(t) * (0.9 + 0.2 * w(t + 2)) });
      yield* bed(s, { g: 0.06, f: 1500, q: 0.7, mod: chug });
      yield* bed(s, { g: 0.01, f: 3200, q: 0.8 });
      crackle(s, { dur: 6, rate: 55, g: 0.7, f: [400, 1500], len: [0.002, 0.007], pow: 2 });
      yield;
      // чашки на крышке танцуют
      for (let i = 0; i < 78; i++) modes(s, glass(s.r, i % 2 ? 1420 : 1610, 0.05), span(s.r, 0.02, 0.07), i / 13 + s.r() * 0.012, 0.14);
      for (let i = 0; i < 24; i++) plastic(s, jit(s.r, 230, 0.1), span(s.r, 0.12, 0.3), i * 0.25 + s.r() * 0.03);
    },
  },
  // ——— струя из крана в стальную мойку
  tap: {
    sec: 6,
    lv: -34,
    wrap: true,
    *make(s) {
      const w = wob(s.r, 5, 6);
      yield* bed(s, { g: 0.17, f: 1500, q: 0.45, mod: t => 1 + 0.12 * w(t) });
      yield* bed(s, { g: 0.05, f: 4800, q: 0.5, mod: t => 1 + 0.15 * w(t + 1) });
      yield* bed(s, { g: 0.09, f: 390, q: 1.1, mod: t => 1 + 0.3 * w(t + 2) });
      yield;
      for (let i = 0; i < 230; i++) {
        drop(s, s.r() * 5.9, span(s.r, 380, 1500), 0.085 * s.r() ** 2, 0.045);
        if (i % 60 === 59) yield;
      }
    },
  },
  // ——— утренняя тишина: холодильник за две комнаты, снег по стеклу
  hush: {
    sec: 9,
    lv: -51,
    sr: LOW,
    wrap: true,
    *make(s) {
      const w = wob(s.r, 0.34, 9);
      yield* bed(s, { g: 0.1, t: 'lp', f: 260, mod: t => 1 + 0.35 * w(t) });
      yield* bed(s, { g: 0.035, f: 1300, q: 0.4, mod: t => 0.9 + 0.5 * w(t + 4) });
      yield* drone(
        s,
        [
          [100, 1],
          [150, 0.3],
          [200, 0.36],
          [300, 0.14],
        ],
        0.03,
      );
      crackle(s, { dur: 8.9, rate: 9, g: 0.09, f: [2500, 7000], len: [0.0006, 0.002] });
    },
  },
  ticks: {
    sec: 8,
    lv: -56,
    sr: LOW,
    wrap: true,
    make(s) {
      for (let i = 0; i < 8; i++) {
        modes(s, bar(i % 2 ? 1750 : 2150, 0.03, 0.4), 0.3, i, 0.05);
        wood(s, i % 2 ? 520 : 640, 0.3, i, 0.035);
      }
    },
  },
  // ——— губка под пальцем: туда-сюда, пена, иногда скрип чистоты
  scrub: {
    sec: 6,
    lv: -36,
    wrap: true,
    *make(s) {
      const hz = 3,
        stroke = (t: number) => 0.12 + 0.95 * Math.abs(Math.sin(Math.PI * hz * t)) ** 1.3;
      yield* bed(s, { g: 0.2, f: 1250, q: 0.7, mod: stroke });
      yield* bed(s, { g: 0.07, f: 2700, q: 0.8, mod: t => (Math.floor(t * hz) % 2 ? 1.25 : 0.7) * stroke(t) });
      yield* bed(s, { g: 0.08, f: 360, q: 0.8, mod: stroke });
      yield;
      crackle(s, { dur: 6, rate: 130, g: 0.13, f: [2600, 7500], len: [0.0005, 0.0018] });
      yield;
      for (const i of [3, 8, 11, 15]) squeal(s, i / hz + 0.09, 0.14, span(s.r, 780, 980), span(s.r, 1150, 1400), 0.05);
      for (let i = 0; i < 30; i++) drop(s, s.r() * 5.9, span(s.r, 300, 800), 0.05 * s.r(), 0.045);
    },
  },
  mopping: {
    sec: 7.2,
    lv: -37,
    wrap: true,
    *make(s) {
      const hz = 1 / 0.9,
        stroke = (t: number) => 0.1 + 0.95 * Math.abs(Math.sin(Math.PI * hz * t)) ** 1.6;
      yield* bed(s, { g: 0.2, f: 760, q: 0.55, mod: stroke });
      yield* bed(s, { g: 0.05, f: 2900, q: 0.6, mod: stroke });
      yield* bed(s, { g: 0.08, f: 230, q: 0.8, mod: stroke });
      for (let i = 0; i < 8; i++) {
        glug(s, i * 0.9 + 0.02, span(s.r, 190, 260), 0.07, 0.1);
        for (let q = 0; q < 6; q++) drop(s, i * 0.9 + 0.2 + s.r() * 0.6, span(s.r, 260, 640), 0.05 * s.r(), 0.05);
        yield;
      }
    },
  },
  // ——— корпоратив за стеной: гул голосов, бокалы, топот; музыка отдельно
  party: {
    sec: 13,
    lv: -40,
    sr: LOW,
    wrap: true,
    *make(s) {
      yield* chatter(s, 13, 26, 0.3, 0.3);
      const w = wob(s.r, 0.7, 13);
      yield* bed(s, { g: 0.05, f: 520, q: 0.6, mod: t => 1 + 0.4 * w(t) });
      for (let i = 0; i < 7; i++) {
        const at = 0.4 + i * 1.8 + s.r() * 0.7;
        modes(s, glass(s.r, span(s.r, 1900, 2700), 0.4), 0.035, at, 0.06);
        modes(s, glass(s.r, span(s.r, 1900, 2700), 0.4), 0.03, at + 0.03, 0.06);
      }
      for (let i = 0; i < 20; i++) hiss(s, { at: s.r() * 12.5, a: 0.004, d: 0.03, g: 0.06, f: 130, t: 'lp' });
    },
  },
} satisfies Record<string, Recipe>;
export type BedName = keyof typeof BEDS;
