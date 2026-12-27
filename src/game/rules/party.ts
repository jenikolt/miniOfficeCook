// Вечер, который оставил этот беспорядок: шедевр, его причины, остальные события, следы, находки.
import { DISHES } from '../../core/looks';
import type { Chore, Look, Mess, Party, PartyEvent, PersonId, StainKind, ZoneId } from '../schema';
import { FIND_BOOK } from '../content/finds';
import { LEFTOVERS } from '../content/leftovers';
import { MASTERPIECES } from '../content/masterpieces';
import { NIGHTS } from '../content/nights';
import { PEOPLE } from '../content/people';
import { CHORES, TITLES, WORDS, ZINA } from '../content/zina';
import type { Fact, FindDef, Masterpiece, NightEvent, Roles } from './night';
import { makeRnd, type Rnd } from './rnd';
import { Scatter, STAIN, vertical } from './scatter';
import { STAFF } from './world';

// ───── код вечера ─────
/** Без похожих знаков: нет 0 и O, 1 I L, 2 Z, 5 S, 8 B, U. */
const ABC = '34679ACDEFGHJKMNPQRTVWXY',
  B = ABC.length,
  SPAN = B ** 5,
  MUL = 5_000_011;
let back = 0;
/** Обратный к MUL по модулю SPAN. */
const inverse = () => {
  if (back) return back;
  let [a, m, x, y] = [MUL % SPAN, SPAN, 1, 0];
  while (a > 1) {
    const q = Math.floor(a / m);
    [a, m] = [m, a % m];
    [x, y] = [y, x - q * y];
  }
  return (back = ((x % SPAN) + SPAN) % SPAN);
};
const norm = (seed: number) => Math.abs(Math.floor(seed)) % SPAN;
const check = (n: number) => {
  let s = 7;
  for (let i = 0; i < 5; i++, n = Math.floor(n / B)) s += (n % B) * [1, 5, 7, 11, 13][i];
  return s % B;
};
/** Пять знаков — номер вечера, шестой — контрольный: опечатка не откроет чужой вечер. */
export function codeOf(seed: number): string {
  let n = (norm(seed) * MUL) % SPAN;
  const c = ABC[check(n)];
  let s = '';
  for (let i = 0; i < 5; i++, n = Math.floor(n / B)) s = ABC[n % B] + s;
  return s + c;
}
export function seedOf(code: string): number | null {
  const d = [...code.trim().toUpperCase()].map(c => ABC.indexOf(c));
  if (d.length !== 6 || d.includes(-1)) return null;
  const n = d.slice(0, 5).reduce((a, x) => a * B + x, 0);
  return check(n) === d[5] ? (n * inverse()) % SPAN : null;
}

// ───── замысел: кто пришёл и что из чего вышло ─────
interface Plan { events: NightEvent[]; piece: Masterpiece; guests: PersonId[] }
const MAX_GUESTS = 6;

function plan(rnd: Rnd): Plan {
  const piece = rnd.pick(MASTERPIECES),
    size = rnd.int(4, 5),
    guests = new Set<PersonId>(),
    events: NightEvent[] = [],
    facts = new Set<Fact>();
  const add = (e: NightEvent) => {
    events.push(e);
    e.who.forEach(p => guests.add(p));
    if (e.gives) facts.add(e.gives);
  };
  /** Событие вместе с причинами, которых ещё не было: у шедевра есть повод, у повода — свой. */
  const chainOf = (last: NightEvent): NightEvent[] => {
    const chain = [last];
    for (let need = last.needs; need && !facts.has(need); need = chain[0].needs) {
      const f: Fact = need;
      chain.unshift(rnd.pick(NIGHTS.filter(n => n.gives === f)));
    }
    return chain;
  };
  chainOf(piece.event).forEach(add);
  while (events.length < size) {
    const fits = (chain: NightEvent[]) => {
      const chores = [...events, ...chain].flatMap(e => e.chore ?? []);
      return events.length + chain.length <= 5 && chores.length <= 2 && new Set(chores).size === chores.length && !chores.includes(piece.noChore!) && new Set([...guests, ...chain.flatMap(e => e.who)]).size <= MAX_GUESTS;
    };
    const ok = NIGHTS.filter(e => !events.includes(e) && !(e.id === 'hot' && piece.id === 'frozenBeard')).map(chainOf).filter(fits);
    // Следствие интереснее совпадения: у истории из двух-трёх звеньев вес больше.
    rnd.weigh(ok, c => (c.at(-1)!.needs ? 3 + c.length * 3 : 1))!.forEach(add);
  }
  const want = rnd.int(5, MAX_GUESTS);
  for (const p of rnd.shuffle(STAFF)) if (guests.size < want) guests.add(p);
  // Порядок: по времени, но следствие не раньше причины.
  const order: NightEvent[] = [],
    known = new Set<Fact>(),
    rest = [...events].sort((a, b) => a.ph - b.ph);
  while (rest.length) {
    const e = rest.splice(rest.findIndex(x => !x.needs || known.has(x.needs)), 1)[0];
    order.push(e);
    if (e.gives) known.add(e.gives);
  }
  return { events: order, piece, guests: STAFF.filter(p => guests.has(p)) };
}

/** Зерно с самым свежим вечером: история выбирает зерно, а не события, поэтому код повторяет вечер и без неё. */
function freshSeed(seed: number, history: string[]): number {
  if (!history.length) return norm(seed);
  const age = new Map(history.map((id, i) => [id, (i + 1) / history.length]));
  let best = norm(seed),
    score = Infinity;
  for (let k = 0; k < 16 && score > 0; k++) {
    const s = norm(seed + k * 7_368_787),
      cost = plan(makeRnd(s)).events.reduce((a, e) => a + (age.get(e.id) ?? 0) * (e.id.startsWith('p:') ? 6 : 1), 0);
    if (cost < score) [best, score] = [s, cost];
  }
  return best;
}

const story = new WeakMap<Party, string[]>();
/** id событий вечера (шедевр — с приставкой p:): сохранить и передать в history следующего. */
export const usedIn = (p: Party): string[] => [...(story.get(p) ?? [])];

// ───── вечер ─────
const FLAT: ZoneId[] = ['floorFront', 'floor', 'table', 'officeFloor', 'sill', 'counterL', 'fridgeTop', 'desk3', 'desk1', 'desk2', 'desk0'],
  DISH_AT: ZoneId[] = ['table', 'counterL', 'floorFront', 'sill', 'fridgeTop', 'floor', 'desk0'],
  WALLS: ZoneId[] = ['cabinetDoors', 'fridgeLDoor', 'backsplash', 'partition', 'glass', 'wallRight', 'fridgeRDoor'];
const COMMON = ['napkin@floorFront', 'candyWrap@floorFront', 'cupPlastic@floor', 'peel@floor', 'cork@floor', 'can@officeFloor', 'platePaper@floorFront', 'streamer@floorFront', 'paperBall@officeFloor', 'forkPlastic@floor'],
  COMMON_DISH = ['plateDirty@counterL', 'mugTea@sill', 'glassWine@sill', 'forkSteel@counterR', 'mugTea@desk0', 'glassWine@fridgeTop', 'plateDirty@floorFront'],
  COMMON_STAIN = ['~footprint@floor', '~crumbs@floor', '~champagne@officeFloor', '~handprint@fridgeLDoor', '~footprint@officeFloor', '~crumbs@floorFront', '~wine@floorFront', '~grease@counterL'];
const TINTS = [0xd8433b, 0xe9b949, 0x3f8f6b, 0x3c6fb0];
const BIG = /pizzaOpen|panDirty|salatnik/;
const isDish = (l: string) => (DISHES as readonly string[]).includes(l);
const whatOf = (line: string) => /\w+/.exec(line)![0];
const lower = (s: string) => (/^[«А-ЯЁ]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
const clockOf = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function makeParty(seed: number, traces: string[], history: string[]): Party {
  seed = freshSeed(seed, history);
  const rnd = makeRnd(seed),
    { events: defs, piece, guests } = plan(rnd);
  const scatter = new Scatter(rnd, new Set(piece.block)),
    mess: Mess[] = [];
  let uid = 1;
  const words: Omit<Roles, 'a' | 'b'> = { song: rnd.pick(WORDS.song), prize: rnd.pick(WORDS.prize), toy: rnd.pick(WORDS.toy) };
  const step = Math.floor(rnd.int(370, 430) / defs.length);
  let at = 18 * 60 + rnd.int(25, 50);
  const events: PartyEvent[] = defs.map(e => {
    const extra = rnd.shuffle(guests.filter(p => !e.who.includes(p))).slice(0, e.more ?? 0),
      name = (i: number) => PEOPLE[extra[i] ?? guests[0]].name,
      n = e.who.length + extra.length,
      time = clockOf(at);
    at += step + rnd.int(-14, 14);
    return { time, title: e.title, text: e.text({ ...words, a: name(0), b: name(1) }), who: [...e.who, ...extra], at: e.at.slice(0, n), act: e.act.slice(0, n), mood: e.mood };
  });

  const count = (k: Mess['k']) => mess.filter(m => m.k === k).length;
  const angle = () => Math.round(rnd.range(0, 628)) / 100;
  /** Одна строка следов (формат — в night.ts). spread — в любое подходящее место. */
  function drop(line: string, ev: number, cap: { trash: number; dish: number; stain: number }, spread = false) {
    const [, tilde, what, home, n = '1', text] = /^(~?)(\w+)@(\w+)(?:\*(\d))?(?::(.+))?$/.exec(line)!,
      zone = home as ZoneId;
    for (let i = 0; i < Number(n); i++) {
      if (tilde) {
        const stain = what as StainKind;
        if (count('stain') >= cap.stain) return;
        const near = rnd.shuffle(vertical(zone) ? WALLS : FLAT.filter(z => z !== 'fridgeTop' && !z.startsWith('desk'))),
          p = scatter.stain(stain, spread ? near : [zone, ...near], text);
        if (p) mess.push({ k: 'stain', uid: uid++, ev, stain, hard: STAIN[stain].hard, seed: rnd.int(1, 1e6), ...p, ...(text ? { text } : {}) });
        continue;
      }
      const look = what as Look,
        dish = isDish(look);
      if (count(dish ? 'dish' : 'trash') >= (dish ? cap.dish : cap.trash)) return;
      const near = rnd.shuffle(dish ? DISH_AT : FLAT),
        p = scatter.item(look, spread ? near : [zone, ...near]);
      if (!p) continue;
      const bit = { uid: uid++, ev, look, rot: angle(), ...p };
      mess.push(dish ? { k: 'dish', ...bit } : { k: 'trash', ...bit, ...(/balloon|partyHat|streamer/.test(look) ? { tint: rnd.pick(TINTS) } : {}) });
    }
  }

  // Находки раньше мусора: им нужно место на виду.
  const wantFinds = rnd.int(3, 4),
    placed: FindDef[] = [];
  const find = (f: FindDef, ev: number) => {
    const p = scatter.item(f.look, [...rnd.shuffle(f.zones), ...FLAT]);
    if (!p) return;
    placed.push(f);
    const others = rnd.shuffle(guests.filter(g => g !== f.owner)).slice(0, 2);
    mess.push({ k: 'find', uid: uid++, ev, look: f.look, rot: angle(), ...p, name: f.name, text: f.text, owner: f.owner, choices: rnd.shuffle([f.owner, ...others]), right: f.right, wrong: f.wrong });
  };
  const had = (id: string) => defs.some(d => d.id === id);
  const free = (f: FindDef) => {
    // Борода и микрофон теряются, только если они в этот вечер были.
    if (f.id === 'beard' && (!had('santa') || piece.id === 'frozenBeard')) return false;
    if (f.id === 'mic' && !had('karaoke')) return false;
    return guests.includes(f.owner) && placed.every(p => p.look !== f.look && p.owner !== f.owner);
  };
  for (const i of rnd.shuffle(defs.map((_, i) => i))) {
    if (placed.length >= wantFinds) break;
    const f = rnd.weigh(FIND_BOOK.filter(x => free(x) && events[i].who.includes(x.owner)), x => (defs[i].finds?.includes(x.id) ? 5 : 1));
    if (f) find(f, i);
  }
  for (let i = 0; i < 20 && placed.length < 3; i++) {
    const f = rnd.pick(FIND_BOOK.filter(free));
    if (f) find(f, Math.max(0, events.findIndex(e => e.who.includes(f.owner))));
  }

  const cap = { trash: rnd.int(24, 28), stain: rnd.int(15, 18), dish: rnd.int(5, 7) };
  // Крупное первым: коробке от пиццы труднее найти место, чем фантику.
  for (const big of [true, false]) defs.forEach((d, ev) => d.mess.forEach(m => BIG.test(m) === big && drop(m, ev, cap)));
  // Добор: каждое событие намусорило ещё немного тем же самым.
  const topUp = (kind: 'trash' | 'dish' | 'stain', pool: string[]) => {
    const fits = (m: string) => !m.includes(':') && !BIG.test(m) && !m.startsWith('ladle') && (kind === 'stain' ? m[0] === '~' : m[0] !== '~' && isDish(whatOf(m)) === (kind === 'dish'));
    for (let i = 0; i < 300 && count(kind) < cap[kind]; i++) {
      const ev = rnd.int(0, defs.length - 1),
        own = defs[ev].mess.filter(fits),
        line = (own.length && rnd.chance(0.6) ? rnd.pick(own) : rnd.pick(pool)).replace(/\*\d/, ''),
        what = whatOf(line),
        same = mess.filter(m => (m.k === 'stain' ? m.stain : m.look) === what).length;
      if (same < { stain: 4, dish: 3, trash: 5 }[kind] || i > 200) drop(line, ev, cap, i > 80);
    }
  };
  topUp('dish', COMMON_DISH);
  topUp('trash', COMMON);
  topUp('stain', COMMON_STAIN);

  const chores: Chore[] = [];
  const chore = (id: Chore['id'], ev: number) => {
    if (id === piece.noChore || chores.length >= 3 || chores.some(c => c.id === id)) return;
    chores.push({ id, text: rnd.pick(CHORES[id].text), done: rnd.pick(CHORES[id].done), ev });
  };
  defs.forEach((d, i) => d.chore && chore(d.chore, i));
  for (const id of rnd.shuffle(['mugs', 'coffee', 'sink', 'micro', 'fridge', 'cassette'] as const)) if (chores.length < 2) chore(id, rnd.int(0, defs.length - 1));

  const title = rnd.pick(TITLES).replace('{T}', piece.title.replace(/[«»]/g, '')).replace('{t}', lower(piece.title)).replace('{f}', lower(events[0].title));
  const zina = { start: rnd.pick(ZINA.start), half: rnd.pick(ZINA.half), last: rnd.pick(ZINA.last), end: rnd.pick(ZINA.end), idle: rnd.shuffle(ZINA.idle).slice(0, 8) };
  let pieceEv = defs.indexOf(piece.event);

  // Обед добавляется сверху и вечер не меняет: код даёт тот же вечер с любыми следами.
  const late = LEFTOVERS.filter(l => l.trace.some(t => traces.includes(t))).slice(0, 3);
  if (late.length) {
    for (const m of mess) m.ev++;
    for (const c of chores) c.ev++;
    pieceEv++;
    const serega = traces.includes('seregaComes'),
      who: PersonId[] = serega ? ['serega', guests[0]] : guests.slice(0, 2);
    if (serega) guests.push('serega');
    events.unshift({ time: '18:00', title: serega ? 'Серёга зашёл' : 'Наследство обеда', text: late.map(l => l.text).join(' '), who, at: ['center', 'seat0'], act: serega ? ['wave', 'faint'] : ['sniff', 'shrug'], mood: serega ? 'love' : 'ok' });
    const more = { trash: cap.trash + 3, stain: cap.stain + 3, dish: cap.dish + 1 };
    late.forEach(l => l.mess.forEach(m => drop(m, 0, more)));
    late.forEach(l => l.chore && chore(l.chore, 0));
    const badge = FIND_BOOK.find(f => f.owner === 'serega')!;
    if (serega && placed.length < 4 && placed.every(p => p.look !== badge.look)) find(badge, 0);
  }

  const party: Party = {
    seed,
    code: codeOf(seed),
    title,
    guests,
    events,
    mess,
    chores,
    piece: { id: piece.id, title: piece.title, intro: piece.intro, ev: pieceEv, steps: piece.steps.map(s => ({ ...s })) },
    zina,
    serega: !traces.includes('serega'),
  };
  story.set(party, defs.map(d => d.id));
  return party;
}
