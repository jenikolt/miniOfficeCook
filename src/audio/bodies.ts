// Из чего сделана кухня: дерево, посуда, стекло, пластик, жесть, капли. Общие кирпичики рецептов.
import { bar, hiss, jit, modes, span, tone, type Mode, type Rnd, type Take } from './dsp';
/** Маримба: тёплая замена «пищалкам» интерфейса. */
export function mallet(s: Take, f: number, g: number, at = 0, t = 0.5) {
  f = jit(s.r, f, 0.002);
  const k = span(s.r, 0.7, 1.35);
  modes(
    s,
    [
      [f, t, 1],
      [f * 3.93, t * 0.28, 0.22 * k],
      [f * 9.4, t * 0.1, 0.07 * k],
    ],
    g,
    at,
    0.05,
  );
  hiss(s, { at, d: 0.004, g: g * 0.16, f: 900, q: 0.6 });
}
/** Вибрафон и челеста: долгий чистый звон. */
export const vibe = (s: Take, f: number, g: number, at: number, t = 1.1) =>
  modes(
    s,
    [
      [f, t, 1],
      [f * 1.002, t, 0.5],
      [f * 4, t * 0.4, 0.14],
    ],
    g,
    at,
  );
export const wood = (s: Take, f: number, g: number, at: number, t = 0.09, ms = 0.35) =>
  modes(
    s,
    [
      [f, t, 1],
      [jit(s.r, f * 1.72, 0.03), t * 0.8, 0.7],
      [jit(s.r, f * 2.9, 0.03), t * 0.6, 0.5],
      [jit(s.r, f * 4.6, 0.03), t * 0.45, 0.3],
    ],
    g,
    at,
    ms,
  );
/** Кружка, тарелка: короткий глуховатый звон. */
export const ceramic = (r: Rnd, k = 1): Mode[] =>
  (
    [
      [1430, 0.13, 1],
      [1492, 0.11, 0.6],
      [2610, 0.09, 0.6],
      [3920, 0.06, 0.4],
      [5480, 0.04, 0.25],
    ] as Mode[]
  ).map(([f, t, a]) => [jit(r, f * k, 0.015), t, a]);
/** Банка, бутылка, стакан: звон тоньше и дольше. */
export const glass = (r: Rnd, f = 2100, t = 0.35): Mode[] =>
  [1, 1.014, 2.32, 4.25, 6.63].map((k, i) => [jit(r, f * k, 0.01), t / (1 + i * 0.55), [1, 0.5, 0.55, 0.35, 0.2][i]] as Mode);
/** Пластик и контейнеры: быстро глохнет. */
export function plastic(s: Take, f: number, g: number, at: number) {
  wood(s, f, g, at, 0.045, 0.3);
  hiss(s, { at, d: 0.005, g: g * 0.25, f: f * 3.4, q: 0.7 });
}
/** Капля: пузырёк с растущей частотой. */
export const drop = (s: Take, at: number, f: number, g: number, len = 0.06) =>
  tone(s, { at, dur: len, f: [f, f * 1.7], g, a: 0.004, d: len * 0.32, rel: len * 0.4 });
/** Бульк: большой пузырь с низким «ул». */
export function glug(s: Take, at: number, f: number, g: number, len = 0.13) {
  tone(s, { at, dur: len, f: t => f * (0.8 + 0.9 * (t / len) ** 1.6), h: [1, 0.3, 0.12], g, a: len * 0.2, rel: len * 0.5 });
  hiss(s, { at, a: len * 0.3, dur: len, rel: len * 0.5, g: g * 0.22, f: f * 2.6, q: 1.1 });
}
/** Мягкий глухой удар. */
export function thud(s: Take, f: number, g: number, at = 0, t = 0.12) {
  tone(s, { at, dur: t * 1.6, f: [f * 1.5, f], g, a: 0.002, d: t * 0.4, rel: t * 0.5 });
  hiss(s, { at, a: 0.001, d: t * 0.12, g: g * 0.45, f: f * 5, t: 'lp' });
}
/** Дробь: предмет подпрыгивает и успокаивается. */
export function rattle(s: Take, at: number, n: number, gap: number, hit: (at: number, k: number) => void) {
  for (let i = 0, t = at; i < n; i++) {
    hit(t, 0.75 ** i);
    t += gap * 0.8 ** i * span(s.r, 0.75, 1.25);
  }
}
export { bar };
