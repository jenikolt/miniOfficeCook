// Кухня: холодильники, микроволновка, кофемашина, вода.
import { bar, crackle, hiss, jit, modes, plate, span, tone, type Recipe, type Take } from './dsp';
import { ceramic, drop, glass, glug, plastic, rattle, thud, wood } from './bodies';
/** Банки на дверной полке. */
const jars = (s: Take, at: number, n: number, g: number, gap = 0.075) =>
  rattle(s, at, n, gap, (t, k) => {
    modes(s, glass(s.r, span(s.r, 1250, 2700), 0.16), g * k * span(s.r, 0.5, 1), t, 0.12);
    if (s.r() < 0.5) modes(s, glass(s.r, span(s.r, 1500, 3000), 0.12), g * k * 0.5, t + span(s.r, 0.008, 0.02), 0.1);
  });
/** Насос с ротором: гул с дрожью. */
const pump = (s: Take, at: number, dur: number, f: number, g: number) => {
  tone(s, {
    at,
    dur,
    f: t => f * (0.8 + 0.2 * Math.min(1, t * 7)),
    h: [1, 0.8, 0.55, 0.42, 0.3, 0.2, 0.14, 0.1],
    g,
    a: 0.03,
    rel: 0.1,
    mod: t => 0.78 + 0.22 * Math.sin(t * 73),
  });
};
export const KITCHEN = {
  /** Магнитная резинка: чмок, вздох холода, дребезг банок на двери. */
  fridgeOpen: {
    sec: 1.0,
    lv: -27,
    n: 3,
    *make(s) {
      hiss(s, { a: 0.03, dur: 0.075, rel: 0.01, g: 0.12, f: 700, to: 1700, q: 1 });
      const p = 0.07;
      tone(s, { at: p, dur: 0.11, f: [jit(s.r, 118, 0.06), 250], h: [1, 0.35, 0.12], g: 0.85, a: 0.002, d: 0.028, rel: 0.05 });
      hiss(s, { at: p, d: 0.011, g: 0.5, f: 850, q: 0.5 });
      hiss(s, { at: p, d: 0.003, g: 0.2, f: 2900 });
      yield;
      hiss(s, { at: p + 0.02, a: 0.08, dur: 0.6, rel: 0.4, g: 0.07, f: 1100, to: 480, q: 0.5 });
      jars(s, p + 0.09, 6, 0.3);
      yield;
      tone(s, {
        at: 0.2,
        dur: 0.3,
        f: [330, 410],
        h: [1, 0.4, 0.5, 0.2],
        g: 0.016,
        a: 0.08,
        rel: 0.12,
        mod: t => 0.6 + 0.4 * Math.sin(t * 160),
      });
    },
  },
  fridgeClose: {
    sec: 0.85,
    lv: -27,
    n: 3,
    *make(s) {
      hiss(s, { a: 0.09, dur: 0.12, rel: 0.02, g: 0.09, f: 420, to: 900, q: 0.7 });
      thud(s, jit(s.r, 74, 0.06), 0.95, 0.11, 0.16);
      hiss(s, { at: 0.11, d: 0.014, g: 0.3, f: 620, t: 'lp' });
      hiss(s, { at: 0.135, a: 0.004, d: 0.02, g: 0.1, f: 1500 });
      yield;
      jars(s, 0.125, 5, 0.34, 0.06);
    },
  },
  /** Морозилка: примёрзшая дверца, хруст инея, скрип ящика. */
  freezer: {
    sec: 0.95,
    lv: -28,
    n: 2,
    *make(s) {
      crackle(s, { dur: 0.16, rate: 330, g: 0.6, f: [1800, 7500], shape: k => k });
      thud(s, 130, 0.7, 0.16, 0.09);
      hiss(s, { at: 0.16, d: 0.012, g: 0.4, f: 1300, q: 0.5 });
      yield;
      hiss(s, { at: 0.2, a: 0.06, dur: 0.48, rel: 0.12, g: 0.11, f: 950, to: 1700, q: 0.9, mod: t => 0.6 + 0.4 * Math.sin(t * 140) });
      crackle(s, { at: 0.2, dur: 0.5, rate: 120, g: 0.35, f: [2500, 8000] });
      yield;
      plastic(s, 260, 0.5, 0.7);
      modes(s, glass(s.r, 2700, 0.1), 0.1, 0.72);
    },
  },
  /** Взять: пальцы по пластику, лёгкий отрыв. */
  pick: {
    sec: 0.17,
    lv: -35,
    n: 4,
    make(s) {
      hiss(s, { a: 0.018, dur: 0.07, rel: 0.04, g: 0.14, f: 1500, to: 2600, q: 0.8 });
      plastic(s, jit(s.r, 620, 0.12), 0.32, 0.03);
      drop(s, 0.03, 340, 0.12, 0.05);
    },
  },
  /** Поставить контейнер: донышко и крышка. */
  put: {
    sec: 0.24,
    lv: -31,
    n: 4,
    make(s) {
      const f = jit(s.r, 235, 0.14);
      thud(s, f * 0.6, 0.35, 0, 0.06);
      plastic(s, f * 1.7, 0.4, 0);
      plastic(s, f * 2.9, 0.16, jit(s.r, 0.032, 0.3));
      modes(s, ceramic(s.r, 0.8), 0.05, 0.002, 0.15);
    },
  },
  /** Подвинуть по стеклянной полке. */
  slide: {
    sec: 0.42,
    lv: -35,
    n: 3,
    make(s) {
      const w = span(s.r, 90, 130);
      hiss(s, { a: 0.05, dur: 0.33, rel: 0.12, g: 0.18, f: 700, to: 1250, q: 1.3, mod: t => 0.65 + 0.35 * Math.sin(t * w) });
      hiss(s, { a: 0.05, dur: 0.33, rel: 0.12, g: 0.05, f: 3100, q: 0.8 });
      tone(s, { at: 0.02, dur: 0.3, f: [540, 610], h: [1, 0.3, 0.2], g: 0.018, a: 0.08, rel: 0.12, mod: t => 0.5 + 0.5 * Math.sin(t * w) });
      plastic(s, 420, 0.18, 0.33);
    },
  },
  microDoor: {
    sec: 0.42,
    lv: -29,
    n: 2,
    make(s) {
      plastic(s, jit(s.r, 390, 0.04), 0.7, 0);
      modes(s, bar(1650, 0.07, 0.5), 0.12, 0.002, 0.08);
      modes(s, plate(s.r, 310, 10, 0.16), 0.3, 0.05, 0.3);
      hiss(s, { at: 0.05, a: 0.05, dur: 0.2, rel: 0.12, g: 0.04, f: 800, q: 0.8 });
      plastic(s, 270, 0.3, 0.17);
    },
  },
  /** Отсчёт последних секунд: пьезопищалка за пластиком. */
  microBeep: {
    sec: 0.17,
    lv: -34,
    make(s) {
      tone(s, { dur: 0.12, f: 1976, h: [1, 0.05, 0.2, 0.02, 0.05], g: 0.32, a: 0.004, rel: 0.02 });
      plastic(s, 660, 0.05, 0);
    },
  },
  /** Дзынь: молоточек по чашечке, долгий хвост с биением. */
  microDing: {
    sec: 2.4,
    lv: -27,
    make(s) {
      const f = 2217;
      modes(
        s,
        [
          [f, 2.4, 1],
          [f * 1.0022, 2.2, 0.7],
          [f * 0.5, 0.9, 0.22],
          [f * 2.41, 0.8, 0.4],
          [f * 3.93, 0.4, 0.22],
          [f * 5.6, 0.2, 0.12],
        ],
        0.4,
      );
      hiss(s, { d: 0.002, g: 0.26, f: 4300 });
      plastic(s, 300, 0.2, 0);
    },
  },
  /** Взрыв в микроволновке: гулкое «бум» в жестяной коробке, шлепки по стенкам, дребезг тарелки. */
  boom: {
    sec: 1.75,
    lv: -20,
    n: 2,
    *make(s) {
      tone(s, { dur: 0.5, f: t => 46 + 130 * Math.exp(-t * 22), h: [1, 0.5, 0.25, 0.1], g: 1, a: 0.0015, d: 0.12, rel: 0.2 });
      hiss(s, { d: 0.05, g: 0.75, f: 900, t: 'lp' });
      hiss(s, { d: 0.02, g: 0.35, f: 2600, q: 0.5 });
      yield;
      modes(s, plate(s.r, 165, 22, 0.55, { damp: 1300 }), 0.55, 0.002, 0.25);
      yield;
      for (let i = 0; i < 13; i++) {
        const at = 0.07 + 0.75 * s.r() ** 1.6;
        hiss(s, { at, a: 0.002, d: span(s.r, 0.008, 0.02), g: span(s.r, 0.08, 0.3), f: span(s.r, 500, 1500), q: 0.8 });
        drop(s, at + 0.004, span(s.r, 260, 640), 0.12, 0.05);
      }
      yield;
      rattle(s, 0.3, 11, 0.1, (at, k) => modes(s, ceramic(s.r, 0.92), 0.16 * k ** 0.5, at, 0.1));
      hiss(s, { at: 0.12, a: 0.2, dur: 1.4, rel: 0.9, g: 0.05, f: 2400, to: 1200, q: 0.5 });
    },
  },
  /** Помол: зёрна хрустят, потом жернова поют чище. */
  coffeeGrind: {
    sec: 1.9,
    lv: -28,
    n: 2,
    *make(s) {
      const D = 1.62,
        load = (t: number) => Math.max(0.12, 1 - t / 1.35);
      tone(s, {
        dur: D,
        f: t => 118 * Math.min(1, 0.45 + t * 5) * (1.18 - 0.18 * load(t)),
        h: [1, 0.9, 0.7, 0.55, 0.42, 0.3, 0.24, 0.18, 0.12, 0.09],
        g: 0.11,
        a: 0.03,
        rel: 0.24,
        mod: t => 0.8 + 0.2 * Math.sin(t * 151),
      });
      yield;
      hiss(s, { a: 0.05, dur: D, rel: 0.24, g: 0.17, f: 1150, q: 0.6, mod: t => (0.35 + 0.65 * load(t)) * (0.7 + 0.5 * s.r()) });
      hiss(s, { a: 0.05, dur: D, rel: 0.24, g: 0.06, f: 2900, q: 0.7, mod: t => 0.4 + 0.6 * load(t) });
      yield;
      crackle(s, { dur: 1.35, rate: 230, g: 0.85, f: [600, 3400], len: [0.001, 0.005], shape: k => 1 - 0.85 * k });
      yield;
      plastic(s, 210, 0.45, D + 0.02);
    },
  },
  /** Струйка в стаканчик: чем полнее, тем выше звук. */
  coffeePour: {
    sec: 2.1,
    lv: -34,
    n: 2,
    *make(s) {
      pump(s, 0, 1.75, 92, 0.05);
      yield;
      hiss(s, { at: 0.1, a: 0.12, dur: 1.65, rel: 0.2, g: 0.16, f: 620, to: 1650, q: 1.5, mod: () => 0.6 + 0.7 * s.r() });
      hiss(s, { at: 0.1, a: 0.12, dur: 1.65, rel: 0.2, g: 0.03, f: 3800, q: 0.6 });
      yield;
      for (let i = 0; i < 60; i++) {
        const k = s.r();
        drop(s, 0.15 + k * 1.55, span(s.r, 380, 620) * (1 + 0.9 * k), 0.09 * s.r(), 0.035);
      }
      for (const at of [1.82, 1.95]) drop(s, at, jit(s.r, 1050, 0.1), 0.16, 0.05);
    },
  },
  /** Пар в молоко: шипение оседает в низкое бурчание. */
  milkHiss: {
    sec: 1.7,
    lv: -32,
    n: 2,
    *make(s) {
      hiss(s, { a: 0.015, dur: 1.45, rel: 0.25, g: 0.16, f: 4600, to: 2500, q: 0.5, mod: t => 1 - 0.45 * Math.min(1, t) });
      yield;
      hiss(s, {
        at: 0.12,
        a: 0.25,
        dur: 1.35,
        rel: 0.25,
        g: 0.22,
        f: 520,
        to: 900,
        q: 1.6,
        mod: t => 0.6 + 0.4 * Math.sin(t * 190 + 3 * Math.sin(t * 31)),
      });
      for (let i = 0; i < 40; i++) drop(s, 0.2 + s.r() * 1.15, span(s.r, 300, 700), 0.1 * s.r(), 0.04);
      yield;
      hiss(s, { at: 1.44, a: 0.004, d: 0.035, g: 0.14, f: 2000 });
      plastic(s, 330, 0.3, 1.42);
    },
  },
  /** Зёрна сыплются в бункер. */
  refill: {
    sec: 1.25,
    lv: -32,
    n: 2,
    *make(s) {
      crackle(s, { dur: 0.2, rate: 200, g: 0.2, f: [1500, 6000] });
      for (let i = 0; i < 95; i++) {
        const k = s.r() ** 0.8;
        wood(s, span(s.r, 700, 1900) * (1 - 0.25 * k), span(s.r, 0.04, 0.17) * (1.1 - k * 0.6), 0.1 + k * 0.85, 0.022, 0.12);
        if (i % 30 === 29) yield;
      }
      hiss(s, { at: 0.08, a: 0.1, dur: 0.9, rel: 0.35, g: 0.06, f: 1900, to: 1300, q: 0.6 });
      plastic(s, 280, 0.55, 1.05);
    },
  },
  /** Стопка бумажных стаканчиков. */
  cups: {
    sec: 0.6,
    lv: -33,
    n: 3,
    make(s) {
      for (let i = 0; i < 4; i++) {
        const at = i * 0.085 + s.r() * 0.015;
        hiss(s, { at, a: 0.008, d: 0.018, g: 0.2, f: span(s.r, 900, 1500), q: 1.1 });
        wood(s, span(s.r, 330, 430), 0.2, at + 0.012, 0.04, 0.6);
      }
      thud(s, 190, 0.22, 0.42, 0.06);
      hiss(s, { at: 0.42, d: 0.01, g: 0.12, f: 1400 });
    },
  },
  /** Плеск в раковину. */
  water: {
    sec: 0.95,
    lv: -31,
    n: 3,
    *make(s) {
      hiss(s, { a: 0.02, d: 0.14, g: 0.28, f: 1700, to: 900, q: 0.5 });
      hiss(s, { a: 0.03, d: 0.2, g: 0.1, f: 4200, q: 0.6 });
      modes(s, plate(s.r, 290, 9, 0.13), 0.05, 0.01, 0.4);
      yield;
      for (let i = 0; i < 30; i++) {
        const k = s.r() ** 1.5;
        drop(s, 0.03 + k * 0.8, span(s.r, 420, 1300), 0.2 * (1 - k) * s.r(), 0.045);
      }
    },
  },
  /** Раковина недовольна: редкие низкие пузыри. */
  gurgle: {
    sec: 1.25,
    lv: -31,
    n: 3,
    make(s) {
      let at = 0;
      for (let i = 0; i < 7; i++) {
        const l = span(s.r, 0.09, 0.17);
        glug(s, at, span(s.r, 130, 230) * (1 + i * 0.05), 0.55 * span(s.r, 0.6, 1), l);
        at += l + span(s.r, 0.005, 0.07);
      }
      hiss(s, { a: 0.1, dur: 1.1, rel: 0.4, g: 0.05, f: 420, q: 0.8, mod: () => 0.4 + s.r() });
    },
  },
  /** Лёд: треск и кубики по стеклу. */
  ice: {
    sec: 0.75,
    lv: -31,
    n: 3,
    make(s) {
      crackle(s, { dur: 0.09, rate: 500, g: 0.8, f: [1800, 8000], shape: k => 1 - k });
      hiss(s, { d: 0.005, g: 0.4, f: 2600 });
      rattle(s, 0.14, 6, 0.11, (at, k) => modes(s, glass(s.r, span(s.r, 2300, 3700), 0.12), 0.24 * k ** 0.6, at, 0.05));
    },
  },
} satisfies Record<string, Recipe>;
