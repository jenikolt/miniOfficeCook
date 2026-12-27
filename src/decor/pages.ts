// Постоянные бумаги кухни: объявления, графики, ведомость, открытка. Рисуются один раз в атлас.
import { rng } from '../core/anim';
import { fit, font, INK, line, ring, write, type G, type TextBox } from './text';
export type Draw = (g: G, w: number, h: number) => void;
export const fill = (g: G, c: string, x = -8, y = -8, w = 9999, h = 9999) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export const T = (g: G, s: string, x: number, y: number, w: number, h: number, o: Partial<TextBox> = {}) => fit(g, s, { x, y, w, h, hand: false, weight: 700, align: 'center', valign: 'middle', color: '#26272e', ...o });
export const H = (g: G, s: string, x: number, y: number, w: number, h: number, color = INK.blue, o: Partial<TextBox> = {}) => fit(g, s, { x, y, w, h, color, valign: 'middle', ...o });
export function blob(g: G, x: number, y: number, r: number, c: string, sx = 1, sy = 1, a = 0) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r * sx, r * sy, a, 0, 7);
  g.fill();
}
export function poly(g: G, p: number[], c: string) {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
  g.closePath();
  g.fill();
}
export function flake(g: G, x: number, y: number, r: number, c: string, w: number, k = 2) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      cx = Math.cos(a),
      cy = Math.sin(a);
    line(g, [x, y, x + cx * r, y + cy * r], c, w);
    for (let j = 1; j <= k; j++) {
      const q = (r * j) / (k + 0.7),
        l = r * 0.3 * (1 - (j - 1) * 0.25);
      for (const s of [-1, 1]) line(g, [x + cx * q, y + cy * q, x + cx * q + Math.cos(a + s * 0.95) * l, y + cy * q + Math.sin(a + s * 0.95) * l], c, w * 0.8);
    }
  }
}
export function fir(g: G, x: number, y: number, h: number, c = '#2d7a4b') {
  for (let i = 0; i < 3; i++) {
    const t = y - h + (i * h) / 4,
      w = h * (0.19 + i * 0.1);
    poly(g, [x, t, x - w, t + h * 0.4, x + w, t + h * 0.4], c);
  }
  fill(g, '#7b5232', x - h * 0.045, y - h * 0.12, h * 0.09, h * 0.12);
}
/** Кружок от чашки: на важном документе обязателен. */
export function cupRing(g: G, x: number, y: number, r: number) {
  g.save();
  g.globalAlpha = 0.3;
  ring(g, x, y, r, r, '#8a5a2c', r * 0.1, 0.93, 0.6);
  g.globalAlpha = 0.16;
  ring(g, x, y, r * 0.93, r * 0.93, '#8a5a2c', r * 0.07, 0.6, 2);
  g.restore();
}
const poster: Draw = (g, w, h) => {
  fill(g, '#c5261f');
  const r = rng(4);
  for (let i = 0; i < 26; i++) flake(g, r() * w, r() * h, w * (0.02 + r() * 0.03), 'rgba(255,255,255,.55)', w * 0.005, 1);
  T(g, 'НОВОГОДНИЙ\nКОРПОРАТИВ', w * 0.05, h * 0.075, w * 0.9, h * 0.24, { color: '#fff6dc', lead: 1.02 });
  fir(g, w * 0.5, h * 0.62, h * 0.28, '#1f6b40');
  for (const [a, b, c] of [[0.46, 0.5, '#ffd95a'], [0.55, 0.53, '#ffd95a'], [0.5, 0.44, '#fff'], [0.41, 0.58, '#fff'], [0.58, 0.59, '#ffb0a0']] as [number, number, string][]) blob(g, a * w, b * h, w * 0.016, c);
  T(g, '★', w * 0.44, h * 0.3, w * 0.12, h * 0.07, { color: '#ffd95a' });
  fill(g, '#fff6dc', w * 0.07, h * 0.66, w * 0.86, h * 0.29);
  T(g, '30 декабря, 18:00\nна кухне', w * 0.1, h * 0.67, w * 0.8, h * 0.17, { color: '#a81d18' });
  T(g, 'Конкурсы, танцы, оливье. Уборка: по желанию.', w * 0.1, h * 0.84, w * 0.8, h * 0.1, { weight: 500 });
  g.save();
  g.translate(w * 0.72, h * 0.955);
  g.rotate(-0.05);
  H(g, 'желания нет!', -w * 0.18, -h * 0.03, w * 0.42, h * 0.06, INK.blue);
  g.restore();
};
/** График дежурств, который никто не соблюдает. */
const duty: Draw = (g, w, h) => {
  fill(g, '#fdfcf6');
  T(g, 'ГРАФИК ДЕЖУРСТВ ПО КУХНЕ', w * 0.05, h * 0.05, w * 0.9, h * 0.12);
  const days = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ'],
    who = [
      ['Гена', 'Гена', 'кактус'],
      ['Артур', 'на звонке', 'Костик'],
      ['Алёна', 'тренинг', 'Костик'],
      ['Мира', 'Мира', 'Мира!'],
      ['Т. И.', 'НЕТ', 'Костик'],
    ],
    x0 = w * 0.04,
    y0 = h * 0.18,
    cw = (w * 0.92) / 5,
    rh = (h * 0.77) / 4;
  fill(g, '#cfe3da', x0, y0, cw * 5, rh * 0.8);
  for (let i = 0; i < 5; i++) {
    T(g, days[i], x0 + i * cw, y0, cw, rh * 0.8, { max: rh * 0.62 });
    for (let j = 0; j < 3; j++) {
      const y = y0 + rh * (0.8 + j * 1.06);
      H(g, who[i][j], x0 + i * cw + cw * 0.06, y, cw * 0.88, rh, j ? (j > 1 ? INK.red : INK.blue) : INK.dark, { align: 'center', max: rh * 0.52 });
      if (j < 2 && who[i][j + 1] !== who[i][j]) line(g, [x0 + i * cw + cw * 0.08, y + rh * 0.62, x0 + i * cw + cw * 0.92, y + rh * 0.42], j ? INK.red : INK.blue, h * 0.012, 2, i + j);
    }
  }
  for (let i = 0; i <= 5; i++) line(g, [x0 + i * cw, y0, x0 + i * cw, h * 0.95], '#8c9a96', h * 0.007);
  for (const y of [y0, y0 + rh * 0.8, y0 + rh * 1.86, y0 + rh * 2.92, h * 0.95]) line(g, [x0, y, x0 + cw * 5, y], '#8c9a96', h * 0.007);
};
const payroll: Draw = (g, w, h) => {
  fill(g, '#faf8ee');
  T(g, 'ВЕДОМОСТЬ\nна подарки, по 300 ₽', w * 0.05, h * 0.055, w * 0.9, h * 0.155);
  const rows: [string, string, string][] = [
    ['Виктор Палыч', '5000', INK.dark],
    ['Тамара Ил.', '300,00', INK.blue],
    ['Гена', '0,3 тыс', INK.pencil],
    ['Алёна', '300 + ♥', INK.red],
    ['Артур', 'завтра', INK.dark],
    ['Мира', '300 семян', INK.green],
    ['Эд. Марк.', 'оспорено', INK.blue],
    ['Костик', 'морально', INK.pencil],
    ['Серёга (?)', '300', INK.dark],
  ];
  const y0 = h * 0.22,
    rh = (h * 0.72) / rows.length;
  rows.forEach(([a, b, c], i) => {
    if (i % 2 === 0) fill(g, '#efe9d6', w * 0.05, y0 + i * rh, w * 0.9, rh);
    write(g, a, rh * 0.62, { x: w * 0.08, y: y0 + i * rh + rh * 0.12, w: w * 0.6, h: rh, hand: false, weight: 500 });
    H(g, b, w * 0.6, y0 + i * rh, w * 0.34, rh, c, { max: rh * 0.92 });
  });
  line(g, [w * 0.58, y0, w * 0.58, y0 + rh * rows.length], '#b9ae92', 2);
  cupRing(g, w * 0.8, h * 0.16, w * 0.13);
};
const mugs: Draw = (g, w, h) => {
  fill(g, '#fffdf4');
  T(g, 'УВАЖАЕМЫЕ КОЛЛЕГИ!', w * 0.04, h * 0.09, w * 0.92, h * 0.15, { color: '#c2231c' });
  T(g, 'Кружки сами себя не моют. Мы проверяли: 9 дней.', w * 0.05, h * 0.24, w * 0.9, h * 0.39, { weight: 500 });
  H(g, 'мало ждали', w * 0.05, h * 0.62, w * 0.5, h * 0.15);
  H(g, 'моя почти отмокла!', w * 0.32, h * 0.78, w * 0.64, h * 0.17, INK.green);
  line(g, [w * 0.52, h * 0.64, w * 0.6, h * 0.58], INK.blue, 2);
};
const tearoff: Draw = (g, w, h) => {
  fill(g, '#fbf6e8');
  T(g, 'СДАМ МЕСТО\nУ БАТАРЕИ', w * 0.04, h * 0.07, w * 0.92, h * 0.24, { color: '#1f4f8a' });
  T(g, 'Вид на парковку, розетка, соседи тихие (кактус). Оплата печеньем.', w * 0.05, h * 0.31, w * 0.9, h * 0.36, { weight: 500 });
  const n = 6,
    cw = w / n;
  fill(g, '#b88a5a', 0, h * 0.7, w, h);
  for (let i = 0; i < n; i++) {
    if (i === 1 || i === 4) continue;
    fill(g, '#fbf6e8', i * cw + 2, h * 0.69, cw - 4, h * 0.4);
    g.save();
    g.translate(i * cw + cw / 2, h * 0.845);
    g.rotate(-Math.PI / 2);
    T(g, 'Гена, 104', -h * 0.135, -cw * 0.4, h * 0.27, cw * 0.8, { weight: 500 });
    g.restore();
  }
};
const card: Draw = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#1d3f74');
  q.addColorStop(1, '#5f93c4');
  g.fillStyle = q;
  g.fillRect(-4, -4, w + 8, h + 8);
  blob(g, w * 0.84, h * 0.2, h * 0.09, '#fff3c4');
  const r = rng(8);
  for (let i = 0; i < 40; i++) blob(g, r() * w, r() * h * 0.8, h * 0.006 + r() * h * 0.007, '#fff');
  blob(g, w * 0.3, h * 1.15, h * 0.42, '#eef5fb', 2.2);
  blob(g, w * 0.85, h * 1.2, h * 0.45, '#dbe8f4', 1.9);
  for (let i = 0; i < 4; i++) fir(g, w * (0.08 + i * 0.09), h * (0.93 + (i % 2) * 0.04), h * (0.26 + (i % 3) * 0.06), '#1f5b45');
  T(g, 'С Новым\n2017 годом!', w * 0.06, h * 0.1, w * 0.68, h * 0.42, { color: '#fff6d8' });
  T(g, 'Ваш поставщик скрепок', w * 0.4, h * 0.79, w * 0.57, h * 0.19, { color: '#1d3f74', weight: 500 });
};
const order: Draw = (g, w, h) => {
  fill(g, '#fdfdfb');
  T(g, 'ПРИКАЗ № 47', w * 0.07, h * 0.065, w * 0.86, h * 0.11);
  T(g, 'Рыбу в микроволновке не греть. Ответственный: рыба.', w * 0.05, h * 0.18, w * 0.9, h * 0.33, { weight: 500 });
  line(g, [w * 0.52, h * 0.5, w * 0.76, h * 0.44, w * 0.6, h * 0.54, w * 0.9, h * 0.47], INK.blue, w * 0.012, 6, 5);
  H(g, 'а селёдку?', w * 0.06, h * 0.56, w * 0.45, h * 0.1, INK.green);
  H(g, 'Селёдка — рыба. Э. М.', w * 0.2, h * 0.66, w * 0.76, h * 0.11, INK.dark);
  H(g, 'а крабовые палочки?', w * 0.06, h * 0.77, w * 0.7, h * 0.1, INK.red);
  H(g, 'Вопрос направлен в суд.', w * 0.18, h * 0.87, w * 0.78, h * 0.1, INK.dark);
  // круглая печать
  g.save();
  g.globalAlpha = 0.6;
  ring(g, w * 0.82, h * 0.6, w * 0.12, w * 0.12, '#3b4fb0', w * 0.01, 1);
  ring(g, w * 0.82, h * 0.6, w * 0.075, w * 0.075, '#3b4fb0', w * 0.006, 1);
  g.restore();
};
/** Моментальный снимок: простые фигурки на фоне. */
const snap =
  (bg: string, people: [number, string, string, number][], title: string, hat = false): Draw =>
  (g, w, h) => {
    fill(g, '#fbfaf4');
    const m = w * 0.07,
      ph = h * 0.73;
    g.save();
    g.beginPath();
    g.rect(m, m, w - m * 2, ph);
    g.clip();
    fill(g, bg, 0, 0, w, h);
    fill(g, 'rgba(60,40,20,.25)', 0, m + ph * 0.78, w, h);
    for (const [x, body, hair, s] of people) {
      const k = w * 0.13 * s,
        cx = x * w,
        y = m + ph * 0.52;
      blob(g, cx, y + k * 2.2, k, body, 1.25, 1.5);
      blob(g, cx, y, k * 0.8, hair, 1.05, 1.08);
      blob(g, cx, y + k * 0.14, k * 0.66, '#eec3a2');
      for (const q of [-1, 1]) blob(g, cx + q * k * 0.24, y + k * 0.05, k * 0.09, '#2b2a33');
      g.strokeStyle = '#a2332c';
      g.lineWidth = k * 0.12;
      g.beginPath();
      g.arc(cx, y + k * 0.28, k * 0.26, 0.2, 2.9);
      g.stroke();
      if (hat) (poly(g, [cx - k * 0.7, y - k * 0.45, cx + k * 0.65, y - k * 0.5, cx + k * 0.2, y - k * 1.6], '#c5261f'), blob(g, cx + k * 0.2, y - k * 1.6, k * 0.2, '#fff'));
    }
    g.restore();
    H(g, title, w * 0.06, h * 0.8, w * 0.88, h * 0.18, INK.dark, { align: 'center' });
  };
const month: Draw = (g, w, h) => {
  // календарь: картинка с петухом, сетка декабря 2016-го
  fill(g, '#fdfbf3');
  const p = h * 0.46;
  fill(g, '#f0b63c', 0, 0, w, p);
  blob(g, w * 0.5, p * 1.25, w * 0.6, '#e8f1f6', 1.2, 0.55);
  blob(g, w * 0.78, p * 0.28, w * 0.1, '#fff2bf');
  rooster(g, w * 0.42, p * 0.6, p * 0.38);
  T(g, 'ИДЁТ ПЕТУХ.\nОбезьяна, на выход!', w * 0.56, p * 0.45, w * 0.41, p * 0.34, { color: '#8e1614' });
  T(g, 'ДЕКАБРЬ 2016', w * 0.06, p + h * 0.01, w * 0.88, h * 0.085, { color: '#c2231c' });
  const cw = (w * 0.92) / 7,
    y0 = p + h * 0.1,
    rh = (h * 0.98 - y0) / 6;
  ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].forEach((d, i) => T(g, d, w * 0.04 + i * cw, y0, cw, rh, { weight: 500, max: rh * 0.62, color: i > 4 ? '#c2231c' : '#7a7a80' }));
  for (let d = 1; d <= 31; d++) {
    const c = (d + 2) % 7,
      r = Math.floor((d + 2) / 7) + 1,
      x = w * 0.04 + c * cw,
      y = y0 + r * rh;
    T(g, String(d), x, y, cw, rh, { max: rh * 0.82, color: c > 4 ? '#c2231c' : '#26272e' });
    if (d < 30) line(g, [x + cw * 0.22, y + rh * 0.8, x + cw * 0.78, y + rh * 0.2], 'rgba(34,64,154,.75)', h * 0.004, 4, d);
  }
  ring(g, w * 0.04 + 4.5 * cw, y0 + 5.48 * rh, cw * 0.48, rh * 0.5, INK.red, h * 0.008);
};
export function rooster(g: G, x: number, y: number, r: number) {
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = ['#1f6b40', '#2f63b0', '#8e1614', '#c5261f', '#1f6b40', '#2f63b0'][i];
    g.lineWidth = r * 0.17;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - r * 0.35, y + r * 0.1);
    g.quadraticCurveTo(x - r * (0.8 + i * 0.1), y - r * (1.5 - i * 0.24), x - r * (1.25 + 0.04 * i), y - r * (0.35 - i * 0.14));
    g.stroke();
  }
  line(g, [x - r * 0.05, y + r * 0.6, x - r * 0.05, y + r * 1.15, x + r * 0.15, y + r * 1.15], '#d98a1c', r * 0.09);
  line(g, [x + r * 0.2, y + r * 0.6, x + r * 0.2, y + r * 1.1, x + r * 0.42, y + r * 1.1], '#d98a1c', r * 0.09);
  blob(g, x, y + r * 0.2, r * 0.62, '#c5261f', 1.12, 0.82, -0.25);
  poly(g, [x + r * 0.1, y + r * 0.4, x + r * 0.62, y + r * 0.25, x + r * 0.72, y - r * 0.62, x + r * 0.36, y - r * 0.68], '#e8862a');
  blob(g, x + r * 0.54, y - r * 0.68, r * 0.25, '#e8862a');
  for (let i = 0; i < 3; i++) blob(g, x + r * (0.4 + i * 0.14), y - r * (0.95 - Math.abs(i - 1) * -0.03), r * 0.11, '#d2231c');
  poly(g, [x + r * 0.76, y - r * 0.74, x + r * 1.05, y - r * 0.62, x + r * 0.76, y - r * 0.56], '#f7d046');
  blob(g, x + r * 0.7, y - r * 0.42, r * 0.09, '#d2231c', 0.8, 1.4);
  blob(g, x + r * 0.6, y - r * 0.73, r * 0.05, '#1d1e24');
  blob(g, x - r * 0.12, y + r * 0.16, r * 0.36, '#8e1614', 1.1, 0.6, -0.4);
}
export function clockFace(g: G, w: number) {
  const c = w / 2;
  fill(g, '#fbf9f1');
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      k = i % 5 ? 0.9 : 0.85;
    line(g, [c + Math.sin(a) * c * k, c - Math.cos(a) * c * k, c + Math.sin(a) * c * 0.94, c - Math.cos(a) * c * 0.94], '#2b2a33', w * (i % 5 ? 0.006 : 0.014));
  }
  for (let i = 1; i <= 12; i++) {
    const a = (i * Math.PI) / 6;
    T(g, String(i), c + Math.sin(a) * c * 0.68 - w * 0.09, c - Math.cos(a) * c * 0.68 - w * 0.08, w * 0.18, w * 0.16, { max: w * 0.125, color: i === 1 ? '#c2231c' : '#2b2a33' });
  }
  // сектор обеда закрашен фломастером: час дня
  g.save();
  g.globalAlpha = 0.28;
  g.fillStyle = '#e2ad36';
  g.beginPath();
  g.moveTo(c, c);
  g.arc(c, c, c * 0.56, -Math.PI / 3, -Math.PI / 6);
  g.fill();
  g.restore();
  T(g, 'обед', c - w * 0.13, c + w * 0.11, w * 0.26, w * 0.09, { hand: true, color: INK.red });
}
/** Размер в метрах и рисунок. */
export const PAGES: Record<string, { w: number; h: number; draw: Draw; /** пикселей на метр: далёкому хватает меньше */ dens?: number }> = {
  poster: { w: 0.22, h: 0.29, draw: poster },
  duty: { w: 0.3, h: 0.2, draw: duty },
  payroll: { w: 0.2, h: 0.27, draw: payroll },
  mugs: { w: 0.2, h: 0.17, draw: mugs },
  tearoff: { w: 0.17, h: 0.2, draw: tearoff },
  card: { w: 0.19, h: 0.13, draw: card },
  order: { w: 0.2, h: 0.26, draw: order },
  month: { w: 0.3, h: 0.36, draw: month },
  snapParty: { w: 0.1, h: 0.115, draw: snap('#3d5f86', [[0.24, '#7a3a63', '#6b4730', 0.9], [0.5, '#2f3a4c', '#b5b3ae', 1.1], [0.77, '#d49a2a', '#2e241f', 0.95]], 'НГ-2010', true) },
  snapSerega: { w: 0.1, h: 0.115, draw: snap('#8fb5a8', [[0.5, '#3f7a55', '#b5532a', 1.5]], 'Серёга ♥') },
  snapPicnic: { w: 0.1, h: 0.115, draw: snap('#8dc3e6', [[0.3, '#c4211d', '#d9b36c', 1], [0.68, '#3c5f85', '#2e241f', 1.15]], 'шашлыки') },
};
