// Кухня: стена, столешница у задней кромки, подоконник, углы. Рабочие зоны из ZONES свободны.
import * as THREE from 'three';
import { AT, ROOM, WINDOW } from '../core/layout';
import { flag } from './office-pages';
import { flake, H, type Draw } from './pages';
import { tinsel, type Lights } from './garland';
import type { Kit } from './kit';
import { rng } from '../core/anim';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const BACK = ROOM.z0;
/** Белое на стекле просвечивает: нормали смотрят на свет, а не вдоль стены. */
function bright(m: THREE.Mesh) {
  const n = new THREE.Vector3(0.2, 0.75, 0.65).normalize().applyQuaternion(m.quaternion.clone().invert()),
    a = m.geometry.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, n.x, n.y, n.z);
}
export function buildKitchen(kit: Kit, lights: Lights) {
  const { ctx } = kit;
  // ── растяжка: одна буква потерялась и заменена распечаткой ──
  const word = 'С НОВЫМ ГОДОМ',
    x0 = -2.02,
    x1 = 1.12,
    curve = (t: number) => V(x0 + (x1 - x0) * t, 2.66 - 0.36 * t * (1 - t), BACK + 0.03),
    cols = ['#c4211d', '#2b7a56', '#d99a2a', '#2f63b0'];
  const string = new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => curve(i / 14)));
  kit.room.add(kit.mesh(kit.flat(new THREE.TubeGeometry(string, 40, 0.0035, 4)), 0, new THREE.Color(0xe9e0cb)));
  [...word].forEach((ch, i) => {
    if (ch === ' ') return;
    const t = (i + 0.5) / word.length,
      lost = i === 9,
      p = curve(t),
      w = 0.185,
      h = 0.235,
      m = kit.pic('flag' + (lost ? 'x' : ch + (i % 4)), w, h, flag(ch, cols[i % 4], lost), 0, 480);
    kit.hang(m, [w, h], [p.x, p.y - h / 2 + 0.004, BACK + 0.022], { rz: lost ? -7 : Math.sin(i * 2.3) * 2.5 });
  });
  kit.tap('banner', 'Растяжка', ['Букву «О» унесли на важные переговоры. Замена временная, четвёртый год.', '«С НОВЫМ ГОДОМ». Каким именно, не уточняется: растяжка многоразовая.'], [x1 - x0, 0.3, 0.06], [(x0 + x1) / 2, 2.46, BACK + 0.05]);
  // ── календарь и венок ──
  const [cx, cy] = AT.calendar;
  kit.hang(kit.page('month'), [0.3, 0.36], [cx, cy, BACK], { rz: 0.6 });
  kit.tap('calendar', 'Календарь на 2016-й', ['30 декабря обведено красным. Кто-то ждал этого дня с первого января.', '2016-й, год Обезьяны. Судя по холодильнику, заслуженно.'], [0.3, 0.36, 0.04], [cx, cy, BACK + 0.02]);
  kit.model('wreath', { at: [1.21, 2.1, BACK], k: 0.86 });
  kit.tap('wreath', 'Венок', 'Венок делала Алёна на тренинге по сплочению. Остальные сплочённо смотрели.', [0.3, 0.3, 0.08], [1.21, 2.255, BACK + 0.04]);
  kit.tap('clock', 'Часы', () => (ctx.env.mood > 0.5 ? 'Часы идут. Больше тут никто никуда не спешит.' : 'Спешат на пять минут, чтобы обед начинался раньше. Заканчивается он по другим часам.'), [0.36, 0.36, 0.06], [AT.clock[0], AT.clock[1], BACK + 0.04]);
  // ── столешница: только задняя кромка ──
  const C = (n: string, x: number, z: number, ry = 0, k = 1) => kit.model(n, { at: [x, AT.sink[1], z], ry, k });
  C('tea_box', -0.95, -2.318, 3, 0.95);
  C('sugar_jar', -0.77, -2.325, 30, 0.9);
  C('napkins', -0.615, -2.33, -4, 0.85);
  C('soap_bottle', 0.225, -2.335, -12, 0.95);
  C('fir_vase', 1.205, -2.31, 0, 1);
  C('cookie_tin', 2.09, -2.285, 0, 0.92);
  kit.tap('tea', 'Чай «Что было»', ['Чай пакетированный, ассорти. Вкусы: чёрный, чёрный и пыль.', 'Один пакетик на троих — это не бедность, это командная работа.'], [0.2, 0.2, 0.13], [-0.95, 1.0, -2.32]);
  kit.tap('sugar', 'Сахарница', 'Ложка стоит вертикально. Сахар здесь с конференции 2012 года, единым куском.', [0.11, 0.17, 0.11], [-0.77, 0.98, -2.32]);
  kit.tap('tin', 'Жестянка из-под печенья', ['Открываешь печенье, а там нитки. В каждой стране, в каждой семье, в каждом офисе.', 'Костик открывал её четыре раза. Надежда умирает последней.'], [0.2, 0.1, 0.2], [2.09, 0.94, -2.28]);
  kit.tap('soap', 'Средство для посуды', 'Полная бутылка. Куплена в марте. Делайте выводы.', [0.08, 0.23, 0.07], [0.225, 1.0, -2.33]);
  kit.model('towel', { at: [2.44, 0.76, BACK], k: 0.92 });
  kit.tap('towel', 'Полотенце', 'Полотенце для рук, посуды, стола и одного случая, о котором не говорят.', [0.28, 0.42, 0.08], [2.44, 0.96, BACK + 0.04]);
  // объявление над чайником
  kit.hang(kit.note('НЕ УНОСИТЬ!\nЧайник общий. Даже если вы в отпуск.', 'sheet', { w: 0.2, h: 0.14 }), [0.2, 0.14], [0.97, 1.36, BACK], { rz: -2 });
  kit.tap('kettleSign', 'Записка над чайником', 'Прошлый чайник уехал в Анапу. Есть магнит.', [0.2, 0.14, 0.04], [0.97, 1.36, BACK + 0.02]);
  // ── верх шкафов ──
  const top = AT.cabinets[1] + 0.65;
  const crate = (x: number, w: number, h: number, text: string, ry: number, color = 0xbd9668) => {
    const g = new THREE.Group();
    g.add(kit.box(w, h, 0.24, color, [0, h / 2, 0]), kit.box(w * 0.16, h + 0.002, 0.242, 0xd9c08f, [0, h / 2, 0], 0.5));
    const s = kit.note(text, 'scrap', { w: Math.min(0.24, w * 0.75), h: h * 0.62, color: 0xf6f1e2 });
    s.position.set(0, h * 0.5, 0.123);
    g.add(s);
    kit.room.add(kit.pose(g, { at: [x, top, -2.24], ry }));
  };
  crate(-0.72, 0.34, 0.17, 'ИГРУШКИ 2009 не ронять', 3);
  crate(0.72, 0.36, 0.19, 'ВАЖНОЕ разобрать до 2013', -4);
  kit.model('bubble_tea', { at: [0.42, top, -2.2], ry: 20, k: 1.05 });
  kit.tap('crate', 'Коробка «Важное»', 'Внутри зарядки от телефонов, которых уже нет, и одна лыжа.', [0.36, 0.2, 0.25], [0.72, top + 0.1, -2.24]);
  kit.tap('boba', 'Бабл-ти на шкафу', ['Бабл-ти на высоте 2 метра 15 сантиметров. Стоял тут и в октябре. Шарики окрепли.', 'Мода 2016 года: пьёшь чай, а он тебя жуёт.'], [0.12, 0.2, 0.12], [0.42, top + 0.1, -2.2]);
  // ── углы, подоконник, батарея ──
  kit.model('plant_ficus', { at: [-3.28, 0, 1.68], ry: 40, k: 0.8 });
  kit.model('bubble_tea', { at: [-3.23, 0.2, 1.745], ry: -30, rz: 14, k: 0.85 });
  kit.tap('ficus', 'Фикус Валентин', ['Кто-то поливает фикус бабл-ти. Фикус не против: у него теперь своя фракция шариков.', 'Фикус Валентин. В штате с 1998 года, ни одного больничного.'], [0.5, 0.95, 0.5], [-3.28, 0.55, 1.68]);
  const sx = WINDOW.x - 0.13;
  kit.model('plant_spider', { at: [sx, 0.92, 0.36], ry: 70, k: 0.95 });
  kit.model('plant_succulent', { at: [sx + 0.02, 0.92, -1.36], ry: 10, k: 1.2 });
  kit.tap('spider', 'Хлорофитум', 'Говорят, он очищает воздух. После рыбы Эдуарда Марковича он просил отгул.', [0.4, 0.35, 0.4], [sx, 1.07, 0.36]);
  kit.model('mittens', { at: [WINDOW.x - 0.158, 0.5, -0.95], ry: -90 });
  kit.tap('mittens', 'Варежки на батарее', 'Варежки сушатся с понедельника. Хозяин греет руки о кофемашину.', [0.08, 0.26, 0.26], [WINDOW.x - 0.17, 0.62, -0.95]);
  kit.model('extinguisher', { at: [-3.45, 0, 0.42], ry: 65 });
  kit.model('santa_hat', { at: [-3.45, 0.425, 0.42], ry: -20, k: 0.55, rz: 6 });
  kit.tap('fire', 'Огнетушитель', ['Огнетушитель в колпаке: праздник праздником, а микроволновка рядом.', 'Проверен 12.2015. Проверяющий: Гена. Метод проверки: «тяжёлый».'], [0.22, 0.65, 0.22], [-3.45, 0.32, 0.42]);
  // ── окно: снежинки из бумаги и зубной пасты ──
  const gx = WINDOW.x - 0.045,
    r = rng(12),
    paste: Draw = (g, w) => (g.fillStyle = 'rgba(255,255,255,.012)', g.fillRect(-9, -9, w + 18, w + 18), flake(g, w / 2, w / 2, w * 0.45, 'rgba(255,255,255,.95)', w * 0.042, 3));
  for (const [z, y, s] of [[0.2, 2.13, 0.26], [-0.12, 2.22, 0.15], [0.3, 1.86, 0.13], [-1.2, 2.14, 0.24], [-0.95, 2.24, 0.13], [-1.29, 1.88, 0.12]]) {
    const m = kit.inkPic('flake', s, s, paste, 560);
    m.rotation.set(0, -Math.PI / 2, r() * 2, 'YXZ');
    m.position.set(gx, y, z);
    bright(m);
    kit.inkK.add(m);
  }
  // пасту на стекле перегородки видно с обеих сторон, со стороны офиса — наоборот
  const y17: Draw = (g, w, h) => {
    g.fillStyle = 'rgba(255,255,255,.012)';
    g.fillRect(-9, -9, w + 18, h + 18);
    H(g, 'Ура, 2017!', w * 0.03, 0, w * 0.94, h, 'rgba(255,255,255,.96)', { align: 'center' });
  };
  const hey = kit.inkPic('hey', 0.72, 0.2, y17, 420);
  hey.rotation.y = Math.PI / 2;
  hey.position.set(-3.622, 1.98, 1.1);
  bright(hey);
  kit.inkK.add(hey);
  for (const [z, y, s] of [[1.62, 1.95, 0.17], [0.58, 2.0, 0.15], [1.72, 1.72, 0.1]]) {
    const m = kit.inkPic('flake', s, s, paste, 560);
    m.rotation.set(0, Math.PI / 2, r() * 2, 'YXZ');
    m.position.set(-3.622, y, z);
    bright(m);
    kit.inkK.add(m);
  }
  kit.tap('paste', 'Надпись на стекле', 'Зубной пастой, по старинке. Из офиса читается «!7102 ,арУ». Там довольны не меньше.', [0.05, 0.24, 0.8], [-3.6, 1.98, 1.1]);
  // ── гирлянды: окно и задняя стена под потолком ──
  const wx = WINDOW.x - 0.035,
    a = WINDOW.z - WINDOW.w / 2 - 0.05,
    b = WINDOW.z + WINDOW.w / 2 + 0.05,
    y1 = WINDOW.y1 + 0.07;
  lights.string([V(wx, 1.12, a), V(wx, 1.7, a - 0.01), V(wx, y1, a), V(wx, y1 - 0.05, (a + b) / 2), V(wx, y1, b), V(wx, 1.7, b + 0.01), V(wx, 1.12, b)], 0.105, kit.room);
  const line = [V(-3.5, 2.72, BACK + 0.04), V(-1.75, 2.72, BACK + 0.04), V(0, 2.73, BACK + 0.04), V(1.75, 2.72, BACK + 0.04), V(3.5, 2.72, BACK + 0.04)];
  lights.string(line, 0.115, kit.room, { sag: 0.07 });
  // мишура: рама доски и часы
  const [bx, by] = AT.board,
    red = tinsel(kit, [V(bx - 0.56, by + 0.3, -2.35), V(bx - 0.56, by + 0.44, -2.35), V(bx - 0.28, by + 0.42, -2.34), V(bx, by + 0.45, -2.35), V(bx + 0.28, by + 0.42, -2.34), V(bx + 0.56, by + 0.44, -2.35), V(bx + 0.56, by + 0.26, -2.35)], 0xe0362f, 0.028, 3);
  kit.room.add(red);
}
