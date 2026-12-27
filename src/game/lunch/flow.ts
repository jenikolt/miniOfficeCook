// Обед: правила живут в rules/lunch.ts, здесь — показ, камера, панели.
import * as THREE from 'three';
import type { PoseId } from '../../core/types';
import { AT, FRIDGE, type FridgeId } from '../../core/layout';
import { Feed, nameOf, readTime, type Kit } from '../kit';
import { createLunch } from '../rules/lunch';
import type { Beat, Lunch, LunchAction, LunchResult, StatId, Thing } from '../schema';
import { setClock } from '../../decor/clock';
import { Things } from './things';
import { stationPanel, thingPanel, askPanel, type View } from './panels';
export type Station = 'kitchen' | 'fridgeL' | 'fridgeR' | 'micro' | 'coffee' | 'sink' | 'table' | 'board';
const ICONS: Record<StatId, string> = { food: 'food', smell: 'smell', sus: 'sus', karma: 'karma' };
const SPOT = { fridgeL: 'fridgeL', fridgeR: 'fridgeR', micro: 'micro', coffee: 'coffee', sink: 'sink', table: 'seat2', board: 'board', kitchen: 'center' } as const;
export class LunchFlow {
  rules: Lunch;
  station: Station = 'kitchen';
  sel: number | null = null;
  /** Ищем пару для обмена этикетками. */
  swapFor: number | null = null;
  feed = new Feed();
  busy = false;
  private things: Things;
  private open: FridgeId | null = null;
  private dead = false;
  constructor(
    private kit: Kit,
    seed: number,
    history: string[],
    private done: (r: LunchResult) => void,
  ) {
    this.rules = createLunch(seed, history);
    const { ctx } = kit;
    this.things = new Things(
      kit,
      () => this.rules.state.things,
      uid => this.pick(uid),
      t => !this.busy && this.reach(t),
    );
    const spots: [Station, string, THREE.Vector3][] = [
      ['fridgeL', 'Левый холодильник', new THREE.Vector3(FRIDGE.left[0], 1.35, -1.6)],
      ['fridgeR', 'Правый холодильник', new THREE.Vector3(FRIDGE.right[0], 1.05, -1.6)],
      ['micro', 'Микроволновка', new THREE.Vector3(AT.micro[0], 1.1, -1.9)],
      ['coffee', 'Кофемашина', new THREE.Vector3(AT.coffee[0], 1.25, -1.85)],
      ['sink', 'Раковина', new THREE.Vector3(AT.sink[0], 1, -1.85)],
      ['table', 'Стол: пообедать', new THREE.Vector3(AT.table[0], 0.85, AT.table[2])],
      ['board', 'Доска объявлений', new THREE.Vector3(AT.board[0], 1.75, -2.3)],
    ];
    for (const [s, label, pos] of spots)
      ctx.hotspots.add({ id: 'lunch:' + s, pos, label, from: ['kitchen', 'home', 'office'], enabled: () => !this.busy, marked: () => s === 'table' && this.tray().length > 1, onUse: () => this.goto(s) });
  }
  tray = () => this.rules.state.things.filter(t => t.at === 'tray');
  thing = (uid: number) => this.rules.state.things.find(t => t.uid === uid)!;
  /** Можно ли сейчас дотронуться до предмета. */
  private reach(t: Thing) {
    if (t.at === 'tray') return this.station === 'table';
    if (t.at === 'aside') return this.station === 'sink' || this.station === 'micro';
    return typeof t.at === 'object' && ((t.at.fridge === 'left' && this.station === 'fridgeL') || (t.at.fridge === 'right' && this.station === 'fridgeR'));
  }
  async begin() {
    const { ctx, ui } = this.kit,
      s = this.rules.state;
    ctx.env.moodTo = 0;
    ctx.env.dawnTo = 0;
    ctx.entities.people.party(false);
    ctx.entities.people.cast([
      { id: 'you', at: 'door' },
      ...(['boss', 'buh', 'admin', 'hr', 'sales', 'design', 'law', 'intern'] as const).map(id => ({ id })),
    ]);
    ctx.entities.equip.coffee.level(s.coffee);
    ctx.fx.sink(s.sink.clog, s.sink.clog, 0);
    ctx.paper.board(s.board);
    ctx.audio.music('lunch');
    ctx.audio.loop('office', 1);
    ctx.audio.loop('fridge', 1);
    this.busy = true;
    this.hud();
    ui.panel(null);
    await ctx.rig.go('kitchen');
    this.kit.later(ctx.entities.people.go('you', 'center'));
    await this.play(this.rules.open());
    this.render();
  }
  private hud() {
    const s = this.rules.state,
      t = Math.min(60, Math.round(s.time));
    setClock(13 * 60 + t);
    this.kit.ui.hud({
      clock: t >= 60 ? '14:00' : '13:' + String(t).padStart(2, '0'),
      gauges: [
        { icon: 'food', label: 'Сытость', v: s.stats.food / 100, tone: '#f0a53a' },
        { icon: 'smell', label: 'Вонь в офисе', v: s.stats.smell / 100, tone: '#8fcb5a' },
        { icon: 'sus', label: 'Подозрение', v: s.stats.sus / 100, tone: '#ff6d5e' },
        { icon: 'karma', label: 'Карма', v: s.stats.karma / 100, tone: '#7cc7f2' },
      ],
    });
  }
  async goto(s: Station) {
    if (this.busy) return;
    const { ctx, ui } = this.kit;
    ui.hush();
    this.sel = null;
    this.swapFor = null;
    this.feed.clear();
    this.station = s;
    const f: FridgeId | null = s === 'fridgeL' ? 'left' : s === 'fridgeR' ? 'right' : null;
    if (this.open && this.open !== f) {
      this.kit.later(ctx.entities.equip.fridge(this.open, false));
      ctx.audio.play('fridgeClose');
    }
    if (f && this.open !== f) {
      this.kit.later(ctx.entities.equip.fridge(f, true));
      ctx.audio.play('fridgeOpen');
    }
    this.open = f;
    // игрок отходит, чтобы не закрывать содержимое
    if (s !== 'kitchen') this.kit.later(ctx.entities.people.go('you', f ? 'queue2' : SPOT[s]));
    void ctx.rig.go(s as PoseId);
    this.render();
  }
  back() {
    if (this.busy) return this.kit.skip();
    if (this.sel !== null || this.swapFor !== null) {
      this.sel = this.swapFor = null;
      this.render();
    } else if (this.station !== 'kitchen') void this.goto('kitchen');
  }
  pick(uid: number) {
    if (this.busy) return;
    if (this.swapFor !== null) {
      const a = this.swapFor;
      if (a !== uid && this.rules.can({ a: 'swap', uid: a, with: uid }).ok) return void this.act({ a: 'swap', uid: a, with: uid });
      this.kit.ui.toast('Нужна такая же ёмкость с этикеткой');
      return;
    }
    this.feed.clear();
    this.sel = uid;
    this.kit.ctx.audio.play('click');
    this.things.nudge(uid);
    this.render();
  }
  async act(a: LunchAction) {
    if (this.busy) return;
    const c = this.rules.can(a);
    if (!c.ok) {
      this.kit.ctx.audio.play('bad');
      return this.kit.ui.toast(c.why ?? 'Сейчас не получится');
    }
    this.feed.clear();
    this.swapFor = null;
    await this.play(this.rules.do(a));
    if (this.sel !== null && !this.objs(this.sel)) this.sel = null;
    if (a.a !== 'sniff' && a.a !== 'swap') this.sel = null;
    this.render();
  }
  private objs = (uid: number) => this.things.objs.has(uid);
  render() {
    if (this.dead) return;
    const s = this.rules.state,
      v: View = { flow: this, kit: this.kit };
    this.hud();
    if (s.over) return void this.finish();
    if (s.asking) return askPanel(v, s.asking);
    if (this.sel !== null) return thingPanel(v, this.thing(this.sel));
    stationPanel(v);
  }
  /** Показать, что решили правила. */
  private async play(beats: Beat[]) {
    const { ctx, ui, pause } = this.kit,
      { people, equip } = ctx.entities;
    this.busy = true;
    ui.busy(true);
    const live = () => ui.panel({ kicker: 'Кухня', title: 'Что происходит', body: this.feed.nodes });
    for (const b of beats) {
      if (this.dead) return;
      switch (b.k) {
        case 'narr':
          this.feed.narr(b.text);
          live();
          await pause(readTime(b.text));
          break;
        case 'say':
          this.feed.say(b.who, b.text);
          live();
          if (b.mood) people.mood(b.who, b.mood);
          people.act(b.who, 'talk', 1.6);
          ctx.audio.voice(b.who, b.text, b.mood);
          ui.say(b.text, readTime(b.text) + 0.6, b.who);
          await pause(readTime(b.text));
          break;
        case 'come': {
          // гостя встречаем взглядом: крупный план подождёт
          if (this.station !== 'kitchen' && ctx.rig.pose !== 'kitchen') void ctx.rig.go('kitchen');
          if (!people.where(b.who)) people.place(b.who, 'aisle');
          const p = people.go(b.who, b.to).then(() => b.act && people.act(b.who, b.act));
          this.kit.later(p);
          await pause(1.1);
          break;
        }
        case 'leave':
          this.kit.later(people.go(b.who, 'aisle').then(() => people.act(b.who, 'idle')));
          await pause(0.4);
          break;
        case 'act':
          people.act(b.who, b.act, b.sec);
          if (b.mood) people.mood(b.who, b.mood);
          await pause(0.5);
          break;
        case 'stat':
          this.hud();
          ui.bump(ICONS[b.id], b.d);
          if (b.why) {
            this.feed.narr(b.why);
            live();
          }
          await pause(0.25);
          break;
        case 'move':
          await this.things.sync(b.uid);
          break;
        case 'note':
          ctx.audio.play('pen');
          ctx.paper.board(this.rules.state.board);
          this.feed.narr(`На доске новая записка: «${b.note.text}»`);
          live();
          await pause(readTime(b.note.text));
          break;
        case 'cue':
          await this.cue(b.id);
          break;
        case 'coffee':
          equip.coffee.level(this.rules.state.coffee);
          if (this.rules.state.noise > 0) {
            await Promise.race([equip.coffee.brew(3, true), pause(3)]);
          } else ctx.audio.play('refill');
          break;
        case 'sink':
          ctx.audio.play(this.rules.state.sink.clog > 0.5 ? 'gurgle' : 'water');
          ctx.fx.sink(this.rules.state.sink.clog, this.rules.state.sink.clog, 0);
          await pause(0.6);
          break;
        case 'micro':
          await this.micro(b.min, !!b.boom);
          break;
        case 'smell': {
          const k = this.rules.state.stats.smell / 100;
          ctx.fx.smell(Math.max(0.35, k), Math.max(0.3, k), b.kind);
          if (this.station !== 'kitchen') void ctx.rig.go('home');
          await pause(2.6);
          break;
        }
        case 'ask':
        case 'over':
          break;
      }
    }
    await this.things.syncAll();
    // запах держится по шкале
    const k = this.rules.state.stats.smell / 100;
    ctx.fx.smell(k > 0.12 ? k : 0, k);
    equip.coffee.level(this.rules.state.coffee);
    // пока идёт шум, машина ворчит и под репликами
    ctx.audio.loop('coffee', this.rules.state.noise > 0 ? 0.3 : 0);
    this.busy = false;
    ui.busy(false);
    if (ctx.rig.pose !== this.station && !this.rules.state.asking) void ctx.rig.go(this.station);
  }
  private async micro(min: number, boom: boolean) {
    const { ctx, pause } = this.kit,
      m = ctx.entities.equip.micro;
    if (ctx.rig.pose !== 'micro') void ctx.rig.go('micro');
    ctx.audio.play('microDoor');
    await m.door(true);
    await this.things.syncAll();
    const t = this.rules.state.things.find(q => q.uid === this.cooking),
      o = t && this.things.objs.get(t.uid);
    if (o) {
      const w = new THREE.Vector3(...AT.micro).add(new THREE.Vector3(0, 0.05, 0.3));
      await this.kit.fly(o, w, { sec: 0.4 });
      m.put(o);
    }
    await m.door(false);
    ctx.audio.play('microBeep');
    ctx.audio.loop('micro', 1);
    m.run(true);
    const n = 3 + Math.round(min / 2);
    for (let i = 0; i < n; i++) {
      const left = Math.round(((n - i) / n) * min * 60);
      m.display(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
      await pause(0.5);
    }
    m.run(false);
    ctx.audio.loop('micro', 0);
    if (boom) {
      ctx.audio.play('boom');
      ctx.rig.shake(1);
      m.boom();
      ctx.fx.burst('splash', new THREE.Vector3(...AT.micro).add(new THREE.Vector3(0, 0.15, 0.25)), 40, 0xd98a3a);
    } else ctx.audio.play('microDing');
    m.display(boom ? 'ОЙ' : 'ГОТОВО');
    await m.door(true);
    ctx.fx.steam('micro', new THREE.Vector3(...AT.micro).add(new THREE.Vector3(0, 0.2, 0.2)), boom ? 1 : 0.6);
    await pause(0.8);
    if (o) {
      m.put(null);
      this.things.root.add(o);
      o.position.set(AT.micro[0], AT.micro[1] + 0.05, AT.micro[2] + 0.3);
      o.rotation.set(0, 0, 0);
    }
    this.kit.later(m.door(false));
    ctx.fx.steam('micro', new THREE.Vector3(...AT.micro), 0);
  }
  /** Что греем: действие запоминается до показа. */
  cooking = -1;
  heat(uid: number, min: 1 | 3 | 6) {
    this.cooking = uid;
    void this.act({ a: 'heat', uid, min });
  }
  private async cue(id: Extract<Beat, { k: 'cue' }>['id']) {
    const { ctx, pause } = this.kit,
      map = { ding: 'microDing', splash: 'gurgle' } as Record<string, 'microDing' | 'gurgle'>;
    ctx.audio.play(map[id] ?? (id as 'laugh'));
    if (id === 'boom') {
      ctx.rig.shake(1);
      ctx.fx.burst('smoke', AT.micro, 20);
    }
    if (id === 'tada') ctx.fx.burst('confetti', [AT.table[0], 1.4, AT.table[2]], 50);
    await pause(id === 'alarm' ? 1.4 : 0.45);
  }
  private finish() {
    if (this.dead) return;
    this.busy = true;
    const r = this.rules.result();
    this.done(r);
  }
  /** Сюжет для записки в карточке. */
  who(t: Thing) {
    return t.owner === 'you' ? 'ваше' : nameOf(t.owner);
  }
  dispose() {
    this.dead = true;
    const { ctx, ui } = this.kit;
    if (this.open) this.kit.later(ctx.entities.equip.fridge(this.open, false));
    ctx.hotspots.clear('lunch:');
    this.things.dispose();
    ui.busy(false);
    ui.panel(null);
    ui.hud(null);
    ctx.fx.smell(0, 0);
    for (const l of ['office', 'fridge', 'coffee', 'micro'] as const) ctx.audio.loop(l, 0);
  }
}
