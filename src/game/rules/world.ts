// Состояние обеда и язык, на котором написаны ситуации: сказать, подвинуть, запомнить, отложить.
import type { Act, Beat, Cue, LunchState, Look, Mood, Note, PersonId, SpotId, StatId, Tag, Thing } from '../schema';
import { clamp, clock, type Rnd } from './rnd';

export interface Option {
  id: string;
  text: string;
  hint?: string;
  /** Показывать ли вариант вообще. */
  if?: (w: World) => boolean;
  /** Сколько минут занимает. */
  min?: number;
  go: (w: World) => void;
}
export interface SitDef {
  id: string;
  /** Кто приходит; может зависеть от истории. */
  who?: PersonId | ((w: World) => PersonId);
  at?: SpotId;
  act?: Act;
  mood?: Mood;
  title: string;
  text: string | ((w: World) => string);
  /** Только по цепочке: сама не выпадает. */
  chain?: boolean;
  weight?: (w: World) => number;
  when?: (w: World) => boolean;
  options: Option[];
}
export interface Face { mood: Mood; text: string; look?: Look; k: number }
interface Later { at: number; n: number; ask?: string; run?: (w: World) => void }

const LOITER: SpotId[] = ['queue1', 'queue2', 'center', 'window', 'kettle', 'seat4', 'seat1', 'seat2', 'tree', 'board'];
export const STAFF: PersonId[] = ['boss', 'buh', 'admin', 'hr', 'sales', 'design', 'law', 'intern'];
const r3 = (x: number) => Math.round(clamp(x, 0, 1) * 1000) / 1000;

export class World {
  beats: Beat[] = [];
  flags = new Map<string, number | string>();
  faces = new Map<PersonId, Face>();
  log: { t: number; text: string }[] = [];
  queue: Later[] = [];
  since = new Map<PersonId, number>();
  /** id каталога по uid: правила узнают предмет по нему. */
  def = new Map<number, string>();
  /** Чьё имя сейчас на этикетке. */
  labelOwner = new Map<number, Thing['owner']>();
  home = new Map<number, Exclude<Thing['at'], string>>();
  /** Разрешили взять. */
  allowed = new Set<number>();
  microBusy = 0;
  /** Сколько ситуаций уже было. */
  asked = 0;
  usedSits: string[] = [];
  private n = 0;
  constructor(
    public s: LunchState,
    public rnd: Rnd,
  ) {}
  get t() {
    return this.s.time;
  }
  // ── показ ──
  narr(text: string) {
    this.beats.push({ k: 'narr', text });
  }
  say(who: PersonId, text: string, mood?: Mood) {
    this.beats.push({ k: 'say', who, text, ...(mood ? { mood } : {}) });
  }
  act(who: PersonId, act: Act, mood?: Mood, sec = 2) {
    this.beats.push({ k: 'act', who, act, sec, ...(mood ? { mood } : {}) });
  }
  cue(id: Cue) {
    this.beats.push({ k: 'cue', id });
  }
  move(t: Thing) {
    this.beats.push({ k: 'move', uid: t.uid });
  }
  note(by: string, text: string, style: Note['style'] = 'sticky') {
    const note: Note = { by, text, style };
    this.s.board.push(note);
    if (this.s.board.length > 9) this.s.board.shift();
    this.beats.push({ k: 'note', note });
    this.cue('paper');
  }
  stat(id: StatId, d: number, why?: string) {
    const was = this.s.stats[id],
      now = clamp(was + d);
    if (now === was) return;
    this.s.stats[id] = now;
    this.beats.push({ k: 'stat', id, d: now - was, ...(why ? { why } : {}) });
  }
  smell(kind: 'fish' | 'burnt' | 'popcorn' | 'rot', d: number, why: string) {
    this.beats.push({ k: 'smell', kind });
    this.stat('smell', d, why);
  }
  // ── память ──
  flag(id: string, v: number | string = 1) {
    this.flags.set(id, v);
  }
  has(id: string) {
    return this.flags.has(id);
  }
  trace(id: string) {
    if (!this.s.traces.includes(id)) this.s.traces.push(id);
  }
  tell(text: string) {
    this.log.push({ t: this.t, text });
  }
  /** Каким человек попадёт на общее фото; сильное впечатление вытесняет слабое. */
  face(who: PersonId, mood: Mood, text: string, look?: Look, k = 2) {
    const f = this.faces.get(who);
    if (!f || f.k <= k) this.faces.set(who, { mood, text, look, k });
  }
  later(min: number, run: (w: World) => void) {
    this.queue.push({ at: this.t + min, n: this.n++, run });
  }
  laterAsk(min: number, id: string) {
    this.queue.push({ at: this.t + min, n: this.n++, ask: id });
  }
  get booked() {
    return this.queue.filter(q => q.ask).length;
  }
  shift(upTo: number): Later | undefined {
    let b = -1;
    this.queue.forEach((q, i) => {
      if (q.at <= upTo && (b < 0 || q.at < this.queue[b].at || (q.at === this.queue[b].at && q.n < this.queue[b].n))) b = i;
    });
    return b < 0 ? undefined : this.queue.splice(b, 1)[0];
  }
  // ── люди ──
  isHere(who: PersonId) {
    return this.s.here.some(h => h.who === who);
  }
  come(who: PersonId, to?: SpotId, act?: Act) {
    const here = this.s.here.find(h => h.who === who);
    const taken = this.s.here.filter(h => h.who !== who).map(h => h.at);
    if (here && (!to || here.at === to || taken.includes(to))) {
      if (act) this.act(who, act);
      return;
    }
    const free = LOITER.filter(x => !taken.includes(x));
    const at = to && !taken.includes(to) ? to : this.rnd.pick(free);
    if (here) here.at = at;
    else {
      // Больше трёх на кухне не помещается: уходит тот, кто стоит дольше.
      if (this.s.here.length >= 3) this.leave([...this.s.here].sort((a, b) => (this.since.get(a.who) ?? 0) - (this.since.get(b.who) ?? 0))[0].who);
      this.s.here.push({ who, at });
    }
    this.since.set(who, this.t);
    this.beats.push({ k: 'come', who, to: at, ...(act ? { act } : {}) });
  }
  leave(who: PersonId) {
    const i = this.s.here.findIndex(h => h.who === who);
    if (i < 0) return;
    this.s.here.splice(i, 1);
    this.beats.push({ k: 'leave', who });
  }
  /** Кто увидит шалость: все на кухне, пока не ревёт кофемашина. */
  witness(): PersonId | null {
    return this.s.noise > 0 ? null : (this.s.here[0]?.who ?? null);
  }
  someone(not: PersonId[] = []): PersonId {
    return this.rnd.pick(STAFF.filter(p => !not.includes(p)));
  }
  // ── вещи ──
  id(t: Thing) {
    return this.def.get(t.uid) ?? '';
  }
  find(id: string): Thing | undefined {
    return this.s.things.find(t => t.at !== 'gone' && this.id(t) === id);
  }
  get tray() {
    return this.s.things.filter(t => t.at === 'tray');
  }
  trayHas(tag: Tag) {
    return this.tray.some(t => t.tags.includes(tag));
  }
  gone(t: Thing | undefined) {
    if (!t || t.at === 'gone') return;
    t.at = 'gone';
    this.move(t);
  }
  /** Положить на поднос подаренное; если места нет — перекусить на ходу. */
  give(t: Thing) {
    this.allowed.add(t.uid);
    if (t.at === 'tray') return;
    if (this.tray.length >= 4) {
      this.narr('На подносе места нет, поэтому кусок съедается стоя.');
      this.stat('food', Math.round(t.food / 3), 'стоя');
      return;
    }
    t.at = 'tray';
    this.move(t);
  }
  uid = 0;
  add(t: Omit<Thing, 'uid' | 'sniffed' | 'temp' | 'at'> & { temp?: Thing['temp']; at?: Thing['at'] }, id: string): Thing {
    const o: Thing = { temp: 'cold', at: 'gone', ...t, uid: ++this.uid, sniffed: false };
    this.s.things.push(o);
    this.def.set(o.uid, id);
    this.labelOwner.set(o.uid, o.owner);
    return o;
  }
  coffee(d: Partial<LunchState['coffee']>) {
    const c = this.s.coffee;
    for (const k of Object.keys(d) as (keyof typeof c)[]) c[k] = r3(c[k] + d[k]!);
    this.beats.push({ k: 'coffee' });
  }
  sink(d: number) {
    this.s.sink.clog = r3(this.s.sink.clog + d);
    this.beats.push({ k: 'sink' });
  }
  time() {
    return clock(this.t);
  }
}
