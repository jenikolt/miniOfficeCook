// Панели обеда: что можно сделать у каждой станции и с каждым предметом.
import { btn, el } from '../../ui/dom';
import type { PanelSpec } from '../../ui';
import type { Kit } from '../kit';
import { nameOf } from '../kit';
import type { Can, LunchAction, Situation, Thing } from '../schema';
import type { LunchFlow } from './flow';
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
const back = ({ flow }: View, text = 'Отойти') => btn(text, () => flow.back(), 'ghost');
function dishLine({ flow }: View) {
  const n = flow.tray();
  if (!n.length) return el('p', 'dim', 'На подносе пока пусто. Поднос вмещает четыре предмета.');
  const d = flow.rules.dish();
  return el('div', '', el('p', 'dish', `«${d.name}»`), el('p', 'dim', n.map(t => t.name.toLowerCase()).join(', ') + '.' + (d.danger ? ' ' + d.danger : '')));
}
export function stationPanel(v: View) {
  const { flow, kit } = v,
    s = flow.rules.state,
    feed = flow.feed.nodes;
  const p: PanelSpec = { title: '', body: [], foot: [] };
  switch (flow.station) {
    case 'kitchen': {
      const here = s.here.length ? `На кухне: ${s.here.map(h => nameOf(h.who)).join(', ')}.` : 'На кухне никого.';
      p.kicker = 'Кухня';
      p.title = flow.tray().length ? 'Обед собирается' : 'Соберите себе обед';
      p.body = [
        ...feed,
        el('p', 'dim', here + (s.noise > 0 ? ' Кофемашина ревёт: никто ничего не слышит.' : '')),
        dishLine(v),
        row('Левый холодильник', () => void flow.goto('fridgeL'), { sub: 'приличный' }),
        row('Правый холодильник', () => void flow.goto('fridgeR'), { sub: 'чем глубже, тем древнее' }),
      ];
      p.foot = [flow.tray().length ? btn('К столу', () => void flow.goto('table')) : null, deed(v, 'Подождать у окна', { a: 'wait' })];
      break;
    }
    case 'fridgeL':
    case 'fridgeR':
      p.kicker = flow.station === 'fridgeL' ? 'Левый холодильник' : 'Правый холодильник';
      p.title = flow.swapFor !== null ? 'С чем поменять этикетку?' : 'Касайтесь продуктов';
      p.body = [
        ...feed,
        el('p', 'dim', flow.swapFor !== null ? 'Выберите такую же ёмкость.' : flow.station === 'fridgeL' ? 'Всё подписано. Почти всё можно.' : 'Передние вещи можно отставить на столешницу и посмотреть, что за ними.'),
        dishLine(v),
        s.things.some(t => t.at === 'aside') ? deed(v, 'Вернуть всё на полки', { a: 'tidy' }) : null,
        row(flow.station === 'fridgeL' ? 'К правому холодильнику' : 'К левому холодильнику', () => void flow.goto(flow.station === 'fridgeL' ? 'fridgeR' : 'fridgeL')),
      ];
      p.foot = [back(v, 'Закрыть'), flow.tray().length ? btn('К столу', () => void flow.goto('table')) : null];
      break;
    case 'micro':
      p.kicker = 'Микроволновка';
      p.title = flow.tray().length ? 'Что греем?' : 'Греть пока нечего';
      p.body = [
        ...feed,
        ...flow.tray().flatMap(t => [
          el('h3', '', t.name + (TEMP[t.temp] ? `, ${TEMP[t.temp]}` : '')),
          ...([1, 3, 6] as const).map(min => deed(v, min === 1 ? 'Минуту' : min === 3 ? 'Три минуты' : 'Шесть минут', { a: 'heat', uid: t.uid, min }, undefined, () => flow.heat(t.uid, min))),
        ]),
      ];
      p.foot = [back(v)];
      break;
    case 'coffee':
      p.kicker = 'Кофемашина';
      p.title = s.noise > 0 ? 'Ревёт' : 'Кофе?';
      p.body = [
        ...feed,
        el('p', 'dim', 'Пока она мелет, на кухне никто ничего не слышит и не замечает.'),
        deed(v, 'Чёрный', { a: 'coffee', drink: 'black' }),
        deed(v, 'С молоком', { a: 'coffee', drink: 'latte' }),
        deed(v, 'Засыпать зёрна', { a: 'refill', what: 'beans' }),
        deed(v, 'Залить молоко', { a: 'refill', what: 'milk' }),
        deed(v, 'Поставить стаканчики', { a: 'refill', what: 'cups' }),
        deed(v, 'Вытряхнуть поддон', { a: 'refill', what: 'tray' }),
      ];
      p.foot = [back(v)];
      break;
    case 'sink':
      p.kicker = 'Раковина';
      p.title = s.sink.clog > 0.65 ? 'Вода стоит' : s.sink.clog > 0.3 ? 'Уходит неохотно' : 'Почти чисто';
      p.body = [
        ...feed,
        deed(v, 'Поработать вантузом', { a: 'plunge' }),
        deed(v, 'Отмыть чайный стакан', { a: 'washmug' }, 'Налёт с годовыми кольцами'),
        ...flow.tray().map(t => deed(v, `Вылить: ${t.name.toLowerCase()}`, { a: 'pour', uid: t.uid })),
      ];
      p.foot = [back(v)];
      break;
    case 'board':
      p.kicker = 'Доска объявлений';
      p.title = 'Переписка коллектива';
      p.body = [
        ...feed,
        ...s.board.slice(-4).reverse().map(n => el('p', 'note ' + n.style, n.text + (n.by ? `\n${n.by}` : ''))),
        ...WRITE.map(([id, t]) => deed(v, t, { a: 'write', id })),
      ];
      p.foot = [back(v)];
      break;
    case 'table':
      p.kicker = 'Стол';
      p.title = flow.tray().length ? 'Приятного аппетита?' : 'Есть пока нечего';
      p.body = [
        ...feed,
        dishLine(v),
        ...flow.tray().map(t => row(t.name, () => flow.pick(t.uid), { sub: [t.sniffed ? t.nose : 'не нюхали', TEMP[t.temp]].filter(Boolean).join(', ') })),
      ];
      p.foot = [back(v), btn('Съесть', () => void flow.act({ a: 'eat' }))];
      (p.foot[1] as HTMLButtonElement).disabled = !flow.rules.can({ a: 'eat' }).ok;
  }
  kit.ui.panel(p);
}
/** Что можно написать на доске; тексты дополняют правила. */
export const WRITE: [string, string][] = [
  ['polite', 'Написать вежливую записку'],
  ['blame', 'Свалить на другого'],
  ['confess', 'Во всём признаться'],
];
export function thingPanel(v: View, t: Thing) {
  const { flow, kit } = v,
    onTray = t.at === 'tray',
    others = t.swappable && !onTray ? flow.rules.state.things.filter(q => q.uid !== t.uid && q.swappable && q.look === t.look && typeof q.at === 'object') : [];
  kit.ui.panel({
    kicker: t.label ? `Наклейка: «${t.label}»` : 'Без подписи',
    title: t.name,
    body: [
      ...flow.feed.nodes,
      t.note ? el('p', 'note', t.note) : null,
      el('p', t.sniffed ? '' : 'dim', t.sniffed ? t.nose : 'Свежесть на глаз не определить.'),
      t.sniffed ? null : deed(v, 'Понюхать', { a: 'sniff', uid: t.uid }),
      onTray
        ? deed(v, 'Убрать с подноса', { a: 'put', uid: t.uid })
        : deed(v, 'Взять на обед', { a: 'take', uid: t.uid }, t.owner === 'all' || t.owner === 'you' ? undefined : `Хозяин: ${flow.who(t)}`),
      typeof t.at === 'object' ? deed(v, 'Отставить в сторону', { a: 'aside', uid: t.uid }, 'Посмотреть, что за ним') : null,
      others.length
        ? row(
            'Поменять этикетку',
            () => {
              if (others.length === 1) return void flow.act({ a: 'swap', uid: t.uid, with: others[0].uid });
              flow.swapFor = t.uid;
              flow.sel = null;
              flow.render();
            },
            { sub: 'Есть ' + others.map(o => `«${o.label ?? 'без подписи'}»`).join(', '), ...((c: Can) => ({ tag: price(c), warn: c.seen, off: !c.ok }))(flow.rules.can({ a: 'swap', uid: t.uid, with: others[0].uid })) },
          )
        : null,
      onTray ? row('Разогреть', () => void flow.goto('micro')) : null,
    ],
    foot: [btn('Назад', () => flow.back(), 'ghost')],
  });
}
export function askPanel({ flow, kit }: View, s: Situation) {
  kit.ctx.audio.play('paper');
  kit.ui.panel({
    ask: true,
    kicker: s.who ? nameOf(s.who) : 'Ситуация',
    title: s.title,
    body: [...flow.feed.nodes, el('p', '', s.text), ...s.choices.map(c => row(c.text, () => void flow.act({ a: 'choose', id: c.id }), { sub: c.hint, off: c.off }))],
  });
}
