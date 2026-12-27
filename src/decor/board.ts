// Пробковая доска: постоянные объявления и записки игры поверх. Записки игры — один холст и одна сетка.
import * as THREE from 'three';
import { AT } from '../core/layout';
import type { Note } from '../core/types';
import { canvasTexture, fuse, paperMaterial } from './atlas';
import type { Kit } from './kit';
import { drawPaper, paperGeo } from './paper';
import { hash } from './text';
const W = 1.1,
  H = 0.85,
  /** Места записок игры: x, y, наклон. Первое место — для самой свежей. */
  SLOTS: [number, number, number][] = [
    [0.03, -0.24, -2],
    [0.33, -0.22, 3],
    [-0.27, -0.25, 2.5],
    [0.2, 0.02, -4],
    [-0.1, 0.03, 4],
    [0.42, 0.05, 2],
  ],
  SIZE = { sticky: [0.2, 0.2], sheet: [0.23, 0.29], scrap: [0.24, 0.16] } as const,
  CELL = 340;
export function createBoard(kit: Kit) {
  const { ctx } = kit,
    [X, Y, Z] = AT.board,
    box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(X + x, Y + y, z);
      m.castShadow = m.receiveShadow = true;
      ctx.fixed.add(m);
    };
  box(W - 0.04, H - 0.04, 0.012, ctx.mats.get('cork'), 0, 0, Z - 0.006);
  const wood = ctx.mats.get('wood');
  for (const s of [-1, 1]) {
    box(W + 0.02, 0.035, 0.03, wood, 0, (s * H) / 2, Z);
    box(0.035, H - 0.035, 0.03, wood, (s * W) / 2, 0, Z);
  }
  const pin = (x: number, y: number, c: number) => {
    const m = kit.mesh(kit.flat(new THREE.SphereGeometry(0.0085, 8, 6).scale(1, 1, 0.8)), 0.9, new THREE.Color(c));
    m.position.set(X + x, Y + y, Z + 0.014);
    kit.room.add(m);
  };
  const put = (id: string, x: number, y: number, rz: number, size: [number, number], c: number) => {
    kit.hang(kit.page(id), size, [X + x, Y + y, Z], { rz });
    const a = (rz * Math.PI) / 180,
      up = size[1] / 2 - 0.007;
    pin(x - Math.sin(a) * up, y + Math.cos(a) * up, c);
  };
  put('payroll', -0.4, 0.22, 1.5, [0.2, 0.27], 0x2f63b0);
  put('poster', -0.16, 0.24, -1, [0.22, 0.29], 0xefc13a);
  put('order', 0.085, 0.24, 1, [0.2, 0.26], 0xc9211f);
  put('mugs', 0.31, 0.3, -2.5, [0.2, 0.17], 0x58a55c);
  put('tearoff', 0.44, 0.09, 2, [0.17, 0.2], 0x2f63b0);
  put('card', -0.42, -0.02, -4, [0.19, 0.13], 0xc9211f);
  put('snapSerega', -0.47, -0.17, 3, [0.1, 0.115], 0xefc13a);
  put('snapParty', -0.46, -0.31, -5, [0.1, 0.115], 0x58a55c);
  const at = (x: number, y: number): [number, number, number] => [X + x, Y + y, Z + 0.02];
  kit.tap('payroll', 'Ведомость на подарки', ['«Костик — морально». Бухгалтерия такую валюту не принимает.', 'Серёга сдал 300 рублей. Уволился пять лет назад, а совесть работает.'], [0.2, 0.27, 0.03], at(-0.4, 0.22));
  kit.tap('poster', 'Афиша корпоратива', ['Сегодня в 18:00. «Уборка: по желанию». Запомним это слово.', 'Дресс-код не указан. Артур уже спросил, можно ли без галстука, но в бороде.'], [0.22, 0.29, 0.03], at(-0.16, 0.24));
  kit.tap('order', 'Приказ № 47', ['Ответственный: рыба. Рыба с приказом ознакомлена, подпись отсутствует.', 'Дело о крабовых палочках слушается второй год. Палочки молчат.'], [0.2, 0.26, 0.03], at(0.085, 0.24));
  kit.tap('mugs', 'Объявление о кружках', '«Кружки сами себя не моют». Эксперимент продолжается. Кружки не сдаются.', [0.2, 0.17, 0.03], at(0.31, 0.3));
  kit.tap('tearoff', 'Сдам место у батареи', 'Два желающих уже оторвали телефон. Зима близко к окну.', [0.17, 0.2, 0.03], at(0.44, 0.09));
  kit.tap('card', 'Открытка поставщика', 'Поставщик скрепок пишет каждый год. Скрепки кончились в 2013-м, а дружба осталась.', [0.19, 0.13, 0.03], at(-0.42, -0.02));
  kit.tap('snaps', 'Старые снимки', ['Серёга. Подпись с сердечком, почерк бухгалтерский. Тамара Ильинична не комментирует.', 'Новый год 2010. Оливье на фото, кажется, то же самое.'], [0.12, 0.27, 0.03], at(-0.46, -0.24));

  // записки игры
  const canvas = document.createElement('canvas');
  canvas.width = CELL * 3;
  canvas.height = CELL * 2 + 16;
  const g = canvas.getContext('2d')!,
    tex = canvasTexture(canvas, ctx),
    live = new THREE.Mesh(new THREE.BufferGeometry(), paperMaterial('paper:board', tex, false)),
    shade = new THREE.Mesh(new THREE.BufferGeometry(), kit.ink.mat),
    PINS = ['#c9211f', '#2f63b0', '#efc13a', '#58a55c'];
  // нижняя кромка холста — цвета кнопок: они в одной сетке с бумагой
  PINS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(i * 16, CELL * 2, 16, 16);
  });
  live.receiveShadow = true;
  const group = new THREE.Group();
  group.name = 'decor:notes';
  group.add(live, shade);
  group.position.set(X, Y, Z);
  ctx.live.add(group);
  let shown: Note[] = [];
  const swap = (m: THREE.Mesh, src: THREE.Object3D[]) => {
    const p = new THREE.Group();
    if (src.length) p.add(...src);
    const f = fuse(p, 'x').children[0] as THREE.Mesh | undefined;
    for (const q of src) (q as THREE.Mesh).geometry.dispose();
    m.geometry.dispose();
    m.geometry = f?.geometry ?? new THREE.BufferGeometry();
    m.visible = !!f;
  };
  const board = (notes: Note[]) => {
    shown = notes.slice(-SLOTS.length);
    const papers: THREE.Object3D[] = [],
      shades: THREE.Object3D[] = [];
    shown.forEach((n, i) => {
      const age = shown.length - 1 - i,
        [x, y, rz] = SLOTS[age],
        [w, h] = SIZE[n.style],
        k = (CELL - 8) / Math.max(w, h),
        pw = w * k,
        ph = h * k,
        cx = (i % 3) * CELL + 4,
        cy = ((i / 3) | 0) * CELL + 4;
      g.save();
      g.beginPath();
      g.rect(cx - 4, cy - 4, CELL, CELL);
      g.clip();
      g.translate(cx, cy);
      drawPaper(g, pw, ph, n.text, n.style, { by: n.by });
      g.restore();
      const q = { u0: cx / canvas.width, u1: (cx + pw) / canvas.width, v0: 1 - (cy + ph) / canvas.height, v1: 1 - cy / canvas.height },
        m = new THREE.Mesh(paperGeo(n.style, w, h, hash(n.text), q), live.material as THREE.Material),
        s = kit.shade(w, h),
        a = (rz * Math.PI) / 180,
        up = 0.016 + i * 0.0035;
      m.position.set(x, y, up);
      m.rotation.z = s.rotation.z = a;
      s.position.set(x, y - h * 0.03, up - 0.0026);
      papers.push(m);
      shades.push(s);
      const dot = new THREE.SphereGeometry(0.0095, 8, 6),
        uv = dot.attributes.uv as THREE.BufferAttribute;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, ((hash(n.text) % 4) * 16 + 8) / canvas.width, 8 / canvas.height);
      const d = new THREE.Mesh(dot, live.material as THREE.Material);
      d.position.set(x - Math.sin(a) * (h / 2 - 0.008), y + Math.cos(a) * (h / 2 - 0.008), up + 0.006);
      papers.push(d);
    });
    swap(live, papers);
    swap(shade, shades);
    tex.needsUpdate = true;
  };
  ctx.taps.add({
    id: 'decor:notes',
    label: 'Свежие записки',
    obj: live,
    say: () => {
      const n = shown[shown.length - 1];
      return n ? `«${n.text}»${n.by ? ' — ' + n.by : ''}` : '';
    },
  });
  kit.taps++;
  board([]);
  return board;
}
