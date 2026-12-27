// Письмо на холсте: перенос строк, подбор кегля, рука и печать.
import { rng } from '../core/anim';
export type G = CanvasRenderingContext2D;
export const HAND = 'Neucha, "Comic Sans MS", cursive',
  PRINT = '"Golos Text", Arial, sans-serif';
export const INK = { blue: '#22409a', dark: '#2b2a33', red: '#c2231c', green: '#2b7a46', pencil: '#6a6a72' };
export const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const font = (px: number, hand = true, weight = 400) => `${hand ? 400 : weight} ${px}px ${hand ? HAND : PRINT}`;
/** Разбить по словам под ширину w текущим шрифтом; слишком длинное слово режется. */
export function wrap(g: G, text: string, w: number) {
  const out: string[] = [];
  for (const par of text.split('\n')) {
    let line = '';
    for (let word of par.split(/\s+/)) {
      while (g.measureText(word).width > w && word.length > 2) {
        let n = word.length - 1;
        while (n > 1 && g.measureText(word.slice(0, n) + '-').width > w) n--;
        if (line) (out.push(line), (line = ''));
        out.push(word.slice(0, n) + '-');
        word = word.slice(n);
      }
      const next = line ? line + ' ' + word : word;
      if (line && g.measureText(next).width > w) (out.push(line), (line = word));
      else line = next;
    }
    out.push(line);
  }
  return out;
}
export interface TextBox {
  x: number;
  y: number;
  w: number;
  h: number;
  hand?: boolean;
  weight?: number;
  max?: number;
  min?: number;
  color?: string;
  align?: 'left' | 'center';
  valign?: 'top' | 'middle';
  lead?: number;
  seed?: number;
}
/** Вписать текст самым крупным кеглем, при котором он помещается целиком и слова не режутся. Вернёт низ текста. */
export function fit(g: G, text: string, b: TextBox) {
  const hand = b.hand ?? true,
    lead = b.lead ?? (hand ? 1.02 : 1.2);
  let lo = b.min ?? 8,
    hi = b.max ?? b.h;
  const words = text.split(/\s+/),
    ok = (px: number) => {
      g.font = font(px, hand, b.weight);
      if (px > 24 && words.some(q => g.measureText(q).width > b.w)) return false;
      return wrap(g, text, b.w).length * px * lead <= b.h;
    };
  for (let i = 0; i < 9; i++) {
    const m = (lo + hi) / 2;
    ok(m) ? (lo = m) : (hi = m);
  }
  return write(g, text, lo, { ...b, lead });
}
/** Написать заданным кеглем. */
export function write(g: G, text: string, px: number, b: TextBox) {
  const hand = b.hand ?? true,
    lead = b.lead ?? (hand ? 1.02 : 1.2),
    r = rng(b.seed ?? hash(text));
  g.font = font(px, hand, b.weight);
  g.fillStyle = b.color ?? (hand ? INK.blue : INK.dark);
  g.textAlign = b.align ?? 'left';
  g.textBaseline = 'middle';
  const L = wrap(g, text, b.w),
    H = L.length * px * lead,
    y0 = b.y + (b.valign === 'middle' ? (b.h - H) / 2 : 0),
    x = b.align === 'center' ? b.x + b.w / 2 : b.x;
  L.forEach((s, i) => {
    g.save();
    g.translate(x + (hand ? (r() - 0.5) * px * 0.16 : 0), y0 + (i + 0.52) * px * lead);
    if (hand) g.rotate((r() - 0.5) * 0.022);
    g.fillText(s, 0, 0);
    g.restore();
  });
  return y0 + H;
}
export function line(g: G, pts: number[], color: string, w: number, wob = 0, seed = 1) {
  const r = rng(seed);
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i] + (r() - 0.5) * wob, pts[i + 1] + (r() - 0.5) * wob);
  g.stroke();
}
export function ring(g: G, x: number, y: number, rx: number, ry: number, color: string, w: number, turns = 1.12, a0 = -1) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = a0 + (i / 40) * turns * Math.PI * 2,
      k = 1 + (i / 40) * 0.07;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
  }
  g.stroke();
}
