// Панели обеда: что можно сделать у каждой станции и с каждым предметом.
import { btn, el, nextBtn } from '../../ui/dom';
import type { PanelSpec } from '../../ui';
import type { Kit } from '../kit';
import { nameOf } from '../kit';
import type { Can, LunchAction, Situation, Thing } from '../schema';
import { blocker } from '../rules/stock';
import { thumb } from '../thumb';
import type { LunchFlow } from './flow';
import { isFree, verdict } from './guide';
export interface View {
  flow: LunchFlow;
  kit: Kit;
}
const TEMP = { cold: '', warm: 'тёплое', hot: 'горячее', boom: 'взорвалось' };
/** Строка-кнопка: дело, пояснение, цена. */
export function row(title: string, on: () => void, o: { sub?: string; tag?: string; warn?: boolean; off?: boolean } = {}) {
  const b = btn('', on, 'row');
  b.replaceChildren(el('b', '', title), o.tag ? el('em', o.warn ? 'warn' : '', o.tag) : '', o.sub ? el('small', '', o.sub) : '');
  b.disabled = !!o.off;
  return b;
}
const price = (c: Can) => (c.seen ? 'увидят' : c.cost ? `${c.cost} мин` : '');
function deed({ flow }: View, title: string, a: LunchAction, sub?: string, run?: () => void) {
  const c = flow.rules.can(a);
  return row(title, run ?? (() => void flow.act(a)), { sub: c.ok ? sub : c.why, tag: c.ok ? price(c) : '', warn: c.seen, off: !c.ok });
}
const back = ({ flow }: View, text = 'Вся кухня') => btn(text, () => flow.back(), 'ghost');
/** Кнопка к следующему шагу; там, где мы уже стоим, её нет. */
function lead({ flow }: View) {
  const t = flow.tip;
  return t.go === flow.station ? null : nextBtn(t.btn, () => void flow.goto(t.go));
}
/** Поднос: четыре ячейки и насколько это обед. */
function trayView({ flow, kit }: View, on: number | null = null) {
  const list = flow.tray(),
    d = flow.rules.dish(),
    cells = [0, 1, 2, 3].map(i => {
      const t = list[i];
      if (!t) return el('div', 'cell none', i === list.length ? '+' : '');
      const b = btn('', () => flow.pick(t.uid), `cell${t.uid === on ? ' on' : ''}${t.uid === flow.fresh ? ' new' : ''}`),
        o = flow.dishOf(t.uid),
        src = o && thumb(kit.ctx, o, t.uid);
      if (src) {
        const i = document.createElement('img');
        i.src = src;
        i.alt = '';
        b.append(i);
      }
      b.append(el('b', '', t.name));
      if (TEMP[t.temp]) b.append(el('em', '', TEMP[t.temp]));
      return b;
    }),
    bar = el('i', '');
  bar.style.transform = `scaleX(${d.food / 100})`;
  return [
    el('h3', '', list.length ? `Поднос: ${list.length} из 4` : 'Поднос пока пуст'),
    el('div', 'tray', ...cells),
    list.length ? el('div', 'fill', 'Сытость обеда', el('u', '', bar), `${d.food} из 100`) : null,
  ];
}
/** Сколько греть выбранное: три кнопки в ряд, чтобы на телефоне были видны все. */
function heatRow({ flow }: View, t: Thing) {
  const { tip } = flow,
    fish = t.tags.includes('fish'),
    all = ([1, 3, 6] as const).map((min, i) => {
      const b = btn(`${min} мин`, () => flow.heat(t.uid, min), 'time'),
        c = flow.rules.can({ a: 'heat', uid: t.uid, min });
      b.append(el('small', '', (fish ? ['запахнет', 'почует этаж', 'ой, эвакуация'] : ['тёплое', 'горячее', 'как повезёт'])[i]));
      b.disabled = !c.ok;
      if (min === 3 && tip.step === 'heat' && t.uid === tip.uid) b.dataset.next = '';
      return b;
    }),
    c = flow.rules.can({ a: 'heat', uid: t.uid, min: 1 });
  return [el('p', 'dim', c.ok ? `Греем: ${t.name.toLowerCase()}` : `${t.name}: ${c.why!.toLowerCase()}`), el('div', 'times', ...all)];
}
export function stationPanel(v: View) {
  const { flow, kit } = v,
    s = flow.rules.state,
    tip = flow.tip,
    tray = flow.tray(),
    n = tray.length,
    feed = flow.feed.block;
  const p: PanelSpec = { title: '', body: [], foot: [] };
  switch (flow.station) {
    case 'kitchen': {
      const here = s.here.length ? `Сейчас на кухне: ${s.here.map(h => nameOf(h.who)).join(', ')}.` : '';
      p.title = tip.title;
      p.body = [
        feed,
        flow.novice && !n ? el('p', '', 'Время идёт только от твоих действий, спешить некуда.') : null,
        tip.note ? el('p', '', tip.note) : null,
        ...trayView(v),
        here || s.noise > 0 ? el('p', 'dim', here + (s.noise > 0 ? ' Кофемашина ревёт, никто ничего не слышит.' : '')) : null,
        n ? deed(v, 'Подождать у окна', { a: 'wait' }, 'Время пройдёт, кто-нибудь зайдёт') : null,
      ];
      p.foot = [
        lead(v),
        !n ? btn(tip.go === 'fridgeL' ? 'Правый' : 'Левый', () => void flow.goto(tip.go === 'fridgeL' ? 'fridgeR' : 'fridgeL'), 'ghost') : tip.go === 'table' ? null : btn('К столу', () => void flow.goto('table'), 'ghost'),
      ];
      break;
    }
    case 'fridgeL':
    case 'fridgeR': {
      const other = flow.station === 'fridgeL' ? 'fridgeR' : 'fridgeL';
      p.kicker = flow.station === 'fridgeL' ? 'Левый холодильник, приличный' : 'Правый холодильник: чем глубже, тем древнее';
      p.title = flow.swapFor !== null ? 'С чем поменять этикетку?' : n >= 4 ? 'Поднос полон' : tip.note ? 'Больше ничьего нет' : tip.step !== 'take' ? 'Еды уже хватит на обед' : n ? 'Возьми ещё что-нибудь' : 'Коснись еды на полке';
      p.body = [
        feed,
        flow.swapFor !== null ? el('p', '', 'Выбери такую же ёмкость с другой этикеткой.') : null,
        flow.swapFor === null && tip.note ? el('p', '', tip.note) : null,
        ...(flow.swapFor === null ? trayView(v) : []),
        s.things.some(t => t.at === 'aside') ? deed(v, 'Вернуть всё на полки', { a: 'tidy' }) : null,
      ];
      p.foot = [lead(v), tip.go === other ? null : btn(other === 'fridgeL' ? 'Левый' : 'Правый', () => void flow.goto(other), 'ghost'), back(v)];
      break;
    }
    case 'micro': {
      const on = flow.tray().find(t => t.uid === (flow.heatUid ?? (tip.step === 'heat' ? tip.uid : undefined))) ?? tray.find(t => flow.rules.can({ a: 'heat', uid: t.uid, min: 1 }).ok) ?? tray[0];
      p.kicker = 'Микроволновка';
      p.title = !n ? 'Сначала положи еду на поднос' : tip.step === 'heat' ? 'Выбери, сколько греть' : tray.some(t => t.temp !== 'cold') ? 'Согреть что-нибудь ещё?' : 'Согреть что-нибудь?';
      p.body = [
        feed,
        trayView(v, on?.uid ?? null)[1],
        ...(on ? heatRow(v, on) : []),
      ];
      p.foot = [lead(v), back(v)];
      break;
    }
    case 'coffee':
      p.kicker = 'Кофемашина';
      p.title = s.noise > 0 ? 'Ревёт на весь этаж' : 'Кофе прикроет шумом';
      p.body = [
        feed,
        el('p', 'dim', 'Пока она мелет, на кухне никто ничего не слышит и не замечает.'),
        deed(v, 'Чёрный', { a: 'coffee', drink: 'black' }),
        deed(v, 'С молоком', { a: 'coffee', drink: 'latte' }),
        // заправка нужна, только когда чего-то не хватает
        ...(
          [
            ['Засыпать зёрна', 'beans'],
            ['Залить молоко', 'milk'],
            ['Поставить стаканчики', 'cups'],
            ['Вытряхнуть поддон', 'tray'],
          ] as const
        )
          .filter(([, what]) => flow.rules.can({ a: 'refill', what }).ok)
          .map(([t, what]) => deed(v, t, { a: 'refill', what }, 'Карма вырастет')),
      ];
      p.foot = [lead(v), back(v)];
      break;
    case 'sink':
      p.kicker = 'Раковина';
      p.title = s.sink.clog > 0.65 ? 'Вода стоит' : s.sink.clog > 0.3 ? 'Уходит неохотно' : 'Почти чисто';
      p.body = [
        feed,
        deed(v, 'Поработать вантузом', { a: 'plunge' }, 'Карма вырастет'),
        deed(v, 'Отмыть чайный стакан', { a: 'washmug' }, 'Налёт с годовыми кольцами'),
        ...tray.map(t => deed(v, `Вылить: ${t.name.toLowerCase()}`, { a: 'pour', uid: t.uid })),
      ];
      p.foot = [lead(v), back(v)];
      break;
    case 'board':
      p.kicker = 'Доска объявлений';
      p.title = 'Переписка коллектива';
      p.body = [feed, ...s.board.slice(-4).reverse().map(n => el('p', 'note ' + n.style, n.text + (n.by ? `\n${n.by}` : ''))), ...WRITE.map(([id, t, sub]) => deed(v, t, { a: 'write', id }, sub))];
      p.foot = [lead(v), back(v)];
      break;
    case 'table': {
      const d = flow.rules.dish(),
        eat = () => void flow.act({ a: 'eat' });
      p.kicker = 'Стол';
      p.title = n ? `Выходит «${d.name}»` : 'Есть пока нечего';
      p.body = [feed, n ? null : el('p', '', 'Сначала положи что-нибудь на поднос.'), ...trayView(v), d.danger && n ? el('p', '', d.danger + '.') : null, n ? el('p', 'dim', 'После еды обед закончится. Предмет с подноса можно понюхать: коснись его.') : null];
      p.foot = n ? [tip.go === 'table' ? nextBtn('Съесть обед', eat) : btn('Съесть обед', eat), tip.go === 'table' ? null : lead(v), back(v)] : [lead(v), btn('Остаться без обеда', eat, 'ghost')];
      // красная кнопка одна: здесь это «съесть»
      if (n && tip.go !== 'table' && p.foot[1]) p.foot[1].className = 'ghost';
    }
  }
  kit.ui.panel(p);
}
/** Что можно написать на доске; тексты дополняют правила. */
export const WRITE: [string, string, string][] = [
  ['polite', 'Написать вежливую записку', 'Карма вырастет'],
  ['blame', 'Свалить на другого', 'Меньше подозрений, хуже карма'],
  ['confess', 'Во всём признаться', 'Подозрения заметно спадут'],
];
export function thingPanel(v: View, t: Thing) {
  const { flow, kit } = v,
    { rules } = flow,
    onTray = t.at === 'tray',
    others = t.swappable && !onTray ? rules.state.things.filter(q => q.uid !== t.uid && q.swappable && q.look === t.look && typeof q.at === 'object') : [],
    front = blocker(rules.state.things, t),
    take = rules.can({ a: 'take', uid: t.uid }),
    nose = verdict(t),
    mark = el('b', '', nose.text);
  mark.style.setProperty('--tone', nose.tone);
  const get = nextBtn(take.seen ? 'Взять, хоть и увидят' : 'Взять на поднос', () => void flow.act({ a: 'take', uid: t.uid }), take.ok ? '1 мин' : take.why);
  get.disabled = !take.ok;
  kit.ui.panel({
    kicker: t.label ? `Наклейка: «${t.label}»` : 'Без подписи',
    title: t.name,
    body: [
      flow.feed.block,
      t.note ? el('p', 'note', t.note) : null,
      onTray || isFree(t) ? null : el('p', '', t.owner === 'serega' ? 'Хозяин здесь давно не работает.' : `Чужое. Хозяин: ${nameOf(t.owner)}. Пропажу заметят.`),
      t.sniffed ? el('p', 'delta', mark, flow.feed.block ? '' : ' ' + t.nose) : null,
      front ? deed(v, `Отставить «${front.name}»`, { a: 'aside', uid: front.uid }, 'Стоит спереди и мешает') : null,
      t.sniffed || front ? null : deed(v, 'Понюхать', { a: 'sniff', uid: t.uid }, 'Узнать, съедобно ли'),
      onTray ? deed(v, 'Убрать с подноса', { a: 'put', uid: t.uid }) : null,
      typeof t.at === 'object' && !front ? deed(v, 'Отставить в сторону', { a: 'aside', uid: t.uid }, 'Посмотреть, что за ним') : null,
      others.length
        ? row(
            'Поменять этикетку',
            () => {
              if (others.length === 1) return void flow.act({ a: 'swap', uid: t.uid, with: others[0].uid });
              flow.swapFor = t.uid;
              flow.sel = null;
              flow.render();
            },
            { sub: 'Есть ' + others.map(o => `«${o.label ?? 'без подписи'}»`).join(', '), ...((c: Can) => ({ tag: price(c), warn: c.seen, off: !c.ok }))(rules.can({ a: 'swap', uid: t.uid, with: others[0].uid })) },
          )
        : null,
      onTray ? row('Согреть', () => flow.warm(t.uid)) : null,
    ],
    foot: [onTray ? null : get, btn('Назад', () => flow.back(), 'ghost')],
  });
}
export function askPanel({ flow, kit }: View, s: Situation) {
  kit.ctx.audio.play('paper');
  kit.ui.panel({
    ask: true,
    kicker: s.who ? `${nameOf(s.who)} ждёт ответа` : 'Надо решать',
    title: s.title,
    body: [flow.feed.block, el('p', '', s.text), ...s.choices.map(c => row(c.text, () => void flow.act({ a: 'choose', id: c.id }), { sub: c.hint, off: c.off }))],
  });
}
