// Панели уборки: одно место, одно дело, что открылось о вечере.
import { btn, el, html, nextBtn, plural } from '../../ui/dom';
import { HAND } from '../../ui/guide';
import { ICON } from '../../ui/icons';
import { nameOf } from '../kit';
import { row } from '../lunch/panels';
import type { Mess } from '../schema';
import { CAP, CHORE, type CleanFlow } from './flow';
import { placeOf, type JobKind } from './guide';
/** Дело одной строкой: значок, что сделать, что будет. */
const DO: Record<Exclude<JobKind, 'chore' | 'piece'>, [title: string, text: string, icon: string]> = {
  trash: ['Собери мусор', 'Коснись: улетит в пакет.', ''],
  dish: ['Собери посуду', 'Коснись: уедет в раковину.', ''],
  find: ['Рассмотри находку', 'Коснись и реши, чья она.', ''],
  stain: ['Сотри пятна', 'Води по пятну, пока не исчезнет.', 'sponge'],
  wash: ['Помой посуду', 'Води в раковине. Чистое уедет в шкаф.', 'sponge'],
};
const REST: Record<JobKind, [string, string, string]> = { trash: ['мусор', 'мусор', 'мусор'], dish: ['посуда', 'посуда', 'посуда'], find: ['находка', 'находки', 'находки'], stain: ['пятно', 'пятна', 'пятна'], wash: ['мытьё посуды', 'мытьё посуды', 'мытьё посуды'], chore: ['поломка', 'поломки', 'поломки'], piece: ['главная находка', 'главная находка', 'главная находка'] };
function act(text: string, icon: string) {
  return el('div', 'do', html('span', 'pic', icon ? ICON[icon] : `<svg viewBox="0 0 48 48" aria-hidden="true">${HAND}</svg>`), el('p', '', text));
}
/** Что стало ясно о вечере: сразу после уборки улик. */
function news(f: CleanFlow) {
  const e = f.party.events[f.news];
  return e ? el('div', 'result', el('p', '', el('b', '', `${e.time}. ${e.title}`)), el('p', '', e.text)) : null;
}
export function cleanPanel(f: CleanFlow) {
  const { ui, ctx } = f.kit,
    pose = ctx.rig.pose,
    p = f.party,
    { job, left, open, place } = f.plan,
    here = placeOf(pose),
    away = pose !== 'kitchen',
    back = away ? btn('Вся кухня', () => f.back(), 'ghost') : null,
    next = place && place !== pose ? nextBtn(placeOf(place)!.to, () => f.goto(place)) : null;
  if (!open.length) return ui.panel({ title: 'Чисто', body: [news(f)] });
  if (f.full()) return ui.panel({ kicker: here?.name, title: 'Пакет полон', body: [news(f), el('p', '', `В пакете ${CAP} предметов. Ещё пара влезет, потом порвётся.`)], foot: [nextBtn('Вынести пакет', () => f.kit.later(f.takeOut())), back] });
  if (job && here) {
    const c = job.k === 'chore' ? f.choreHere() : null,
      s = job.k === 'piece' ? p.piece.steps[f.stage] : null,
      [title, text, icon] = c ? [c.c.text, CHORE[c.c.id].verb + '.', CHORE[c.c.id].tool] : s ? [p.piece.title, s.text, s.tool] : DO[job.k as keyof typeof DO],
      rest = (Object.keys(left) as JobKind[]).filter(k => k !== job.k).map(k => plural(left[k]!, ...REST[k])),
      count = c || s ? null : Object.assign(el('b', '', String(left[job.k])), { id: 'left' });
    return ui.panel({
      kicker: s ? `${here.name}. Главная находка, шаг ${f.stage + 1} из ${f.stages}` : here.name,
      title,
      body: [s && !f.stage ? el('p', '', p.piece.intro) : null, act(s ? text + ' Води прямо по предмету.' : text, icon === 'hand' ? '' : icon), count || rest.length ? el('p', 'dim', count ? 'Осталось: ' : '', count, count ? '. ' : '', rest.length ? `Потом: ${rest.join(', ')}.` : '') : null, news(f)],
      foot: [back],
    });
  }
  if (here) return ui.panel({ kicker: 'Готово', title: here.done, body: [news(f)], foot: [next, back] });
  const seen = f.seen.size;
  ui.panel({
    kicker: '31 декабря, утро',
    title: open.length === 1 ? 'Осталось одно место' : 'Убирай по одному месту',
    body: [
      f.novice && !f.seen.size ? el('p', '', 'Таймера нет. По следам станет ясно, что ночью было на кухне.') : null,
      el(
        'div',
        'places',
        ...open.map(o => {
          const b = btn(placeOf(o.id)!.name, () => f.goto(o.id), o.id === place ? 'on' : '');
          b.append(el('em', '', String(o.n)));
          return b;
        }),
      ),
      row('Что тут было', () => story(f), { sub: seen ? `Открыто ${seen} из ${p.events.length}` : 'Пока неизвестно: улики на местах', off: !seen }),
    ],
    foot: [next],
  });
}
/** Хроника вечера: только то, что уже ясно. */
function story(f: CleanFlow) {
  const { party: p, kit } = f;
  kit.ui.openModal({
    title: p.title,
    body: [
      el('div', 'log', ...p.events.flatMap((e, i) => (f.seen.has(i) ? [el('p', '', el('b', '', e.time), `${e.title}. ${e.text}`)] : []))),
      f.seen.size < p.events.length ? el('p', 'dim', `Ещё ${p.events.length - f.seen.size} ${plural(p.events.length - f.seen.size, 'событие', 'события', 'событий')} прячется под мусором.`) : '',
      el('div', 'acts', btn('Дальше убирать', () => kit.ui.closeModal())),
    ].filter(Boolean) as Node[],
  });
}
export function findPanel(f: CleanFlow, m: Extract<Mess, { k: 'find' }>) {
  f.kit.ui.hint(null);
  f.kit.ui.panel({
    ask: true,
    kicker: 'Находка. Чья она?',
    title: m.name,
    body: [el('p', '', m.text), ...m.choices.map(id => row(nameOf(id), () => f.answer(id)))],
  });
}
