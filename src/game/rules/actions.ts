// Действия игрока: можно ли, сколько стоит и что выходит.
import type { Can, LunchAction, PersonId, Tag, Thing } from '../schema';
import { CAUGHT, CAUGHT_SWAP, COFFEE_LINE, OWNER_LOOKS, SWAP, SWAP_DONE, SWAP_OTHER, WAITING, WRITE, WRITE_REPLY, type SwapScene } from '../content/lines';
import { blocker } from './stock';
import { STAFF, type World } from './world';

const PORTION = 1 / 6,
  MAX_ASIDE = 6;
export type Staff = keyof typeof CAUGHT;
const no = (why: string): Can => ({ ok: false, why });
const yes = (cost: number, seen?: boolean): Can => ({ ok: true, cost, ...(seen ? { seen } : {}) });
const isStaff = (p: Thing['owner']): p is Staff => STAFF.includes(p as PersonId);
/** Чужое и без разрешения. «Можно» на еде Костика — разрешение. */
export const stolen = (w: World, t: Thing) => isStaff(t.owner) && !w.allowed.has(t.uid) && !['internRice', 'sandwich'].includes(w.id(t));
const get = (w: World, uid: number) => w.s.things.find(t => t.uid === uid);

function reach(w: World, t: Thing | undefined): Can | null {
  if (!t || t.at === 'gone') return no('Этого уже нет');
  const b = blocker(w.s.things, t);
  return b ? no(`Мешает «${b.name}»`) : null;
}

export function can(w: World, a: LunchAction): Can {
  const s = w.s;
  if (s.over) return no('Обед закончился');
  if (a.a === 'choose') {
    const c = s.asking?.choices.find(x => x.id === a.id);
    return !s.asking ? no('Никто ни о чём не спрашивает') : !c || c.off ? no('Так не выйдет') : yes(0);
  }
  if (s.asking) return no('Сначала ответь');
  if (w.has('eating')) return no('Ты уже за столом');
  const c = cost(w, a);
  if (c.ok && a.a !== 'eat' && a.a !== 'wait' && s.time + (c.cost ?? 0) > 60) return no('До 14:00 не успеть');
  return c;
}

function cost(w: World, a: LunchAction): Can {
  const s = w.s,
    seen = w.witness() !== null;
  switch (a.a) {
    case 'sniff': {
      const t = get(w, a.uid);
      return reach(w, t) ?? (t!.sniffed ? no('Нос уже всё сказал') : yes(1));
    }
    case 'aside': {
      const t = get(w, a.uid);
      if (t && typeof t.at !== 'object') return no('Уже не в холодильнике');
      return reach(w, t) ?? (s.things.filter(x => x.at === 'aside').length >= MAX_ASIDE ? no('Столешница занята. Верни вещи') : yes(1));
    }
    case 'tidy':
      return s.things.some(t => t.at === 'aside') ? yes(1) : no('Всё и так на местах');
    case 'take': {
      const t = get(w, a.uid);
      if (t?.at === 'tray') return no('Уже на подносе');
      const r = reach(w, t);
      if (r) return r;
      if (w.tray.length >= 4) return no('На подносе четыре, больше не влезет');
      const theft = stolen(w, t!);
      if (theft && s.noise <= 0 && w.isHere(t!.owner as PersonId)) return no(OWNER_LOOKS[t!.owner as Staff]);
      return yes(1, theft && seen);
    }
    case 'put': {
      const t = get(w, a.uid);
      if (t?.at !== 'tray') return no('Этого нет на подносе');
      return w.home.has(a.uid) ? yes(0) : no('Подарки назад не ставят');
    }
    case 'heat': {
      const t = get(w, a.uid);
      if (t?.at !== 'tray') return no('Сначала поставь на поднос');
      if (w.microBusy > s.time) return no(`Занято ещё ${w.microBusy - s.time} мин`);
      if (t.temp === 'boom') return no('Оно уже всё сказало');
      if (t.temp === 'hot') return no('Горячее некуда');
      if (t.tags.includes('fish') && w.has('fishLock')) return no('Режим «рыба»: не включается');
      if (t.look === 'champagne') return no('Бутылку туда нельзя. Даже сегодня');
      if (t.look === 'medicine') return no('Лекарство не греют');
      return yes(a.min);
    }
    case 'swap': {
      const x = get(w, a.uid),
        y = get(w, a.with);
      const r = reach(w, x) ?? reach(w, y);
      if (r) return r;
      if (x === y) return no('Нужен второй контейнер');
      if (!x!.swappable || !y!.swappable) return no('Этикетка не снимается');
      if (x!.look !== y!.look) return no('Контейнеры разные, заметят');
      return yes(2, seen);
    }
    case 'coffee': {
      const c = s.coffee;
      if (s.noise > 0 && Number(w.flags.get('coffees') ?? 0) > 0) return no('Ещё ревёт прошлый кофе');
      if (Number(w.flags.get('coffees') ?? 0) >= 4) return no('Пятый не дадут, руки дрожат');
      if (c.tray >= 0.99) return no('Поддон полон гущи');
      if (c.beans < PORTION - 0.01) return no('Зёрна кончились');
      if (a.drink === 'latte' && c.milk < 0.24) return no('Молоко кончилось');
      if (c.cups < PORTION - 0.01 && !w.has('mug')) return no('Нет стаканчиков. Помой стакан');
      return yes(1);
    }
    case 'refill': {
      const v = s.coffee[a.what];
      if (a.what === 'tray') return v < 0.4 ? no('Поддон почти пустой') : yes(2);
      return v > 0.7 ? no('Пока хватает') : yes(2);
    }
    case 'plunge':
      return s.sink.clog < 0.2 ? no('Вода уходит сама') : yes(3);
    case 'pour': {
      const t = get(w, a.uid);
      if (t?.at !== 'tray') return no('Сначала поставь на поднос');
      if (s.sink.clog >= 0.95) return no('Раковина полна');
      return yes(1, seen);
    }
    case 'washmug':
      if (s.sink.clog >= 0.85) return no('В раковине стоит вода');
      return Number(w.flags.get('washed') ?? 0) >= 4 ? no('Все чистые. Сами не верят') : yes(2);
    case 'write':
      if (!(a.id in WRITE)) return no('Такой записки нет');
      return w.has('wrote:' + a.id) ? no('Такая уже висит') : yes(2);
    case 'wait':
      return yes(Math.min(5, 60 - s.time));
    case 'eat':
      return yes(5);
    default:
      return no('Так не выйдет');
  }
}

const bump = (w: World, id: string, d = 1) => w.flag(id, Number(w.flags.get(id) ?? 0) + d);

/** Выполнить; проверка can уже сделана. minutes — цена. */
export function act(w: World, a: LunchAction, minutes: number) {
  const s = w.s;
  switch (a.a) {
    case 'sniff': {
      const t = get(w, a.uid)!;
      t.sniffed = true;
      bump(w, 'sniffs');
      if (t.tags.includes('alive')) w.cue('heartbeat');
      w.narr(t.nose);
      if (w.id(t) === 'serega') found(w);
      break;
    }
    case 'aside': {
      const t = get(w, a.uid)!;
      t.at = 'aside';
      bump(w, 'asides');
      w.move(t);
      const deep = s.things.find(x => w.id(x) === 'serega');
      if (deep && !w.has('sawSerega') && !blocker(s.things, deep)) {
        w.flag('sawSerega');
        w.narr('У задней стенки стоит контейнер. Записка пожелтела: «Серёга. 14.03.2011».');
      }
      break;
    }
    case 'tidy':
      for (const t of s.things) if (t.at === 'aside') home(w, t);
      w.stat('karma', 1);
      break;
    case 'take': {
      const t = get(w, a.uid)!,
        theft = stolen(w, t),
        eye = w.witness();
      t.at = 'tray';
      w.move(t);
      if (w.id(t) === 'serega') found(w);
      if (theft && eye) {
        w.say(eye, w.rnd.pick(CAUGHT[eye as Staff]), eye === 'intern' ? 'shock' : 'ok');
        w.stat('sus', 8, 'видели');
      }
      break;
    }
    case 'put':
      home(w, get(w, a.uid)!);
      break;
    case 'heat':
      heat(w, get(w, a.uid)!, a.min);
      break;
    case 'swap':
      swap(w, get(w, a.uid)!, get(w, a.with)!);
      break;
    case 'coffee': {
      const mug = s.coffee.cups < PORTION - 0.01;
      if (mug) w.flags.delete('mug');
      w.coffee({ beans: -PORTION, tray: PORTION, ...(mug ? {} : { cups: -PORTION }), ...(a.drink === 'latte' ? { milk: -0.25 } : {}) });
      s.noise = minutes + 4;
      bump(w, 'coffees');
      w.narr(w.rnd.pick(COFFEE_LINE));
      w.stat('food', a.drink === 'latte' ? 5 : 2, a.drink === 'latte' ? 'латте' : 'кофе');
      const last = s.coffee.cups < 0.05 ? 'cups' : s.coffee.beans < 0.05 ? 'beans' : null;
      if (last && !w.has('last:' + last)) {
        w.flag('last:' + last);
        w.later(7, x => {
          if (x.s.coffee[last] > 0.1) return;
          const p = x.someone();
          x.come(p, 'coffee', 'shrug');
          x.say(p, last === 'cups' ? 'Стаканчиков нет. Кто взял последний? Вопрос не риторический.' : 'Зёрен нет. Бункер вылизан. Кто здесь был?', 'angry');
          x.stat('sus', 7, 'взял последний — не заправил');
        });
      }
      break;
    }
    case 'refill':
      w.coffee(a.what === 'tray' ? { tray: -1 } : { [a.what]: 1 });
      w.cue('good');
      bump(w, 'refills');
      w.narr({ beans: 'Зёрна сыплются. Кофемашина притихла и, кажется, растрогана.', milk: 'Молоко на месте. Кто-то за стеной сказал «спасибо», но не признается.', cups: 'Стаканчики встали стопкой. Их хватит до обеда, то есть уже нет.', tray: 'Гуща выброшена. Под ней поддон. Оказывается, серый.' }[a.what]);
      w.stat('karma', 6, 'заправлено');
      break;
    case 'plunge':
      w.cue('splash');
      w.sink(-0.7);
      w.flag('plunged');
      w.narr('Чмок. Ещё чмок. Раковина вспомнила, куда девать воду.');
      w.stat('karma', 9, 'вантуз');
      break;
    case 'pour': {
      const t = get(w, a.uid)!,
        eye = w.witness(),
        wet = t.tags.some(x => x === 'drink' || x === 'soup' || x === 'dairy');
      w.gone(t);
      w.cue('splash');
      w.sink(wet ? 0.2 : 0.45);
      w.narr(wet ? 'Ушло почти всё. Почти всплыло обратно.' : `«${t.name}» в слив не прошло. Слив обиделся.`);
      w.stat('sus', eye ? 8 : 2, eye ? 'видели' : 'следы в раковине');
      if (eye) w.say(eye, 'Это раковина. Ведро — такое же, но ниже.', 'shock');
      break;
    }
    case 'washmug':
      bump(w, 'washed');
      w.flag('mug');
      w.cue('splash');
      w.sink(0.06);
      w.narr(['Под коричневым оказалось стекло. Музей закрывается.', 'Второй стакан сопротивлялся. На дне нашлась ложка сахара.', 'Третий. Кто-то заглянул, решил, что проверка, и ушёл.', 'Последний. Поднос сияет, и всем немного неловко.'][Number(w.flags.get('washed')) - 1]);
      w.stat('karma', 6, 'стакан');
      break;
    case 'write':
      write(w, a.id as keyof typeof WRITE);
      break;
    case 'wait':
      bump(w, 'waits');
      w.narr(WAITING[(Number(w.flags.get('waits')) + s.seed) % WAITING.length]);
      break;
  }
}

function home(w: World, t: Thing) {
  t.at = { ...w.home.get(t.uid)! };
  w.move(t);
}

function found(w: World) {
  if (w.has('foundSerega')) return;
  w.flag('foundSerega');
  w.trace('serega');
  w.cue('tada');
  w.stat('karma', 5, 'нашли Серёгу');
  w.tell('Найден контейнер Серёги. Он ждал пять лет и девять месяцев');
  if (w.asked + w.booked < 5) w.laterAsk(6, 'seregaCall');
}

function write(w: World, id: keyof typeof WRITE) {
  w.flag('wrote:' + id);
  bump(w, 'notes');
  w.note(id === 'confess' ? 'Новенький' : 'Кухня', w.rnd.pick(WRITE[id]));
  if (id === 'polite') w.stat('karma', 5, 'вежливо');
  if (id === 'blame') {
    w.stat('sus', -7, 'смотрят не на тебя');
    w.stat('karma', -7, 'наговор');
  }
  if (id === 'confess') {
    w.stat('sus', -14, 'признание');
    w.stat('karma', 5, 'смелость');
  }
  const r = w.rnd.pick<{ who: PersonId; say: string; mood: 'love' | 'ok' | 'happy' | 'angry' | 'shock' }>(WRITE_REPLY[id]);
  w.later(8, x => {
    x.come(r.who, 'board', 'sniff');
    x.say(r.who, r.say, r.mood);
    if (id === 'blame') x.stat('sus', 5, 'почерк');
  });
}

function swap(w: World, x: Thing, y: Thing) {
  [x.label, y.label] = [y.label, x.label];
  const lx = w.labelOwner.get(x.uid)!,
    ly = w.labelOwner.get(y.uid)!;
  w.labelOwner.set(x.uid, ly);
  w.labelOwner.set(y.uid, lx);
  bump(w, 'swaps');
  w.trace('swap');
  w.cue('paper');
  w.narr(w.rnd.pick(SWAP_DONE));
  const eye = w.witness();
  if (eye) {
    w.say(eye, CAUGHT_SWAP[eye as Staff][w.has('eyed:' + eye) ? 1 : 0], 'shock');
    w.flag('eyed:' + eye);
    w.stat('sus', 14, 'видели с этикеткой');
  }
  [x, y].forEach((t, i) => w.later(w.rnd.int(6, 9) + i * 5, q => openSwapped(q, t)));
}

/** Человек открывает контейнер со своей этикеткой. */
function openSwapped(w: World, t: Thing) {
  const who = w.labelOwner.get(t.uid)!;
  if (!isStaff(who) || who === t.owner || w.has(`swap:${t.uid}`)) return;
  if (t.at === 'tray' || t.at === 'gone') return;
  w.flag(`swap:${t.uid}`);
  const book = SWAP[who]!,
    tag = (['ancient', 'alive', 'meat', 'vegan'] as Tag[]).find(k => t.tags.includes(k) && book[k === 'alive' ? 'ancient' : k]);
  const s: SwapScene = t.look !== 'boxBlue' && t.look !== 'boxGreen' ? SWAP_OTHER[who] : book[w.id(t)] ?? (tag && book[tag === 'alive' ? 'ancient' : tag]) ?? book.any;
  w.come(who, 'seat2');
  w.act(who, s.act, s.mood);
  w.say(who, s.say, s.mood);
  w.stat('karma', s.karma);
  w.stat('sus', s.sus, 'кто менял этикетки?');
  w.tell(s.tell);
  w.face(who, s.mood, s.face, s.look, 5);
  w.gone(t);
}

function heat(w: World, t: Thing, min: 1 | 3 | 6) {
  const has = (x: Tag) => t.tags.includes(x),
    id = w.id(t);
  let boom = false,
    line = '',
    after = () => {};
  const smell = (kind: 'fish' | 'burnt' | 'popcorn' | 'rot', d: number, why: string) => (after = () => w.smell(kind, d, why));
  if (has('metal')) {
    boom = true;
    line = 'Молния в коробке. Фольга и микроволновка поздоровались по-своему.';
    smell('burnt', 12, 'гроза');
    w.trace('foil');
  } else if (has('egg') && min >= 3) {
    boom = true;
    line = 'Сырое оказалось то самое. Теперь оно везде и варёное.';
    smell('burnt', 10, 'яйцо');
    w.trace('egg');
  } else if ((has('soup') || has('sauce') || has('spicy')) && min === 6) {
    boom = true;
    line = 'Крышку сорвало на четвёртой минуте. Суп посмотрел потолок микроволновки.';
    smell('burnt', 8, 'выкипело');
    w.trace('splash');
  } else if (id === 'popcorn') {
    line = min === 1 ? 'Одно зерно хлопнуло. Остальные совещаются.' : min === 3 ? 'Идеально. На запах уже кто-то идёт, и не один.' : 'Пакет чёрный. Артур был прав: надо было записать.';
    if (min === 3) smell('popcorn', 9, 'кинотеатр');
    if (min === 6) {
      smell('burnt', 34, 'попкорн, шестая минута');
      w.trace('burnt');
      w.tell('Попкорн сгорел. Пахнет до сих пор');
    }
  } else if (has('fish')) {
    line = { 1: 'Рыба потеплела. Запах вышел в коридор и огляделся.', 3: 'Корочка хрустит. В бухгалтерии встали.', 6: 'Хек победил. Переговорная сдалась первой, за ней лифт.' }[min];
    smell('fish', { 1: 17, 3: 36, 6: 54 }[min], `рыба, ${min} мин`);
    fish(w);
  } else if (has('alive')) line = min === 1 ? 'Ему понравилось. Просит ещё минуту. Не словами.' : 'Он вышел загорелый и заметно подрос.';
  else if (has('ancient')) {
    line = 'Старый запах согрелся и вспомнил молодость.';
    smell('rot', min === 1 ? 9 : min === 3 ? 18 : 28, 'археология');
  } else if (t.look === 'syrok' || t.look === 'yogurt' || t.look === 'cake' || t.look === 'cakeSlice') line = 'Это было твёрдым. Теперь это соус.';
  else if (has('vegan') && has('salad')) line = 'Салат горячий. Никто его об этом не просил.';
  else if (has('drink')) line = min === 1 ? 'Тёплое. Как в детстве, когда болит горло.' : 'Кипит. Стаканчик держится на честном слове.';
  else if (has('bread') && min === 6) line = 'Хлеб стал кирпичом. Из таких можно построить обед.';
  else line = { 1: 'Снаружи тёплое, внутри декабрь.', 3: 'Горячее. По-настоящему. Редкий случай для этой кухни.', 6: 'Края кипят, середина холодная. Классическая школа.' }[min];
  t.temp = boom ? 'boom' : min === 1 ? 'warm' : 'hot';
  w.beats.push({ k: 'micro', min, ...(boom ? { boom } : {}) });
  if (boom) {
    w.cue('boom');
    w.trace('microBoom');
    w.tell(`${t.name}: взрыв в микроволновке`);
  }
  w.narr(line);
  after();
  if (boom) w.stat('sus', 10, 'грохот');
}

function fish(w: World) {
  w.flag('fishMe');
  w.trace('fish');
  if (w.has('fish')) return;
  w.flag('fish');
  w.tell('Рыба согрета. Девять кабинетов в курсе');
  if (w.asked + w.booked < 5) w.laterAsk(1, 'reply');
  else w.later(1, x => (x.cue('phone'), x.note('Алёна', 'Всем: просим НЕ греть рыбу. Без имён. Но мы все посмотрели на одного.', 'sheet')));
}
