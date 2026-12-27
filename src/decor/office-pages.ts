// Бумаги офиса, магниты-картинки и флажки растяжки.
import { rng } from '../core/anim';
import { blob, fill, fir, flake, H, PAGES, poly, T, type Draw } from './pages';
import { INK, line, ring } from './text';
const motiv: Draw = (g, w, h) => {
  fill(g, '#1f3a4a');
  const m = w * 0.08;
  g.save();
  g.beginPath();
  g.rect(m, m, w - 2 * m, h * 0.6);
  g.clip();
  fill(g, '#f3b562', 0, 0, w, h);
  blob(g, w * 0.5, h * 0.42, w * 0.17, '#fff0c0');
  poly(g, [0, h * 0.7, w * 0.3, h * 0.28, w * 0.52, h * 0.56, w * 0.72, h * 0.36, w, h * 0.7], '#7a5a7d');
  poly(g, [w * 0.3, h * 0.28, w * 0.22, h * 0.39, w * 0.31, h * 0.37, w * 0.38, h * 0.39], '#fff');
  // тянут один стул вчетвером
  for (let i = 0; i < 4; i++) {
    const x = w * (0.22 + i * 0.13),
      y = h * 0.59;
    line(g, [x, y, x + w * 0.02, y - h * 0.05], '#1d1e24', w * 0.022);
    blob(g, x + w * 0.027, y - h * 0.068, w * 0.02, '#1d1e24');
    line(g, [x + w * 0.02, y - h * 0.042, x + w * 0.075, y - h * 0.036], '#1d1e24', w * 0.012);
  }
  fill(g, '#1d1e24', w * 0.72, h * 0.52, w * 0.09, h * 0.018);
  fill(g, '#1d1e24', w * 0.795, h * 0.46, w * 0.016, h * 0.075);
  for (const x of [0.725, 0.795]) fill(g, '#1d1e24', w * x, h * 0.53, w * 0.014, h * 0.06);
  g.restore();
  T(g, 'КОМАНДА', w * 0.1, h * 0.7, w * 0.8, h * 0.1, { color: '#fff' });
  T(g, 'Вместе можно сделать за неделю то, что один делает за час.', w * 0.08, h * 0.81, w * 0.84, h * 0.15, { color: '#cfe0e6', weight: 500 });
};
const best: Draw = (g, w, h) => {
  fill(g, '#c99b3c');
  fill(g, '#fbf6e6', w * 0.06, h * 0.045, w * 0.88, h * 0.91);
  T(g, 'ЛУЧШИЙ СОТРУДНИК МЕСЯЦА', w * 0.1, h * 0.06, w * 0.8, h * 0.17, { color: '#8e1614' });
  fill(g, '#8fb5a8', w * 0.2, h * 0.25, w * 0.6, h * 0.45);
  g.save();
  g.beginPath();
  g.rect(w * 0.2, h * 0.25, w * 0.6, h * 0.45);
  g.clip();
  blob(g, w * 0.5, h * 0.74, w * 0.22, '#3f7a55', 1, 0.8);
  blob(g, w * 0.5, h * 0.44, w * 0.145, '#b5532a', 1, 1.05);
  blob(g, w * 0.5, h * 0.47, w * 0.12, '#eec3a2');
  for (const q of [-1, 1]) blob(g, w * (0.5 + q * 0.045), h * 0.455, w * 0.013, '#26272e');
  ring(g, w * 0.5, h * 0.485, w * 0.05, w * 0.045, '#a2332c', w * 0.012, 0.36, 0.45);
  g.restore();
  T(g, 'СЕРЁГА', w * 0.12, h * 0.71, w * 0.76, h * 0.12);
  T(g, 'март 2011', w * 0.2, h * 0.84, w * 0.6, h * 0.08, { weight: 500 });
};
const evac: Draw = (g, w, h) => {
  fill(g, '#fdfdfb');
  T(g, 'ПЛАН ЭВАКУАЦИИ', w * 0.05, h * 0.03, w * 0.9, h * 0.13, { color: '#1f7a45' });
  const b = (x: number, y: number, a: number, c: number) => line(g, [x * w, y * h, a * w, y * h, a * w, c * h, x * w, c * h, x * w, y * h], '#26272e', w * 0.012);
  b(0.07, 0.2, 0.93, 0.8);
  line(g, [0.5 * w, 0.2 * h, 0.5 * w, 0.42 * h], '#26272e', w * 0.01);
  line(g, [0.5 * w, 0.62 * h, 0.5 * w, 0.8 * h], '#26272e', w * 0.01);
  T(g, 'офис', 0.12 * w, 0.24 * h, 0.3 * w, 0.12 * h, { weight: 500, color: '#7a7a80' });
  T(g, 'кухня', 0.56 * w, 0.24 * h, 0.3 * w, 0.12 * h, { weight: 500, color: '#7a7a80' });
  line(g, [0.18 * w, 0.52 * h, 0.8 * w, 0.52 * h], '#1f9a55', w * 0.025);
  poly(g, [0.78 * w, 0.44 * h, 0.89 * w, 0.52 * h, 0.78 * w, 0.6 * h], '#1f9a55');
  H(g, 'сначала — торт!', w * 0.42, h * 0.62, w * 0.5, h * 0.16, INK.red, { align: 'center' });
  T(g, 'При пожаре сохранять спокойствие и файлы.', w * 0.06, h * 0.82, w * 0.88, h * 0.16, { weight: 500 });
};
const printer: Draw = (g, w, h) => {
  fill(g, '#fbfaf5');
  T(g, 'ПРИНТЕР ЧУВСТВУЕТ СТРАХ', w * 0.07, h * 0.05, w * 0.86, h * 0.36, { color: '#c2231c' });
  T(g, 'Подходить уверенно. Резких движений не делать. Бумагу класть молча.', w * 0.08, h * 0.44, w * 0.84, h * 0.36, { weight: 500 });
  H(g, 'он меня укусил. К.', w * 0.2, h * 0.81, w * 0.74, h * 0.15);
};
const water: Draw = (g, w, h) => {
  fill(g, '#eef6fa');
  T(g, 'Допил бутыль — поставь новую', w * 0.06, h * 0.05, w * 0.88, h * 0.45, { color: '#1f4f8a' });
  H(g, 'я допил не всё: там глоток', w * 0.06, h * 0.53, w * 0.86, h * 0.2);
  H(g, 'и так уже неделю', w * 0.24, h * 0.75, w * 0.7, h * 0.18, INK.red);
};
const tasks: Draw = (g, w, h) => {
  // доска задач отдела: колонка «Готово» девственно чиста
  fill(g, '#fdfefe');
  ['НАДО', 'ДЕЛАЕМ', 'ГОТОВО'].forEach((s, i) => {
    T(g, s, (w * i) / 3 + w * 0.02, h * 0.03, w * 0.29, h * 0.14, { color: ['#1f4f8a', '#b8741c', '#2b7a46'][i] });
    if (i) line(g, [(w * i) / 3, h * 0.04, (w * i) / 3, h * 0.96], '#8c9a96', 3);
  });
  const S: [number, number, string, string][] = [[0.03, 0.2, 'сайт', '#ffe27a'], [0.18, 0.22, 'сдать год', '#ffb3c4'], [0.03, 0.46, 'лого v48', '#aee3b0'], [0.17, 0.5, 'сырок!', '#ffe27a'], [0.05, 0.73, 'отпуск', '#ffc98a'], [0.36, 0.22, 'лого v47', '#aee3b0'], [0.5, 0.26, 'обед', '#ffe27a'], [0.42, 0.55, 'ждём ответ с 2014', '#ffb3c4']];
  for (const [x, y, s, c] of S) (fill(g, c, x * w, y * h, w * 0.135, h * 0.23), H(g, s, x * w + 3, y * h + 2, w * 0.135 - 6, h * 0.23 - 4, INK.dark, { align: 'center', max: h * 0.12 }));
  H(g, 'ёлку нарядили', w * 0.69, h * 0.3, w * 0.28, h * 0.2, INK.green, { align: 'center' });
};
const kitten: Draw = (g, w, h) => {
  fill(g, '#f3c9cf');
  blob(g, w * 0.5, h * 0.95, w * 0.34, '#d98a4a', 1, 1);
  for (const s of [-1, 1]) (poly(g, [w * (0.5 + s * 0.1), h * 0.34, w * (0.5 + s * 0.3), h * 0.16, w * (0.5 + s * 0.31), h * 0.48], '#d98a4a'), blob(g, w * (0.5 + s * 0.11), h * 0.46, w * 0.045, '#26272e'));
  blob(g, w * 0.5, h * 0.5, w * 0.29, '#e59a58', 1, 0.8);
  for (const s of [-1, 1]) (blob(g, w * (0.5 + s * 0.12), h * 0.47, w * 0.055, '#fff'), blob(g, w * (0.5 + s * 0.11), h * 0.475, w * 0.036, '#26272e'), line(g, [w * (0.5 + s * 0.13), h * 0.57, w * (0.5 + s * 0.36), h * 0.55], '#7b4a20', 2));
  blob(g, w * 0.5, h * 0.545, w * 0.022, '#c2495a');
};
/** Экран Миры: логотип, версия 47. */
const scrLogo: Draw = (g, w, h) => {
  fill(g, '#3a3f47');
  fill(g, '#fdfdfb', w * 0.12, h * 0.13, w * 0.66, h * 0.76);
  fill(g, '#23262b', 0, 0, w, h * 0.08);
  T(g, 'лого_финал_финал_v47', w * 0.02, 0, w * 0.5, h * 0.08, { color: '#d8dde2', weight: 500, align: 'left' });
  ['#d2372c', '#efc13a', '#58a55c', '#3d7fbf', '#7a3a63'].forEach((c, i) => fill(g, c, w * 0.83, h * (0.14 + i * 0.1), w * 0.12, h * 0.07));
  for (let i = 0; i < 6; i++) fill(g, '#5b626c', w * 0.03, h * (0.14 + i * 0.1), w * 0.05, h * 0.06);
  blob(g, w * 0.42, h * 0.56, h * 0.17, '#efc13a', 1.25, 0.85);
  blob(g, w * 0.5, h * 0.38, h * 0.1, '#efc13a');
  poly(g, [w * 0.55, h * 0.36, w * 0.61, h * 0.39, w * 0.55, h * 0.42], '#ec8428');
  blob(g, w * 0.515, h * 0.36, h * 0.014, '#26272e');
  T(g, 'сделайте утку серьёзнее', w * 0.16, h * 0.76, w * 0.58, h * 0.1, { hand: true, color: INK.red });
};
/** Экран Артура: план продаж и пасьянс в углу. */
const scrSales: Draw = (g, w, h) => {
  fill(g, '#f4f7fa');
  fill(g, '#2b7a56', 0, 0, w, h * 0.1);
  T(g, 'ПЛАН ПРОДАЖ, ДЕКАБРЬ', w * 0.03, 0, w * 0.6, h * 0.1, { color: '#fff', align: 'left' });
  for (let i = 0; i < 7; i++) fill(g, i === 6 ? '#d2372c' : '#8fb5d9', w * (0.06 + i * 0.072), h * (0.82 - [0.2, 0.26, 0.22, 0.34, 0.3, 0.4, 0.6][i]), w * 0.05, h * [0.2, 0.26, 0.22, 0.34, 0.3, 0.4, 0.6][i]);
  line(g, [w * 0.04, h * 0.82, w * 0.58, h * 0.82], '#5b626c', 2);
  T(g, 'надежда →', w * 0.12, h * 0.16, w * 0.34, h * 0.1, { hand: true, color: INK.red });
  fill(g, '#1f6b40', w * 0.62, h * 0.32, w * 0.35, h * 0.6);
  for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) (fill(g, '#fff', w * (0.64 + i * 0.08), h * (0.38 + j * 0.08), w * 0.068, h * 0.2), T(g, j === i ? '♥7К♠'[i] : '', w * (0.64 + i * 0.08), h * (0.38 + j * 0.08), w * 0.068, h * 0.12, { color: '#c2231c' }));
};
/** Магнит-картинка из отпуска. */
const trip =
  (name: string, sky: string, ground: string, paint: Draw): Draw =>
  (g, w, h) => {
    fill(g, sky);
    blob(g, w * 0.8, h * 0.24, h * 0.13, '#ffe27a');
    fill(g, ground, 0, h * 0.62, w, h);
    paint(g, w, h);
    T(g, name, w * 0.04, h * 0.68, w * 0.92, h * 0.3, { color: '#fff' });
    line(g, [0, 0, w, 0, w, h, 0, h, 0, 0], '#fff', h * 0.07);
  };
Object.assign(PAGES, {
  motiv: { w: 0.4, h: 0.54, draw: motiv, dens: 750 },
  best: { w: 0.24, h: 0.3, draw: best, dens: 1000 },
  evac: { w: 0.32, h: 0.24, draw: evac, dens: 1000 },
  printer: { w: 0.21, h: 0.24, draw: printer, dens: 1000 },
  water: { w: 0.22, h: 0.17, draw: water, dens: 1000 },
  tasks: { w: 0.62, h: 0.36, draw: tasks, dens: 750 },
  scrLogo: { w: 0.452, h: 0.262, draw: scrLogo, dens: 800 },
  scrSales: { w: 0.452, h: 0.262, draw: scrSales, dens: 800 },
  kitten: { w: 0.11, h: 0.14, draw: kitten },
  anapa: { w: 0.1, h: 0.072, draw: trip('АНАПА 2014', '#8dd3ee', '#2f7fb5', (g, w, h) => (poly(g, [w * 0.2, h * 0.62, w * 0.5, h * 0.62, w * 0.44, h * 0.7, w * 0.25, h * 0.7], '#fff'), poly(g, [w * 0.35, h * 0.2, w * 0.35, h * 0.58, w * 0.52, h * 0.58], '#e8442e'))) },
  egypt: { w: 0.1, h: 0.072, draw: trip('ЕГИПЕТ', '#9fd8ef', '#c98a35', (g, w, h) => (poly(g, [w * 0.08, h * 0.64, w * 0.32, h * 0.2, w * 0.56, h * 0.64], '#e2b25a'), poly(g, [w * 0.42, h * 0.64, w * 0.58, h * 0.36, w * 0.74, h * 0.64], '#c99642'))) },
  altai: { w: 0.1, h: 0.072, draw: trip('АЛТАЙ', '#bfe0ee', '#3f7a45', (g, w, h) => (poly(g, [0, h * 0.64, w * 0.3, h * 0.14, w * 0.6, h * 0.64], '#7c8a9c'), poly(g, [w * 0.3, h * 0.14, w * 0.21, h * 0.32, w * 0.39, h * 0.32], '#fff'), fir(g, w * 0.66, h * 0.68, h * 0.36))) },
  dacha: { w: 0.1, h: 0.072, draw: trip('ДАЧА, 6 СОТОК', '#a9dcf0', '#5a934f', (g, w, h) => (fill(g, '#d9b06a', w * 0.24, h * 0.36, w * 0.3, h * 0.28), poly(g, [w * 0.18, h * 0.38, w * 0.39, h * 0.12, w * 0.6, h * 0.38], '#b8352c'))) },
} as typeof PAGES);
/** Флажок растяжки с буквой. */
export const flag =
  (ch: string, bg: string, print = false): Draw =>
  (g, w, h) => {
    fill(g, print ? '#fbfaf5' : bg);
    if (!print) {
      const r = rng(ch.charCodeAt(0));
      for (let i = 0; i < 5; i++) flake(g, r() * w, h * (0.1 + r() * 0.85), w * 0.09, 'rgba(255,255,255,.35)', w * 0.012, 1);
    }
    T(g, ch, 0, h * 0.06, w, h * 0.8, { color: print ? '#26272e' : '#fff8e4', max: h * 0.78 });
    if (print) H(g, 'временно', w * 0.12, h * 0.82, w * 0.76, h * 0.15, INK.red, { align: 'center' });
  };
