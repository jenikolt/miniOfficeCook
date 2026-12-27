// ctx.paper: бумажки с текстом по ходу игры. Одинаковые берутся из кэша; давние освобождают видеопамять.
import * as THREE from 'three';
import type { Ctx, Note } from '../core/types';
import { canvasTexture, paperMaterial, sheetGeo } from './atlas';
import { css, fit, hash, INK, line, type G } from './text';
export type Style = Note['style'] | 'label' | 'marker';
export interface PaperOpt {
  w?: number;
  h?: number;
  color?: number;
  by?: string;
}
/** Размер по умолчанию, пикселей по длинной стороне. */
const KIND: Record<Style, { w: number; h: number; px: number }> = {
  sticky: { w: 0.11, h: 0.11, px: 288 },
  sheet: { w: 0.21, h: 0.28, px: 512 },
  scrap: { w: 0.13, h: 0.085, px: 288 },
  label: { w: 0.095, h: 0.042, px: 256 },
  marker: { w: 0.3, h: 0.1, px: 512 },
};
const STICKY = [0xffe27a, 0xffe27a, 0xffe27a, 0xffb3c4, 0xaee3b0, 0xffc98a];
export const HANDS = [INK.blue, INK.blue, INK.dark, INK.red, INK.green, INK.pencil];
/** Нарисовать бумажку на холсте любого размера: общая для игры, доски и атласа. */
export function drawPaper(g: G, W: number, H: number, text: string, style: Style, o: PaperOpt = {}) {
  const s = hash(text),
    pen = HANDS[hash(o.by ?? text) % HANDS.length],
    m = Math.min(W, H);
  if (style === 'marker') {
    const ink = o.color ?? 0x24242b,
      c = new THREE.Color(ink);
    // едва заметная подложка цвета чернил: без неё по краям букв тёмная кайма
    g.fillStyle = `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},0.012)`;
    g.fillRect(-4, -4, W + 8, H + 8);
    g.lineJoin = 'round';
    fit(g, text, { x: W * 0.04, y: H * 0.05, w: W * 0.92, h: H * 0.9, color: css(ink), align: 'center', valign: 'middle', lead: 0.95 });
    return;
  }
  const base = o.color ?? (style === 'sticky' ? STICKY[s % STICKY.length] : style === 'scrap' ? 0xf1ecdc : 0xfbfaf5);
  g.fillStyle = css(base);
  g.fillRect(-4, -4, W + 8, H + 8);
  const by = o.by ? m * (style === 'sheet' ? 0.09 : 0.13) : 0,
    seed = s;
  if (style === 'sticky') {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, 'rgba(90,60,0,.13)');
    q.addColorStop(0.16, 'rgba(90,60,0,0)');
    q.addColorStop(0.75, 'rgba(255,255,255,0)');
    q.addColorStop(1, 'rgba(255,255,255,.28)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    fit(g, text, { x: W * 0.07, y: H * 0.08, w: W * 0.87, h: H * 0.86 - by, color: pen, max: H * 0.3, valign: 'middle', seed });
  } else if (style === 'scrap') {
    // клочок в клетку
    g.globalAlpha = 0.35;
    const st = m / 7;
    for (let x = st * 0.4; x < W; x += st) line(g, [x, 0, x, H], '#7ea3c8', m * 0.006);
    for (let y = st * 0.6; y < H; y += st) line(g, [0, y, W, y], '#7ea3c8', m * 0.006);
    g.globalAlpha = 1;
    fit(g, text, { x: W * 0.06, y: H * 0.07, w: W * 0.88, h: H * 0.88 - by, color: pen, max: H * 0.36, valign: 'middle', seed });
  } else if (style === 'label') {
    const c = ['#2f6fb0', '#b8352c', '#2f8a55', '#8a4f9c'][s % 4],
      b = Math.max(2, H * 0.055);
    g.strokeStyle = c;
    g.lineWidth = b;
    g.strokeRect(b * 1.3, b * 1.3, W - b * 2.6, H - b * 2.6);
    fit(g, text, { x: W * 0.09, y: H * 0.13, w: W * 0.82, h: H * 0.78, color: INK.dark, max: H * 0.7, align: 'center', valign: 'middle', lead: 0.94, seed });
  } else {
    // распечатка: первая строка — заголовок
    const i = text.indexOf('\n'),
      head = i > 0 && i < 60 ? text.slice(0, i) : '',
      body = head ? text.slice(i + 1) : text;
    let y = H * 0.07;
    if (head) {
      y = fit(g, head, { x: W * 0.08, y, w: W * 0.84, h: H * 0.24, hand: false, weight: 700, max: W * 0.125, color: '#1d1e24', align: 'center' }) + H * 0.02;
      line(g, [W * 0.12, y, W * 0.88, y], '#c2231c', Math.max(1.5, m * 0.008));
      y += H * 0.03;
    }
    fit(g, body, { x: W * 0.08, y, w: W * 0.84, h: H * 0.93 - by - y, hand: false, weight: 500, max: W * 0.135, color: '#26272e', valign: head ? 'top' : 'middle' });
  }
  if (o.by) fit(g, '— ' + o.by, { x: W * 0.3, y: H - by * 1.25, w: W * 0.64, h: by * 1.1, color: pen, max: by, seed });
}
/** Форма листа по стилю: стикер держится верхом и топорщится, листок волнится. */
export function paperGeo(style: Style, w: number, h: number, seed: number, cell: Parameters<typeof sheetGeo>[2] = null) {
  const side = 0.6 + ((seed >> 5) % 10) / 12;
  return style === 'marker'
    ? sheetGeo(w, h, cell)
    : style === 'label'
      ? sheetGeo(w, h, cell, { nx: 6, ny: 1 })
      : style === 'sticky'
        ? sheetGeo(w, h, cell, { curl: 0.055 * side, corner: 0.12 * side, seed })
        : style === 'scrap'
          ? sheetGeo(w, h, cell, { curl: 0.05, corner: 0.09 * side, sway: 0.0015, torn: 0.018, nx: 6, ny: 4, seed })
          : sheetGeo(w, h, cell, { curl: 0.018, corner: 0.05 * side, sway: 0.002, seed });
}
interface Entry {
  mat: THREE.MeshStandardMaterial;
  geo: THREE.BufferGeometry;
  used: number;
}
export function createMaker(ctx: Ctx) {
  const cache = new Map<string, Entry>(),
    MAX = ctx.quality.mobile ? 56 : 90;
  let n = 0;
  const make = (text: string, style: Style, o: PaperOpt = {}) => {
    const k = KIND[style] ?? KIND.sticky,
      w = o.w ?? k.w,
      h = o.h ?? k.h,
      key = [style, text, w, h, o.color ?? '', o.by ?? ''].join('|');
    let e = cache.get(key);
    if (!e) {
      const px = k.px / Math.max(w, h),
        c = document.createElement('canvas');
      c.width = Math.max(16, Math.round(w * px));
      c.height = Math.max(16, Math.round(h * px));
      drawPaper(c.getContext('2d')!, c.width, c.height, text, style, o);
      const tex = canvasTexture(c, ctx);
      e = { mat: paperMaterial('paper:' + style, tex, style === 'marker'), geo: paperGeo(style, w, h, hash(text)), used: 0 };
      cache.set(key, e);
      if (cache.size > MAX) {
        const [old, q] = [...cache].reduce((a, b) => (b[1].used < a[1].used && b[0] !== key ? b : a), ['', { used: Infinity }] as [string, Entry]);
        // бумажка, которую ещё держит сцена, не пропадёт: three заново отправит её холст в видеопамять
        if (old) (q.mat.map?.dispose(), q.mat.dispose(), q.geo.dispose(), cache.delete(old));
      }
    }
    e.used = ++n;
    const m = new THREE.Mesh(e.geo, e.mat);
    m.name = 'paper';
    m.receiveShadow = true;
    m.userData.dynamic = true;
    return m;
  };
  return { make, count: () => cache.size };
}
