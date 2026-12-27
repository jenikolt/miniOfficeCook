// Магниты и записки на дверях холодильников. Двери ставит аниматор, поэтому крепим при первом кадре: лучом ищем эмаль и вешаем на узел двери.
import * as THREE from 'three';
import { FRIDGE, type FridgeId } from '../core/layout';
import { fuse } from './atlas';
import type { Kit } from './kit';
import { PAGES } from './pages';
import type { Style } from './paper';
/** x от середины двери, y от пола; k — масштаб; rz — наклон. */
interface Bit {
  x: number;
  y: number;
  rz?: number;
  k?: number;
  mag?: string;
  page?: string;
  note?: [string, Style, number, number, string?];
  /** чем держится: магнит у верхнего края */
  pin?: string;
}
const LEFT: Bit[] = [
    { x: -0.045, y: 1.632, rz: -1.5, note: ['КТО СЪЕЛ\nМОЙ СЫРОК?!', 'scrap', 0.27, 0.165, 'Т. И.'], pin: 'mag_pin' },
    { x: -0.262, y: 1.7, rz: 3, k: 1.25, mag: 'mag_doll' },
    { x: 0.185, y: 1.69, rz: -5, page: 'anapa', k: 1.1 },
    { x: 0.262, y: 1.6, rz: 8, k: 1.15, mag: 'mag_fish' },
    { x: 0.165, y: 1.61, rz: 3, page: 'dacha', k: 1.1 },
    { x: -0.25, y: 1.485, rz: 2, note: ['Не я!\nАртур', 'sticky', 0.125, 0.115] },
    { x: -0.256, y: 1.365, rz: -3, note: ['И не я. Вкусный был?', 'sticky', 0.125, 0.12] },
    { x: -0.249, y: 1.24, rz: 2.5, note: ['Он был на подотчёте', 'sticky', 0.125, 0.12] },
    { x: -0.255, y: 1.115, rz: -2, note: ['Сырок — это выбор. М.', 'sticky', 0.125, 0.12] },
    { x: -0.27, y: 1.0, rz: -4, k: 1.25, mag: 'mag_cat' },
    { x: -0.27, y: 0.72, rz: 5, k: 1.2, mag: 'mag_lemon' },
  ],
  RIGHT: Bit[] = [
    { x: 0.045, y: 1.625, rz: 1, page: 'duty', k: 0.95, pin: 'mag_heart' },
    { x: 0.262, y: 1.72, rz: -4, k: 1.2, mag: 'mag_rooster' },
    { x: -0.225, y: 1.71, rz: 4, page: 'egypt', k: 1.05 },
    { x: -0.235, y: 1.605, rz: 0, k: 1.15, mag: 'mag_camel' },
    { x: 0.258, y: 1.625, rz: 3, page: 'altai', k: 0.95 },
    { x: 0.262, y: 1.52, rz: -8, k: 1.15, mag: 'mag_e' },
    { x: 0.28, y: 1.45, rz: 12, k: 1.15, mag: 'mag_d' },
    { x: 0.262, y: 1.38, rz: -5, k: 1.15, mag: 'mag_a' },
    { x: 0.272, y: 1.305, rz: 25, k: 1.15, mag: 'mag_sh' },
    { x: 0.262, y: 1.17, rz: -3, page: 'snapPicnic', pin: 'mag_pin' },
    { x: 0.268, y: 0.74, rz: -6, k: 1.15, mag: 'mag_ship' },
    { x: 0.262, y: 0.86, rz: 4, k: 1.2, mag: 'mag_palm' },
  ];
export function dressDoor(kit: Kit, id: FridgeId, door: THREE.Object3D | null) {
  const [fx, , fz] = FRIDGE[id],
    body = new THREE.Group(),
    ray = new THREE.Raycaster(),
    out = new THREE.Vector3(0, 0, -1),
    from = new THREE.Vector3();
  door?.updateWorldMatrix(true, true);
  const face = (x: number, y: number) => {
    ray.set(from.set(fx + x, y, fz + 1), out);
    const h = door ? ray.intersectObject(door, true)[0] : null;
    return h ? h.point.z : fz + 0.345;
  };
  const put = (o: THREE.Object3D, b: Bit, w: number, h: number, up: number) => {
    // касательная к выпуклой двери: по четырём точкам
    const l = face(b.x - w * 0.4, b.y),
      r = face(b.x + w * 0.4, b.y),
      t = face(b.x, b.y + h * 0.4),
      d = face(b.x, b.y - h * 0.4),
      c = face(b.x, b.y);
    o.position.set(fx + b.x, b.y, Math.max(c, (l + r) / 2, (t + d) / 2) + up);
    o.rotation.set(Math.atan2(d - t, h * 0.8), -Math.atan2(r - l, w * 0.8), ((b.rz ?? 0) * Math.PI) / 180, 'YXZ');
    body.add(o);
    return o;
  };
  const magnet = (name: string, b: Bit, k: number, up: number) => {
    const g = new THREE.Group(),
      m = kit.model(name, {}, g),
      box = new THREE.Box3().setFromObject(m);
    m.position.y = -(box.max.y + box.min.y) / 2;
    m.position.z = -box.min.z;
    g.scale.setScalar(k);
    put(g, b, 0.05, 0.05, up);
  };
  for (const b of id === 'left' ? LEFT : RIGHT) {
    const k = b.k ?? 1;
    if (b.mag) {
      magnet(b.mag, b, k, 0.0005);
      continue;
    }
    let w = 0,
      h = 0,
      o: THREE.Object3D;
    if (b.page) {
      w = PAGES[b.page].w * k;
      h = PAGES[b.page].h * k;
      const trip = PAGES[b.page].w <= 0.1 && !b.page.startsWith('snap');
      if (trip) {
        // магнит-картинка: пластинка с глянцем
        o = kit.box(w, h, 0.005, 0xf3f1ea, [0, 0, 0]);
        const pic = kit.pic(b.page, w, h, PAGES[b.page].draw, 0.8);
        pic.position.z = 0.0028;
        const g = new THREE.Group();
        g.add(o, pic);
        o = g;
      } else o = kit.page(b.page, k);
    } else {
      const [t, s, nw, nh, by] = b.note!;
      w = nw;
      h = nh;
      o = kit.note(t, s, { w, h, by });
    }
    put(o, b, w, h, 0.0055);
    if (b.pin) magnet(b.pin, { x: b.x, y: b.y + h / 2 - 0.006 }, 0.75, 0.007);
  }
  const f = fuse(body, 'fridgeNotes');
  kit.ctx.scene.updateWorldMatrix(true, false);
  if (door) door.attach(f);
  else kit.ctx.live.add(f);
  const to = f,
    T = (n: string, label: string, say: string | string[], x: number, y: number, w: number, h: number) => kit.tap(n, label, say, [w, h, 0.04], [fx + x, y, face(x, y) + 0.01], to);
  // касания живут в системе двери: координаты мировые, группа запомнила сдвиг
  if (id === 'left') {
    T('syrok', 'Записка о сырке', ['Сырок пропал в 11:40. Свидетелей нет, подозреваемых весь штат.', 'Почерк бухгалтерский, нажим прокурорский.'], -0.045, 1.632, 0.27, 0.165);
    T('thread', 'Переписка на стикерах', ['Обсуждение сырка: четыре стикера, ноль признаний. Как в любом рабочем чате, только клейкий.', '«Сырок — это выбор». Мира его не ела. Но говорит так, будто простила.'], -0.25, 1.3, 0.13, 0.5);
    T('anapa', 'Магнит «Анапа»', ['На обороте инвентарный номер чайника.', 'Дача, шесть соток. Единственный курорт, откуда возвращаются с кабачками.'], 0.175, 1.65, 0.13, 0.17);
    T('cat', 'Магнит-кот', 'Кот держит дверь закрытой. Не силой, взглядом.', -0.27, 1.0, 0.07, 0.07);
  } else {
    T('duty', 'График дежурств', ['Во вторник дежурит «на звонке». В пятницу дежурит «НЕТ».', 'По графику почти всё моет Костик. По кухне видно, что график ведёт тоже Костик.', 'В четверг дежурит Мира, Мира и Мира с восклицательным знаком.'], 0.045, 1.625, 0.28, 0.19);
    T('letters', 'Буквы-магниты', 'Из букв собрали «ЕДА» и лишнюю «Ш». Ш — значит шепчет: «закрой дверь».', 0.27, 1.41, 0.08, 0.28);
    T('camel', 'Магнит-верблюд', 'Верблюд может неделю не есть. Здесь ему есть чему поучиться у Костика.', -0.235, 1.605, 0.09, 0.07);
  }
}
