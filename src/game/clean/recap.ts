// Рассказ о вечере: события проигрываются по порядку, люди встают туда, где всё случилось.
import * as THREE from 'three';
import { SPOTS, type PoseId, type SpotId } from '../../core/layout';
import { btn, el } from '../../ui/dom';
import type { Kit } from '../kit';
import type { Party, PersonId } from '../schema';
/** Откуда смотреть на событие. */
function poseFor(at: SpotId[]): PoseId {
  const s = at[0] ?? 'center';
  if (/desk|printer|aisle/.test(s)) return 'office';
  if (/photo/.test(s)) return 'photo';
  if (/seat/.test(s)) return 'table';
  return 'kitchen';
}
export async function recap(kit: Kit, party: Party, alive: () => boolean) {
  const { ctx, ui, pause } = kit,
    { people } = ctx.entities;
  let stop = false;
  ui.panel(null);
  ctx.audio.play('rewind');
  await ui.fade(true, 500);
  ctx.env.mood = ctx.env.moodTo = 0.75;
  ctx.env.dawn = ctx.env.dawnTo = 0;
  ctx.audio.loop('silence', 0);
  ctx.audio.music('party');
  ctx.audio.loop('party', 1);
  people.party(true);
  const free: SpotId[] = ['window', 'tree', 'board', 'seat1', 'seat3', 'center', 'desk2'];
  for (const [i, e] of party.events.entries()) {
    if (!alive() || stop) break;
    // остальные гости веселятся поодаль и не заслоняют главных
    const busy = new Set(e.at),
      rest = party.guests.filter(g => !e.who.includes(g)),
      spots = free.filter(s => !busy.has(s));
    const list: { id: PersonId; at: SpotId }[] = [...e.who.map((id, k) => ({ id, at: e.at[k] ?? e.at[0] ?? 'center' })), ...rest.slice(0, spots.length).map((id, k) => ({ id, at: spots[k] }))];
    people.cast(list);
    e.who.forEach((id, k) => {
      people.act(id, e.act[k] ?? e.act[0] ?? 'talk');
      people.mood(id, e.mood);
    });
    rest.forEach((id, k) => people.act(id, (['dance', 'drink', 'laugh', 'talk'] as const)[(k + i) % 4]));
    void ctx.rig.go(poseFor(e.at), { instant: i === 0 });
    await ui.fade(false, 350);
    ctx.audio.play(e.mood === 'happy' ? 'laugh' : e.mood === 'shock' ? 'gasp' : 'crowd');
    const s = SPOTS[e.at[0] ?? 'center'].at;
    ctx.fx.burst('confetti', new THREE.Vector3(s[0], 1.9, s[1]), 24);
    ui.panel({
      kicker: `${e.time}, вчера`,
      title: e.title,
      body: [el('p', '', e.text)],
      foot: [btn(i < party.events.length - 1 ? 'Дальше' : 'И наступило утро', () => kit.skip()), i < party.events.length - 1 ? btn('Пропустить', () => ((stop = true), kit.skip()), 'ghost') : null],
    });
    await pause(ctx.qa ? 0.5 : 14);
  }
  if (!alive()) return;
  await ui.fade(true, 400);
  ui.panel(null);
  people.party(false);
  people.cast([{ id: 'zina', at: 'window' }]);
  ctx.audio.loop('party', 0);
  ctx.audio.music('clean');
  ctx.env.mood = ctx.env.moodTo = 1;
  ctx.env.dawn = ctx.env.dawnTo = 1;
  void ctx.rig.go('home', { instant: true });
  await ui.fade(false, 500);
}
