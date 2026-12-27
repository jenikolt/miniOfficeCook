// Офис: столы по характерам хозяев, стены, шкафы, верх принтера не занят.
import * as THREE from 'three';
import { DESKS, OFFICE, OFFICE_WINDOW } from '../core/layout';
import { tinsel, type Lights } from './garland';
import type { Kit } from './kit';
import { PAGES } from './pages';
import type { Style } from './paper';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
  Y = 0.74;
export function buildOffice(kit: Kit, lights: Lights) {
  const glow = new THREE.MeshBasicMaterial({ name: 'decorScreen', map: kit.sheet.tex });
  // ── столы: система как у архитектора, +Z — к сидящему ──
  const desk = (i: number) => {
    const d = DESKS[i],
      g = new THREE.Group();
    g.position.set(...(d.at as [number, number, number]));
    g.rotation.y = ((d.ry + 180) * Math.PI) / 180;
    kit.office.add(g);
    g.updateWorldMatrix(true, false);
    const put = (n: string, x: number, z: number, ry = 0, k = 1, y = Y) => kit.model(n, { at: [x, y, z], ry, k }, g);
    /** Стикер на спинке монитора: видно из прохода. */
    const stick = (text: string, x: number, y: number, rz: number, w = 0.12, h = 0.12, style: Style = 'sticky') => {
      const from = g.localToWorld(V(x, y, -0.6)),
        dir = V(0, 0, 1).transformDirection(g.matrixWorld),
        q = kit.hit([from.x, from.y, from.z], [dir.x, dir.y, dir.z]),
        m = kit.note(text, style, { w, h });
      if (!q) return;
      const p = g.worldToLocal(q.p.clone());
      m.position.set(p.x, p.y, p.z - 0.008);
      m.rotation.set(0, Math.PI, (rz * Math.PI) / 180, 'YXZ');
      g.add(m);
    };
    /** Мишура по верху монитора. */
    const top = (color: number) => {
      const m = i % 2 ? 1 : -1,
        P = [-0.27, -0.24, -0.1, 0.06, 0.2, 0.26, 0.29].map((x, j) => V(x + 0.02 * m, Y + [0.3, 0.41, 0.425, 0.415, 0.425, 0.41, 0.33][j], 0.02));
      g.add(tinsel(kit, P, color, 0.024, i + 5));
    };
    /** Картинка на экране: светится сама. */
    const screen = (id: string) => {
      const m = i % 2 ? 1 : -1,
        f = new THREE.Group(),
        q = kit.pic(id, 0.452, 0.262, PAGES[id].draw);
      f.position.set(0.02 * m, Y, 0.02);
      f.rotation.y = 0.12 * m;
      q.position.set(0, 0.262, 0.0135);
      (q as THREE.Mesh).material = glow;
      f.add(q);
      g.add(f);
    };
    const tap = (id: string, label: string, say: string | string[], size: [number, number, number], x: number, y: number, z: number) => {
      const p = g.localToWorld(V(x, y, z));
      kit.tap(id, label, say, size, [p.x, p.y, p.z]);
    };
    return { g, put, stick, top, tap, screen };
  };
  // Тамара Ильинична: счёты, папки, конфеты, котёнок
  let D = desk(0);
  D.put('abacus', -0.42, 0.18, 12);
  D.put('candy_dish', -0.5, -0.02, 0, 0.95);
  D.put('papers', 0.46, -0.14, 6, 0.85);
  D.put('photo_frame', -0.33, -0.05, 150);
  const cat = kit.pic('kitten', 0.11, 0.14, PAGES.kitten.draw);
  const frame = D.g.children[D.g.children.length - 1],
    tilt = new THREE.Group();
  tilt.position.set(0, 0.005, 0);
  tilt.rotation.x = -0.21;
  tilt.add(cat);
  cat.position.set(0, 0.08, 0.0085);
  frame.add(tilt);
  D.stick('Кофе не ставить. Отчёт!', -0.16, 1.02, 4);
  D.stick('300,00 — это не 299', 0.13, 1.0, -5);
  D.top(0xf0c040);
  D.tap('abacus', 'Счёты', ['Счёты. Калькулятору она верит, но перепроверяет.', 'Дебет с кредитом сошёлся. Сырок — нет.'], [0.2, 0.08, 0.24], -0.42, Y + 0.03, 0.18);
  D.tap('candy', 'Конфеты Тамары Ильиничны', 'Конфеты посчитаны. Вслух. При вас.', [0.17, 0.1, 0.17], -0.5, Y + 0.05, -0.02);
  D.tap('papers', 'Стопка отчётов', 'Годовой отчёт. Мятный шарик сверху, чтобы не улетел в новый год без подписи.', [0.24, 0.14, 0.28], 0.46, Y + 0.07, -0.14);
  // Гена: пингвин, кактус, банки, провода, уточка
  D = desk(1);
  D.put('penguin', 0.52, -0.12, 195, 1.15);
  D.put('energy_can', 0.36, 0.24, 20);
  D.put('energy_can', 0.44, 0.27, 80);
  D.put('energy_can', 0.41, 0.19, 140);
  D.put('cables', 0.38, -0.06, 15, 0.8);
  D.put('plant_cactus', -0.52, -0.12, 60, 0.95);
  D.put('duck', 0.02, 0.02, 165, 0.8, Y + 0.415);
  D.stick('Ты перезагружал?', -0.13, 1.0, -4);
  D.stick('Не трогай, работает', 0.16, 1.02, 5);
  D.stick('пароль: у Серёги', 0.02, 0.9, 2, 0.13, 0.085, 'scrap');
  D.tap('penguin', 'Вязаный пингвин', 'Вязаный пингвин охраняет серверную. Пока справляется лучше антивируса.', [0.14, 0.22, 0.14], 0.52, Y + 0.1, -0.12);
  D.tap('cactus', 'Кактус в колпаке', ['Кактус Гены. Единственный, кто слушает про бэкапы до конца.', 'Колпак связан ему лично. Гене — нет.'], [0.15, 0.32, 0.15], -0.52, Y + 0.15, -0.12);
  D.tap('duck', 'Уточка', 'Уточка для отладки. Знает все пароли, но крякает только по делу.', [0.1, 0.1, 0.1], 0.02, Y + 0.45, 0.02);
  D.tap('cables', 'Клубок проводов', 'Один из них точно нужен. Какой, выяснится, когда выбросишь.', [0.26, 0.09, 0.18], 0.38, Y + 0.04, -0.06);
  // Мира: планшет, веер, кошачьи наушники, смузи
  D = desk(2);
  D.put('tablet_pen', -0.41, 0.2, 8, 0.85);
  D.put('color_fan', -0.42, -0.08, 160);
  D.put('headphones', 0.5, -0.12, 170);
  D.put('smoothie', 0.36, 0.26, 0, 0.95).traverse(o => {
    if (((o as THREE.Mesh).material as THREE.Material | undefined)?.name === 'glass') o.visible = false;
  });
  D.put('plant_succulent', -0.54, -0.2, 0, 1);
  D.put('plant_succulent', 0.36, -0.2, 50, 0.8);
  D.top(0x4a8ee0);
  D.screen('scrLogo');
  D.tap('fan', 'Веер цветов', ['Мира различает 48 оттенков белого. Стена на кухне — ни один из них.', '«Поиграйте шрифтами», сказали ей в понедельник. Она выиграла.'], [0.2, 0.06, 0.2], -0.42, Y + 0.03, -0.08);
  D.tap('smoothie', 'Зелёный смузи', 'Сельдерей, шпинат, семена чиа. Семена осели. Настроение тоже.', [0.09, 0.2, 0.09], 0.36, Y + 0.09, 0.26);
  D.tap('ears', 'Наушники с ушками', 'Если ушки надеты, Мира вас не слышит. Если сняты — тоже, но уже осознанно.', [0.2, 0.22, 0.08], 0.5, Y + 0.1, -0.12);
  // Артур: кубок, визитки, гантель, гироскутер
  D = desk(3);
  D.put('trophy', 0.52, -0.14, 190);
  D.put('biz_cards', 0.38, 0.2, 10, 0.9);
  D.put('dumbbell', -0.5, -0.16, 25);
  D.put('energy_can', 0.52, 0.1, 40, 0.95);
  D.top(0xe0362f);
  D.screen('scrSales');
  D.tap('trophy', 'Кубок', 'Кубок «За участие в планёрке». Второе место занял кулер.', [0.18, 0.26, 0.12], 0.52, Y + 0.12, -0.14);
  D.tap('dumbbell', 'Гантель', 'Артур поднимает продажи. Гантель — после праздников.', [0.24, 0.12, 0.16], -0.5, Y + 0.05, -0.16);
  kit.model('gyroboard', { at: [-7.32, 0, 0.62], ry: 64 });
  kit.tap('gyro', 'Гироскутер', ['Гироскутер, хит 2016 года. Ездил два дня. Потом ездили на рентген.', 'Артур говорит: «инвестиция в мобильность». Бухгалтерия говорит: «нет».'], [0.4, 0.2, 0.55], [-7.32, 0.1, 0.62]);
  // ── шкафы: верх 1.2 ──
  const cx = OFFICE.x0 + 0.225,
    S = (n: string, z: number, x = 0, ry = 90, k = 1) => kit.model(n, { at: [cx + x, 1.2, z], ry, k });
  S('folders', -2.02);
  S('router', -1.66, 0.03, 80);
  S('plant_spider', 1.62, 0.02, 0, 0.85);
  S('folders', 1.27, 0, 96, 0.92);
  kit.tap('router', 'Вайфай', 'Одна лампочка красная с 2011 года. Гена говорит, это она так радуется.', [0.24, 0.2, 0.26], [cx, 1.28, -1.66]);
  // ── стены ──
  const wall = (id: string, z: number, y: number, rz = 0, k = 1) => kit.hang(kit.page(id, k), [PAGES[id].w * k, PAGES[id].h * k], [OFFICE.x0, y, z], { ry: 90, rz });
  const wt = (n: string, label: string, say: string | string[], id: string, z: number, y: number) => kit.tap(n, label, say, [0.05, PAGES[id].h, PAGES[id].w], [OFFICE.x0 + 0.03, y, z]);
  wall('motiv', 0.62, 1.72);
  wt('motiv', 'Плакат «Команда»', 'Четверо несут один стул. Пятый сделал из этого плакат.', 'motiv', 0.62, 1.72);
  wall('printer', -0.32, 1.42, -2);
  wt('printer', 'Памятка о принтере', ['Он чувствует страх, дедлайн и бумагу дешевле 80 граммов.', 'Замятие в лотке 2. Лотка 2 нет.'], 'printer', -0.32, 1.42);
  wall('best', -1.02, 1.72, 0);
  wt('best', 'Лучший сотрудник месяца', ['Серёга, март 2011. В том же месяце уволился. Новых претендентов нет: планка высокая.', 'Портрет не снимают. Говорят, без него падает вайфай.'], 'best', -1.02, 1.72);
  wall('evac', -1.85, 1.82, 1);
  wt('evac', 'План эвакуации', 'Маршрут пролегает через кухню. Случайность? Нет. Торт.', 'evac', -1.85, 1.82);
  wall('tasks', 1.42, 1.78);
  wt('tasks', 'Доска задач', ['Колонка «Готово»: ёлка. Год прожит не зря.', '«Лого v47» в работе, «лого v48» уже ждёт. Мира в курсе. Мира дышит.'], 'tasks', 1.42, 1.78);
  kit.hang(kit.page('water'), [0.22, 0.17], [-3.94, 1.58, OFFICE.z0], { rz: 1.5 });
  kit.tap('water', 'Записка над кулером', 'В бутыли остался ровно один глоток. Его берегут, чтобы не менять бутыль.', [0.22, 0.17, 0.05], [-3.94, 1.58, OFFICE.z0 + 0.03]);
  // ── гирлянда вокруг окна офиса, мишура на перегородке ──
  const a = OFFICE_WINDOW.x - OFFICE_WINDOW.w / 2 - 0.05,
    b = OFFICE_WINDOW.x + OFFICE_WINDOW.w / 2 + 0.05,
    y1 = OFFICE_WINDOW.y1 + 0.08,
    z = OFFICE_WINDOW.z + 0.035;
  lights.string([V(a, 1.3, z), V(a, y1, z), V((a + b) / 2, y1 + 0.02, z), V(b, y1, z), V(b, 1.3, z)], 0.13, kit.office, { sag: 0.05 });
  /** Утром экраны притушены: спящий режим. */
  return (mood: number) => void glow.color.setScalar(1 - mood * 0.62);
}
