// Люди: нос, рот, шаги, смех и ахи коллектива.
import { bar, crackle, hiss, jit, modes, span, tone, type Recipe } from './dsp';
import { chatter, ha, vox } from './vox';
import { glug, plastic, thud, wood } from './bodies';
export const PEOPLE_SHOTS = {
  /** Понюхать: два коротких вдоха и задумчивый длинный. */
  sniff: {
    sec: 0.85,
    lv: -33,
    n: 3,
    make(s) {
      for (const [at, l, g] of [
        [0, 0.1, 0.8],
        [0.16, 0.1, 0.9],
        [0.34, 0.4, 1],
      ]) {
        hiss(s, { at, a: l * 0.6, dur: l, rel: l * 0.3, g: 0.24 * g, f: 1250, to: 2300, q: 1.4 });
        hiss(s, { at, a: l * 0.6, dur: l, rel: l * 0.3, g: 0.09 * g, f: 4300, q: 0.8 });
      }
    },
  },
  /** «Бэ-э»: язык наружу. */
  yuck: {
    sec: 0.85,
    lv: -32,
    n: 3,
    make(s, i) {
      const f = [175, 235, 125][i],
        size = [1, 1.14, 0.94][i];
      hiss(s, { d: 0.008, g: 0.12, f: 500, t: 'lp' });
      vox(s, {
        at: 0.01,
        dur: 0.68,
        f0: t => f * (1.25 - 0.55 * t) * (1 + 0.03 * Math.sin(t * 60)),
        mouth: [
          [0, 'm'],
          [0.09, 'e'],
          [0.4, 'x'],
          [0.68, 'x'],
        ],
        amp: t => Math.min(1, t * 22) * Math.max(0, 1 - t / 0.68) ** 0.6 * (0.7 + 0.3 * Math.sin(t * 120)),
        g: 0.5,
        size,
        breath: 0.16,
        nasal: 0.3,
      });
    },
  },
  crunch: {
    sec: 0.55,
    lv: -28,
    n: 4,
    make(s) {
      for (const [at, g] of [
        [0, 1],
        [0.2, 0.6],
        [0.35, 0.42],
      ]) {
        crackle(s, { at, dur: 0.1, rate: 480, g: 0.9 * g, f: [800, 5500], len: [0.0008, 0.004], shape: k => 1 - k });
        hiss(s, { at, d: 0.012, g: 0.24 * g, f: 1300, q: 0.6 });
        thud(s, 170, 0.12 * g, at, 0.04);
      }
    },
  },
  /** Жуёт с аппетитом: вилка, мягкое «чав-чав», «м-м». */
  eat: {
    sec: 1.35,
    lv: -31,
    n: 3,
    *make(s, i) {
      modes(s, bar(jit(s.r, 2450, 0.05), 0.12, 0.6), 0.14, 0, 0.05);
      for (let k = 0; k < 4; k++) {
        const at = 0.14 + k * 0.19;
        hiss(s, { at, a: 0.015, dur: 0.1, rel: 0.05, g: 0.18, f: 520, to: 1100, q: 1.3 });
        crackle(s, { at, dur: 0.08, rate: 170, g: 0.2, f: [700, 2800] });
        tone(s, { at: at + 0.02, dur: 0.07, f: [190, 270], g: 0.1, a: 0.015, rel: 0.03 });
      }
      yield;
      const f = [130, 205, 160][i];
      vox(s, {
        at: 0.92,
        dur: 0.4,
        f0: t => f * (1 + 0.28 * Math.sin((Math.PI * t) / 0.4)),
        mouth: [
          [0, 'm'],
          [0.4, 'm'],
        ],
        amp: t => Math.min(1, t * 14, (0.4 - t) * 8),
        g: 0.5,
        size: 1 + (i % 2) * 0.12,
        nasal: 0.5,
      });
    },
  },
  /** Скромная офисная отрыжка. */
  burp: {
    sec: 0.6,
    lv: -33,
    n: 2,
    make(s, i) {
      const f = [92, 118][i];
      vox(s, {
        at: 0,
        dur: 0.5,
        f0: t => f * (1 + 0.35 * Math.sin(t * 7) - 0.4 * t) * (1 + 0.16 * Math.sin(t * 170)),
        mouth: [
          [0, 'u'],
          [0.16, 'o'],
          [0.34, 'a'],
          [0.5, 'x'],
        ],
        amp: t => Math.min(1, t * 26) * Math.max(0, 1 - t / 0.5) ** 0.5 * (0.55 + 0.45 * Math.abs(Math.sin(t * 74))),
        g: 0.6,
        breath: 0.3,
        open: 0.8,
      });
    },
  },
  gulp: {
    sec: 0.52,
    lv: -31,
    n: 3,
    make(s) {
      glug(s, 0, jit(s.r, 210, 0.1), 0.5, 0.12);
      glug(s, 0.2, jit(s.r, 165, 0.1), 0.6, 0.15);
      hiss(s, { at: 0.36, a: 0.03, dur: 0.14, rel: 0.08, g: 0.05, f: 1400 });
    },
  },
  step: {
    sec: 0.24,
    lv: -36,
    n: 5,
    make(s) {
      const toe = jit(s.r, 0.075, 0.15);
      thud(s, jit(s.r, 88, 0.08), 0.4, 0, 0.06);
      wood(s, jit(s.r, 190, 0.1), 0.2, 0, 0.035, 0.9);
      hiss(s, { at: toe, a: 0.006, d: 0.016, g: 0.09, f: 900, q: 0.6 });
    },
  },
  /** Офисная дверь: ручка, доводчик, стук. */
  door: {
    sec: 1.0,
    lv: -29,
    n: 2,
    make(s) {
      modes(s, bar(1250, 0.06, 0.5), 0.16, 0, 0.08);
      plastic(s, 480, 0.35, 0.015);
      tone(s, {
        at: 0.12,
        dur: 0.42,
        f: t => 250 + 130 * t + 16 * Math.sin(t * 40),
        h: [1, 0.5, 0.6, 0.3, 0.2],
        g: 0.022,
        a: 0.1,
        rel: 0.15,
        mod: t => 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 38),
      });
      hiss(s, { at: 0.1, a: 0.2, dur: 0.5, rel: 0.2, g: 0.05, f: 420, q: 0.7 });
      thud(s, 82, 0.85, 0.62, 0.13);
      wood(s, 155, 0.4, 0.62, 0.1, 0.9);
      modes(s, bar(1650, 0.06, 0.5), 0.09, 0.64, 0.06);
    },
  },
  /** Смех двоих-троих, каждый раз другая компания. */
  laugh: {
    sec: 1.6,
    lv: -32,
    n: 4,
    *make(s, i) {
      const cast = [
        { f: 265, z: 1.15, v: 'a' as const, d: 0.155, n: 6, at: 0 },
        { f: 150, z: 0.98, v: 'o' as const, d: 0.185, n: 5, at: 0.14 },
        { f: 330, z: 1.2, v: 'i' as const, d: 0.125, n: 6, at: 0.3 },
        { f: 118, z: 0.92, v: 'a' as const, d: 0.21, n: 5, at: 0.05 },
      ];
      for (const [q, k] of [
        [i, 1],
        [(i + 1) % 4, 0.7],
        [(i + 2) % 4, i % 2 ? 0.5 : 0],
      ]) {
        const c = cast[q];
        if (k)
          for (let n = 0; n < c.n; n++) {
            const f = c.f * (1.25 - n * 0.075) * jit(s.r, 1, 0.04);
            ha(s, {
              at: c.at + n * c.d * jit(s.r, 1, 0.05),
              dur: c.d * 0.78,
              f: [f * 1.1, f * 0.86],
              v: c.v,
              g: 0.4 * k * 0.9 ** n,
              size: c.z,
              h: 0.2,
            });
          }
        yield;
      }
    },
  },
  /** Ах! Общий вдох и «о-о». */
  gasp: {
    sec: 0.95,
    lv: -31,
    n: 3,
    *make(s, i) {
      hiss(s, { a: 0.16, dur: 0.24, rel: 0.05, g: 0.2, f: 1100, to: 2600, q: 0.9 });
      hiss(s, { at: 0.03, a: 0.14, dur: 0.22, rel: 0.05, g: 0.1, f: 3600, q: 0.7 });
      for (const [f, z, at] of [
        [250, 1.14, 0.25],
        [205, 1.08, 0.28],
        [135, 0.95, 0.31],
      ].slice(0, 2 + (i % 2)))
        (ha(s, { at, dur: 0.52, f: [f * 1.4, f * 0.92], v: i === 1 ? 'a' : 'o', g: 0.34, size: z, breath: 0.2 }), yield);
    },
  },
  /** Компания одобрительно гудит и хлопает. */
  crowd: {
    sec: 2.5,
    lv: -32,
    n: 2,
    *make(s) {
      yield* chatter(s, 2.3, 7, 0.34, 0.35);
      for (const [f, z] of [
        [245, 1.14],
        [160, 1],
        [290, 1.18],
        [120, 0.94],
      ]) {
        vox(s, {
          at: s.r() * 0.15,
          dur: 1.5,
          f0: t => f * (1 + 0.28 * Math.sin(Math.min(1, t / 0.9) * 2.6)),
          mouth: [
            [0, 'u'],
            [0.5, 'o'],
            [1, 'a'],
            [1.5, 'o'],
          ],
          amp: t => Math.min(1, t * 5) * Math.max(0, 1 - t / 1.5) ** 0.8,
          g: 0.22,
          size: z,
          tilt: 2000,
        });
        yield;
      }
      yield;
      for (let i = 0; i < 75; i++) {
        const k = s.r();
        hiss(s, {
          at: 0.25 + k * 1.95,
          a: 0.001,
          d: span(s.r, 0.004, 0.01),
          g: 0.3 * (1 - k * 0.8) * span(s.r, 0.3, 1),
          f: span(s.r, 900, 1900),
          q: 0.9,
        });
      }
    },
  },
} satisfies Record<string, Recipe>;
