// Ячейки атласа пятен (assets/textures/stains*.webp) и свойства видов. Порядок ячеек задаёт tools/textures/stains.py.
import type * as THREE from 'three';
import { STAINS, type StainKind } from '../core/looks';
export const COLS = 6,
  ROWS = 4,
  /** Клеток маски на пятно. */
  M = 32;
export interface Kind {
  /** Ячейки атласа на выбор. */
  cells: number[];
  /** шероховатость, сила рельефа */ r: number;
  bump: number;
  /** как вписать в прямоугольник: stretch — растянуть, contain — сохранить форму, cover — обрезать россыпь */
  fit: 'stretch' | 'contain' | 'cover';
  /** можно повернуть на четверть (без верха и низа) */ turn?: boolean;
  /** на стене течёт вниз */ drip?: boolean;
}
const DRIP = STAINS.length,
  GLASS = DRIP + 1,
  BOOT = DRIP + 2,
  STREAMER = DRIP + 3;
export const DRIP_CELL = DRIP;
const c = (k: StainKind, ...more: number[]) => [STAINS.indexOf(k), ...more];
export const KINDS: Record<StainKind, Kind> = {
  wine: { cells: c('wine', STAINS.indexOf('wine'), GLASS), r: 0.16, bump: 0.5, fit: 'stretch', turn: true, drip: true },
  coffee: { cells: c('coffee'), r: 0.3, bump: 0.35, fit: 'contain', turn: true, drip: true },
  tea: { cells: c('tea'), r: 0.2, bump: 0.6, fit: 'stretch', turn: true, drip: true },
  beet: { cells: c('beet'), r: 0.2, bump: 0.9, fit: 'stretch', turn: true, drip: true },
  mayo: { cells: c('mayo'), r: 0.2, bump: 1.6, fit: 'stretch' },
  ketchup: { cells: c('ketchup'), r: 0.13, bump: 1.5, fit: 'stretch', drip: true },
  champagne: { cells: c('champagne'), r: 0.08, bump: 0.6, fit: 'stretch', turn: true, drip: true },
  grease: { cells: c('grease'), r: 0.1, bump: 0.8, fit: 'stretch', turn: true },
  footprint: { cells: c('footprint', BOOT), r: 0.6, bump: 0.3, fit: 'contain' },
  handprint: { cells: c('handprint'), r: 0.35, bump: 0.4, fit: 'contain' },
  confetti: { cells: c('confetti', STREAMER), r: 0.45, bump: 0.5, fit: 'cover', turn: true },
  wax: { cells: c('wax'), r: 0.34, bump: 1.8, fit: 'stretch', turn: true },
  kiss: { cells: c('kiss'), r: 0.35, bump: 0.4, fit: 'contain' },
  slush: { cells: c('slush'), r: 0.14, bump: 1.0, fit: 'stretch', turn: true },
  marker: { cells: c('marker'), r: 0.45, bump: 0, fit: 'contain' },
  glitter: { cells: c('glitter'), r: 0.3, bump: 0.3, fit: 'cover', turn: true },
  soot: { cells: c('soot'), r: 0.95, bump: 0.1, fit: 'stretch', turn: true },
  crumbs: { cells: c('crumbs'), r: 0.8, bump: 1.6, fit: 'cover', turn: true },
};
/** Где в ячейке вообще есть пятно: M × M на каждую. По этому считается остаток. */
export function coverage(tex: THREE.Texture | null): Float32Array[] {
  const w = COLS * M,
    h = ROWS * M,
    out = Array.from({ length: COLS * ROWS }, () => new Float32Array(M * M).fill(1)),
    img = tex?.image as CanvasImageSource | undefined;
  if (!img) return out;
  const cv = document.createElement('canvas');
  // вдвое крупнее: браузер уменьшает картинку с пропусками, мелкая россыпь потерялась бы
  cv.width = w * 2;
  cv.height = h * 2;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w * 2, h * 2);
  const d = g.getImageData(0, 0, w * 2, h * 2).data;
  out.forEach((o, i) => {
    const x0 = (i % COLS) * M,
      y0 = Math.floor(i / COLS) * M;
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        let s = 0;
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += d[(((y0 + y) * 2 + b) * w * 2 + (x0 + x) * 2 + a) * 4];
        o[y * M + x] = Math.max(0, Math.min(1, (s / 1020 - 0.2) / 0.3));
      }
  });
  return out;
}
const INK_W = 1024,
  INK_H = 1024,
  /** Надписей маркером одновременно; больше — занимают место самых старых. */
  INKS = 8;
/** Надписи от руки: один холст на все, 2 × 4 места. */
export class Ink {
  static readonly cols = 2;
  static readonly rows = INKS / 2;
  readonly canvas = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private next = 0;
  constructor(private changed: () => void) {
    this.canvas.width = INK_W;
    this.canvas.height = INK_H;
    this.g = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.g.fillStyle = '#000';
    this.g.fillRect(0, 0, INK_W, INK_H);
  }
  /** Нарисовать текст в прямоугольнике пропорции aspect; вернуть место и покрытие. */
  write(text: string, aspect: number): { slot: number; cover: Float32Array } {
    const slot = this.next++ % INKS,
      w = INK_W / Ink.cols,
      h = INK_H / Ink.rows,
      x = (slot % Ink.cols) * w,
      y = Math.floor(slot / Ink.cols) * h,
      g = this.g;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = '#000';
    g.fillRect(x, y, w, h);
    // место растянется до пропорций пятна: рисуем в его координатах
    const W = 1000 * aspect,
      H = 1000;
    g.translate(x + 6, y + 6);
    g.scale((w - 12) / W, (h - 12) / H);
    g.fillStyle = g.strokeStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    let size = 620,
      lines: string[] = [];
    for (; size > 60; size *= 0.92) {
      g.font = `400 ${size}px Neucha, "Comic Sans MS", cursive`;
      lines = [];
      let ok = true;
      for (const part of text.split('\n')) {
        let cur = '';
        for (const word of part.split(/\s+/)) {
          const t = cur ? cur + ' ' + word : word;
          if (g.measureText(t).width > W * 0.94 && cur) {
            lines.push(cur);
            cur = word;
          } else cur = t;
          if (g.measureText(word).width > W * 0.94) ok = false;
        }
        lines.push(cur);
      }
      if (ok && lines.length * size * 0.92 < H * 0.95) break;
    }
    // толстый стержень: обводка поверх буквы, строки слегка гуляют
    g.lineWidth = size * 0.035;
    lines.forEach((l, i) => {
      g.save();
      g.translate(W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 0.92);
      g.rotate((((i * 37 + text.length * 13) % 7) - 3) * 0.008);
      g.fillText(l, 0, 0);
      g.strokeText(l, 0, 0);
      g.restore();
    });
    g.restore();
    const d = g.getImageData(x, y, w, h).data,
      cover = new Float32Array(M * M),
      sx = w / M,
      sy = h / M;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        let s = 0;
        for (let b = 0; b < sy; b += 2) for (let a = 0; a < sx; a += 2) s += d[((j * sy + b) * w + i * sx + a) * 4];
        cover[j * M + i] = Math.min(1, (s / 255 / ((sx * sy) / 4)) * 2.5);
      }
    this.changed();
    return { slot, cover };
  }
}
