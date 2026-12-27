// Обед целиком: ход времени, ситуации, застолье и итог.
import type { Beat, Lunch, LunchAction, LunchResult, LunchState, Mood, PersonId, Situation, Thing } from '../schema';
import { AWARDS, type Tally } from '../content/awards';
import { AFTER, DISHES_BOOK, type Plate } from '../content/dishes';
import { BOARD, FINALE, MISSING, OPENING, PASSING, PLAIN, YOU_FACE } from '../content/lines';
import { SIT_CHAINS, SYROK } from '../content/sit-chains';
import { SIT_FOOD } from '../content/sit-food';
import { SIT_KITCHEN } from '../content/sit-kitchen';
import { SIT_PEOPLE } from '../content/sit-people';
import { act, can, stolen, type Staff } from './actions';
import { clock, makeRnd } from './rnd';
import { stock } from './stock';
import { STAFF, World, type SitDef } from './world';

export const SITUATIONS: SitDef[] = [...SIT_FOOD, ...SIT_KITCHEN, ...SIT_PEOPLE, ...SIT_CHAINS];
const byId = new Map(SITUATIONS.map(s => [s.id, s]));
/** Обычных ситуаций, пока есть место; ещё одну может добавить цепочка. Итого 4–6. */
const PLAN = 5,
  LEAST = 4;
const used = new WeakMap<Lunch, string[]>();
/** id ситуаций, выпавших в партии: сохранить и передать в history следующей. */
export const usedInLunch = (l: Lunch): string[] => [...(used.get(l) ?? [])];

function plate(w: World, things: Thing[]): Plate {
  return {
    things,
    n: things.length,
    c: t => things.filter(x => x.tags.includes(t)).length,
    has: id => things.some(x => w.id(x) === id),
    hot: things.filter(x => x.temp !== 'cold').length,
    boom: things.filter(x => x.temp === 'boom').length,
    worst: things.length ? Math.min(...things.map(x => (w.id(x) === 'serega' ? 100 : x.fresh))) : 100,
  };
}
const by = <T>(seed: number, n: number, l: readonly T[]) => l[(seed + n) % l.length];
function value(w: World, t: Thing) {
  if (w.id(t) === 'serega') return t.food;
  const warm = t.tags.some(x => x === 'soup' || x === 'meat' || x === 'fish');
  return t.food * (t.fresh < 15 ? 0.5 : t.fresh < 40 ? 0.8 : 1) * (t.temp === 'boom' ? 0.5 : t.temp === 'cold' ? (warm ? 0.8 : 1) : 1.12);
}

export function createLunch(seed: number, history: string[]): Lunch {
  seed = seed >>> 0;
  const rnd = makeRnd(seed),
    frac = (a: number, b: number) => rnd.int(a, b) / 6;
  const state: LunchState = {
    seed,
    time: 0,
    stats: { food: 0, smell: 0, sus: 0, karma: 50 },
    things: [],
    here: [],
    coffee: { beans: frac(1, 5), milk: rnd.int(1, 3) / 4, cups: frac(1, 4), tray: frac(1, 4) },
    sink: { clog: rnd.int(1, 6) / 10 },
    noise: 0,
    board: [],
    asking: null,
    over: false,
    traces: [],
  };
  const w = new World(state, rnd),
    old = new Set(history);
  stock(w);
  state.board = rnd.shuffle(BOARD).slice(0, 4).map(n => ({ ...n }));
  w.flag('biter', rnd.pick(['boss', 'hr', 'buh']));
  w.flag('culprit', rnd.pick(Object.keys(SYROK).filter(k => !old.has('syrok:' + k))) ?? 'intern');
  let next = rnd.int(4, 6),
    current: SitDef | null = null,
    opened = false,
    eaten: Thing[] = [],
    result: LunchResult | null = null;
  const spoken = new Set<string>();

  const flush = () => {
    const b = w.beats;
    w.beats = [];
    return b;
  };
  const texts = () => w.beats.filter(b => b.k === 'say' || b.k === 'narr' || b.k === 'note').length;

  function ask(d: SitDef) {
    const who = typeof d.who === 'function' ? d.who(w) : d.who;
    if (who) w.come(who, d.at, d.act);
    if (who && d.mood) w.act(who, d.act ?? 'talk', d.mood);
    const s: Situation = {
      id: d.id,
      ...(who ? { who } : {}),
      title: d.title,
      text: typeof d.text === 'function' ? d.text(w) : d.text,
      choices: d.options.filter(o => !o.if || o.if(w)).map(o => ({ id: o.id, text: o.text, ...(o.hint ? { hint: o.hint } : {}) })),
    };
    w.asked++;
    w.usedSits.push(d.id);
    current = d;
    state.asking = s;
    w.beats.push({ k: 'ask', s });
  }
  const fresh = () => rnd.weigh(SITUATIONS.filter(d => !d.chain && !w.usedSits.includes(d.id) && (d.when?.(w) ?? true)), d => (d.weight?.(w) ?? 1) * (old.has(d.id) ? 0.1 : 1));

  function passing() {
    // Кто засиделся, уходит; кто проголодался, заходит. За раз — одно.
    const late = state.here.find(h => state.time - (w.since.get(h.who) ?? 0) >= 6);
    if (late && rnd.chance(0.6)) return w.leave(late.who);
    if (state.here.length >= 2 || Number(w.flags.get('aloneTill') ?? 0) > state.time || !rnd.chance(0.3)) return;
    const who = rnd.pick(STAFF.filter(p => !w.isHere(p))) as Staff,
      line = rnd.pick(PASSING[who].filter(l => !spoken.has(l.text) && !state.here.some(h => h.at === l.at)));
    if (!line) return;
    spoken.add(line.text);
    w.come(who, line.at, line.act);
    w.say(who, line.text);
    if (line.at === 'coffee' && state.coffee.beans > 0.3 && state.coffee.cups > 0.3) w.coffee({ beans: -1 / 6, cups: -1 / 6, tray: 1 / 6 });
  }

  /** Прошло время: одна отложенная развязка, или новая ситуация, или прохожий. */
  function advance(min: number) {
    state.time = Math.min(60, state.time + min);
    state.noise = Math.max(0, state.noise - min);
    if (texts() < 3) {
      const l = w.shift(state.time);
      if (l?.ask) return ask(byId.get(l.ask)!);
      if (l?.run) l.run(w);
      else if (state.time < 60) {
        if (state.stats.smell >= 52 && !w.usedSits.includes('evac') && w.asked + w.booked < PLAN) next = Math.min(next, state.time);
        const d = state.time >= next && w.asked + w.booked < PLAN ? fresh() : undefined;
        if (d) return ask(d);
        if (min > 0) passing();
      }
    }
    if (state.time >= 60) sitDown();
  }

  /** За стол: дальше время идёт само, а кухня продолжает жить. */
  function sitDown() {
    if (!w.has('eating')) {
      w.flag('eating');
      eaten = w.tray;
      w.act('you', eaten.length ? 'eat' : 'shrug');
      const food = Math.round(eaten.reduce((s, t) => s + value(w, t), 0));
      if (eaten.length) w.cue('crunch');
      w.stat('food', food, 'обед');
      if (eaten.some(t => w.id(t) === 'serega')) {
        w.flag('ateSerega');
        w.narr('Плов. Рассыпчатый. Ты ешь и не понимаешь, как. Холодильник тоже.');
        w.tell('Съеден плов 2011 года. Он был свежим');
      }
      const theft = eaten.filter(t => stolen(w, t));
      w.flag('stolen', theft.length);
      theft.forEach((t, i) => {
        const p = t.owner as Staff,
          m = MISSING[p][0];
        w.face(p, m.mood, m.face, m.look, 3);
        w.tell(`Кто-то съел: ${t.name}. ${{ boss: 'Директор', buh: 'Бухгалтерия', admin: 'Гена', hr: 'Алёна', sales: 'Артур', design: 'Мира', law: 'Юрист', intern: 'Костик' }[p]} ищет`);
        w.later(3 + i * 2, x => {
          if (i < 2 && !spoken.has(m.say)) {
            spoken.add(m.say);
            x.come(p, 'fridgeL', 'reach');
            x.say(p, m.say, m.mood);
          }
          x.stat('sus', 6, 'пропажа');
          x.stat('karma', x.id(t) === 'puree' ? -10 : -4, t.name);
        });
      });
      if (eaten.some(t => t.fresh < 15 && w.id(t) !== 'serega')) {
        w.cue('burp');
        w.narr('Обед дошёл до желудка. Желудок просит представиться.');
        w.act('you', 'faint', 'sick');
      }
    }
    settle();
  }
  function settle() {
    for (let i = 0; i < 40; i++) {
      const l = w.shift(1e9);
      if (l) {
        state.time = Math.min(60, Math.max(state.time, l.at));
        if (l.ask) return ask(byId.get(l.ask)!);
        const from = w.beats.length;
        const crowded = texts() >= 6;
        l.run!(w);
        // К концу обеда развязки не толпятся: лишние остаются в хронике и на фото.
        if (crowded) w.beats = [...w.beats.slice(0, from), ...w.beats.slice(from).filter(b => b.k === 'stat' || b.k === 'move')];
        continue;
      }
      if (w.asked >= LEAST) break;
      const d = fresh();
      if (!d) break;
      state.time = Math.min(60, state.time + 6);
      return ask(d);
    }
    finish();
  }
  function finish() {
    state.time = 60;
    const c = state.coffee;
    if (state.sink.clog >= 0.55) w.trace('sink');
    if (c.beans < 0.1 || c.cups < 0.1 || c.milk < 0.1 || c.tray > 0.95) w.trace('coffeeEmpty');
    if (Number(w.flags.get('washed') ?? 0) < 2) w.trace('mugsDirty');
    const serega = !w.has('foundSerega');
    w.cue('door');
    w.narr(w.has('heir') ? FINALE.heir : serega && rnd.chance(0.6) ? FINALE.serega : w.find('pulse') ? FINALE.pulse : FINALE.plain);
    state.over = true;
    w.beats.push({ k: 'over' });
    result = total();
  }

  function total(): LunchResult {
    const p = plate(w, eaten),
      n = (id: string) => Number(w.flags.get(id) ?? 0);
    const tally: Tally = {
      stats: state.stats, tray: eaten, has: f => w.has(f), traces: state.traces, stolen: n('stolen'), swaps: n('swaps'), coffees: n('coffees'), notes: n('notes'), refills: n('refills'), sniffs: n('sniffs'), asides: n('asides'), waits: n('waits'), worst: p.worst, end: state.time,
    };
    const jitter = makeRnd(seed ^ 0x51f15e);
    const best = AWARDS.map(a => ({ a, s: a.score(tally) + jitter() * 6 })).sort((x, y) => y.s - x.s)[0].a;
    const d = DISHES_BOOK.find(x => x.when(p))!;
    const tail = p.worst < 15 ? AFTER.ancient : p.worst < 40 ? AFTER.old : state.stats.food > 85 ? AFTER.full : p.n > 1 && !p.hot && p.c('meat') + p.c('soup') > 0 ? AFTER.cold : null;
    const mine: keyof typeof YOU_FACE = p.worst < 15 ? 'sick' : state.stats.food < 18 ? 'empty' : state.stats.sus > 45 ? 'sly' : state.stats.food > 80 ? 'full' : 'ok';
    const moods: Record<typeof mine, Mood> = { sick: 'sick', empty: 'sad', sly: 'happy', full: 'love', ok: 'happy' };
    const rank = [...STAFF].sort((a, b) => (w.faces.get(b)?.k ?? 0) - (w.faces.get(a)?.k ?? 0));
    const photo = rank.slice(0, 7).map(who => {
      const f = w.faces.get(who) ?? by(seed, STAFF.indexOf(who), PLAIN[who as Staff]);
      return { who, mood: f.mood, text: f.text, ...(f.look ? { look: f.look } : {}) };
    });
    const f = w.faces.get('you');
    photo.push({ who: 'you' as PersonId, mood: f?.mood ?? moods[mine], text: f?.text ?? by(seed, 1, YOU_FACE[mine]), ...(f?.look ? { look: f.look } : {}) } as (typeof photo)[number]);
    const log = [...w.log].sort((a, b) => a.t - b.t).map(l => ({ time: clock(l.t), text: l.text }));
    log.push({ time: '14:00', text: SYROK[String(w.flags.get('culprit'))].truth });
    return {
      seed,
      dish: by(seed, p.n, d.names),
      review: by(seed, 0, d.review) + (tail ? ' ' + by(seed, 1, tail) : ''),
      award: { id: best.id, title: best.title, text: best.text, rare: best.rare },
      stats: { ...state.stats },
      photo,
      log,
      traces: [...state.traces],
    };
  }

  const lunch: Lunch = {
    state,
    open(): Beat[] {
      if (opened) return [];
      opened = true;
      w.narr(by(seed, 0, OPENING));
      const who = rnd.pick(STAFF) as Staff,
        l = rnd.pick(PASSING[who]);
      spoken.add(l.text);
      w.come(who, l.at, l.act);
      w.say(who, l.text);
      w.narr('До 14:00 надо пообедать. Чем — решат холодильники.');
      return flush();
    },
    can: a => can(w, a),
    do(a: LunchAction): Beat[] {
      const c = can(w, a);
      if (!c.ok) return [];
      if (a.a === 'choose') {
        const o = current!.options.find(x => x.id === a.id)!,
          who = state.asking!.who;
        state.asking = null;
        current = null;
        next = state.time + (o.min ?? 0) + rnd.int(7, 10);
        o.go(w);
        if (who && w.isHere(who) && rnd.chance(0.6)) w.leave(who);
        if (w.has('eating')) settle();
        else advance(o.min ?? 0);
      } else if (a.a === 'eat') {
        state.time = Math.min(60, state.time + 5);
        sitDown();
      } else {
        act(w, a, c.cost ?? 0);
        advance(c.cost ?? 0);
      }
      used.set(lunch, [...w.usedSits, 'syrok:' + w.flags.get('culprit')]);
      return flush();
    },
    dish() {
      const p = plate(w, w.tray),
        d = DISHES_BOOK.find(x => x.when(p))!;
      const danger = !p.n
        ? null
        : p.boom ? 'Есть придётся ложкой со стенок'
        : p.c('alive') ? 'Обед может быть против'
        : p.things.some(t => !t.sniffed && w.id(t) !== 'serega') ? 'Не всё понюхано'
        : p.worst < 15 ? 'Старше некоторых сотрудников'
        : p.c('raw') && p.things.some(t => t.tags.includes('raw') && t.temp === 'cold') ? 'Сырое'
        : p.c('fish') && p.c('dairy') ? 'Рыба с молоком. Бабушка против'
        : p.worst < 40 ? 'Свежесть под вопросом'
        : null;
      return { name: by(seed, p.n, d.names), food: Math.min(100, Math.round(p.things.reduce((s, t) => s + value(w, t), 0))), danger };
    },
    result() {
      return result ?? total();
    },
  };
  used.set(lunch, ['syrok:' + w.flags.get('culprit')]);
  return lunch;
}
