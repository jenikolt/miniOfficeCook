// Панели уборки: что осталось, улики вечера, находки, итог.
import { btn, el, plural } from '../../ui/dom';
import { nameOf } from '../kit';
import { row } from '../lunch/panels';
import type { Mess } from '../schema';
import { CHORE, type CleanFlow } from './flow';
export function leftText(f: CleanFlow) {
  const n = f.todo();
  return n ? `Осталось ${n} ${plural(n, 'дело', 'дела', 'дел')}. Мусор: коснуться. Пятна: тереть. Кнопки внизу показывают, где ещё есть работа.` : 'Чисто.';
}
export function cleanPanel(f: CleanFlow) {
  const { ui, ctx } = f.kit,
    pose = ctx.rig.pose,
    p = f.party,
    q = f.choreHere(),
    away = pose !== 'kitchen',
    back = away ? btn('Вся кухня', () => f.back(), 'ghost') : null;
  if (f.atPiece()) {
    const s = p.piece.steps[f.stage];
    return ui.panel({ kicker: f.stage ? `Шаг ${f.stage + 1} из ${f.stages}` : 'Главная находка утра', title: p.piece.title, body: [f.stage ? null : el('p', '', p.piece.intro), el('p', '', s.text), el('p', 'dim', 'Водите пальцем или мышью прямо по предмету.')], foot: [back] });
  }
  if (q) return ui.panel({ kicker: 'Поломка', title: q.c.text, body: [el('p', '', CHORE[q.c.id].verb + '.')], foot: [back] });
  if (pose === 'sink' && f.mess.bits.some(b => b.dish === 'sink')) return ui.panel({ kicker: 'Раковина', title: 'Мытьё посуды', body: [el('p', '', 'Трите губкой в раковине. Чистое само уйдёт в шкаф.')], foot: [back] });
  ui.panel({
    kicker: '31 декабря, утро',
    title: p.title,
    body: [
      Object.assign(el('p', 'dim', leftText(f)), { id: 'left' }),
      el('h3', '', 'Что тут было'),
      ...p.events.map((e, i) =>
        f.seen.has(i)
          ? row(e.title, () => ui.toast(e.text, 6500), { tag: e.time, sub: e.text })
          : row('Пока неясно', () => ui.toast('Приберите следы, и картина сложится'), { tag: '??:??' }),
      ),
    ],
    foot: [back],
  });
  // на телефоне лист не должен закрывать кухню
  if (innerWidth < innerHeight) ui.fold(true);
}
export function findPanel(f: CleanFlow, m: Extract<Mess, { k: 'find' }>) {
  f.kit.ui.panel({
    ask: true,
    kicker: 'Находка',
    title: m.name,
    body: [el('p', '', m.text), el('p', '', 'Чьё это?'), ...m.choices.map(id => row(nameOf(id), () => f.answer(id)))],
  });
}
