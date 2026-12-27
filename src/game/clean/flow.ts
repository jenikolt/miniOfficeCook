// Уборка: ход дела, инструменты, пакет, поломки, шедевр. Без таймера.
import * as THREE from 'three';
import { AT, FRIDGE, POSES, type PoseId } from '../../core/layout';
import { PIECES } from '../../core/looks';
import type { Piece, Tool } from '../../core/types';
import type { HintKind } from '../../ui/guide';
import type { Kit } from '../kit';
import { makeParty } from '../rules/party';
import type { Chore, Mess, Party } from '../schema';
import { setClock } from '../../decor/clock';
import { cleanGesture } from './gesture';
import { kindOf, plan, PLACES, type Job, type JobKind, type Plan } from './guide';
import { cleanPanel, findPanel } from './panels';
import { MessScene, type Bit } from './scene';
export const CAP = 10;
const V = (a: readonly number[], x = 0, y = 0, z = 0) => new THREE.Vector3(a[0] + x, a[1] + y, a[2] + z);
/** Где чинить и чем. */
export const CHORE: Record<Chore['id'], { pose: PoseId; tool: Tool; at: THREE.Vector3; n: THREE.Vector3; verb: string }> = {
  sink: { pose: 'sink', tool: 'plunger', at: V(AT.sink, 0, -0.14), n: new THREE.Vector3(0, 1, 0), verb: 'Веди вверх и вниз: вантуз качает' },
  coffee: { pose: 'coffee', tool: 'sponge', at: V(AT.coffee, 0, 0.12, 0.24), n: new THREE.Vector3(0, 0, 1), verb: 'Води по поддону, пока не отмоется' },
  micro: { pose: 'micro', tool: 'sponge', at: V(AT.micro, -0.04, 0.12, 0.02), n: new THREE.Vector3(0, 0, 1), verb: 'Води внутри, пока не отмоется' },
  fridge: { pose: 'fridges', tool: 'sponge', at: new THREE.Vector3(FRIDGE.right[0], 1.25, -1.72), n: new THREE.Vector3(0, 0, 1), verb: 'Води по дверце, пока не заблестит' },
  mugs: { pose: 'sink', tool: 'sponge', at: V(AT.mugs, 0, 0.09, 0.05), n: new THREE.Vector3(0, 1, 0), verb: 'Води по стаканам: налёт сойдёт' },
  cassette: { pose: 'office', tool: 'hand', at: V(AT.printer, 0.25, 0.75), n: new THREE.Vector3(1, 0, 0), verb: 'Води туда-сюда: тяни и тряси' },
};
/** Метки мест на общем виде. */
const PLACE_AT: Partial<Record<PoseId, THREE.Vector3>> = {
  table: V(AT.table, 0, 0.85),
  floor: new THREE.Vector3(-0.9, 0.05, 1.25),
  counter: new THREE.Vector3(0.55, 1.25, -2.1),
  coffee: V(AT.coffee, 0, 0.35, 0.25),
  micro: V(AT.micro, 0, 0.16, 0.22),
  fridges: new THREE.Vector3((FRIDGE.left[0] + FRIDGE.right[0]) / 2, 1.35, -1.6),
  freezer: new THREE.Vector3(FRIDGE.right[0], 0.4, -1.68),
  wall: new THREE.Vector3(1.75, 1.75, -2.35),
  window: new THREE.Vector3(3.5, 1.5, -0.5),
  partition: new THREE.Vector3(-3.55, 1.5, 0.95),
  office: new THREE.Vector3(-3.65, 1.3, -0.28),
  sink: V(AT.sink, 0, 0.12, 0.2),
};
/** Чем делают и что говорит рука. */
export const HOW: Record<JobKind, { hint: HintKind; text: string }> = {
  trash: { hint: 'tap', text: 'Коснись' },
  dish: { hint: 'tap', text: 'Коснись' },
  find: { hint: 'tap', text: 'Что это?' },
  stain: { hint: 'rub', text: 'Води по пятну' },
  wash: { hint: 'rub', text: 'Води в раковине' },
  chore: { hint: 'rub', text: 'Води здесь' },
  piece: { hint: 'rub', text: 'Води здесь' },
};
export class CleanFlow {
  party: Party;
  mess: MessScene;
  piece: Piece;
  tool: Tool = 'hand';
  bag = 0;
  bagsOut = 0;
  /** Работа поломок 0..1; 1 — готово. */
  chores: { c: Chore; k: number }[];
  /** Стадия шедевра и доля работы на ней. */
  stage = 0;
  stageK = 0;
  /** Открытые события вечера. */
  seen = new Set<number>();
  busy = false;
  finding: Bit | null = null;
  returned = 0;
  private bagged: Bit[] = [];
  private said = new Set<string>();
  private dead = false;
  private idle = 0;
  /** Секунд без дела: после паузы рука показывает, что осталось. */
  private lull = 0;
  /** Попросили подсказку. */
  private asked = false;
  /** Сколько раз жест удался: освоенный больше не подсказываем сразу. */
  private known: Record<string, number>;
  /** Первая уборка: на общем виде одна метка. */
  readonly novice: boolean;
  /** Мест с работой в начале: для дорожки. */
  private places: PoseId[] = [];
  plan!: Plan<Bit | null>;
  private shown = '';
  /** Последнее восстановленное событие: показываем там, где оно открылось. */
  news = -1;
  private hintBit: Bit | null = null;
  private opened: '' | 'freezer' | 'micro' = '';
  private off: () => void;
  constructor(
    readonly kit: Kit,
    seed: number,
    traces: string[],
    history: string[],
    private done: (f: CleanFlow) => void,
  ) {
    const { ctx } = kit;
    this.party = makeParty(seed, traces, history);
    this.mess = new MessScene(ctx, this.party);
    this.piece = ctx.items.piece(this.party.piece.id);
    this.chores = this.party.chores.map(c => ({ c, k: 0 }));
    ctx.taps.add({ id: 'clean:piece', obj: this.piece.root, top: true, label: () => this.party.piece.title, enabled: () => this.stage < this.stages && !this.atPiece(), onTap: () => this.goto(this.piece.pose) });
    this.known = ctx.save.get<Record<string, number>>('knows-touch', {});
    this.novice = !ctx.save.get('knows-clean', false);
    this.replan();
    this.places = PLACES.map(p => p.id).filter(id => this.waits(id));
    ctx.hotspots.add({ id: 'clean:piece', pos: this.pieceAt(), label: this.party.piece.title, icon: 'star', from: ['kitchen', 'home'], enabled: () => !this.busy && !this.novice && this.stage < this.stages, onUse: () => this.goto(this.piece.pose) });
    const icons: Partial<Record<PoseId, string>> = { sink: 'sink', coffee: 'coffee', micro: 'micro', fridges: 'fridge', freezer: 'fridge', wall: 'sponge', table: 'food', floor: 'mop' };
    for (const p of PLACES)
      ctx.hotspots.add({
        id: 'clean:go-' + p.id,
        pos: PLACE_AT[p.id]!,
        label: p.name,
        icon: icons[p.id] ?? 'sponge',
        from: ['kitchen', 'home'],
        enabled: () => !this.busy && this.bag < CAP && this.plan.open.some(q => q.id === p.id) && (!this.novice || this.plan.place === p.id),
        marked: () => this.plan.place === p.id,
        onUse: () => this.goto(p.id),
      });
    this.off = ctx.events.on('pose', e => this.doors(e.to));
    ctx.gesture = cleanGesture(this);
  }
  get stages() {
    return Math.min(this.party.piece.steps.length, PIECES[this.party.piece.id] - 1) || 1;
  }
  atPiece = () => this.kit.ctx.rig.pose === this.piece.pose && this.stage < this.stages;
  pieceAt() {
    const b = new THREE.Box3().setFromObject(this.piece.root);
    return b.isEmpty() ? this.piece.root.getWorldPosition(new THREE.Vector3()) : b.getCenter(new THREE.Vector3());
  }
  choreHere() {
    return this.chores.find(q => q.k < 1 && CHORE[q.c.id].pose === this.kit.ctx.rig.pose) ?? null;
  }
  /** Всё несделанное: где и чем заниматься. */
  jobs(): Job<Bit | null>[] {
    const l: Job<Bit | null>[] = this.mess.bits.filter(b => !b.done).map(b => ({ k: kindOf(b.m, b.dish === 'sink'), place: this.poseOf(b), ref: b }));
    for (const q of this.chores) if (q.k < 1) l.push({ k: 'chore', place: CHORE[q.c.id].pose, ref: null });
    if (this.stage < this.stages) l.push({ k: 'piece', place: this.piece.pose, ref: null });
    return l;
  }
  /** Есть ли там работа сейчас или позже: вся посуда ещё приедет в раковину. */
  private waits(id: PoseId) {
    return this.plan.open.some(o => o.id === id) || (id === 'sink' && this.mess.bits.some(b => b.dish && !b.done));
  }
  private replan() {
    this.plan = plan(this.jobs(), this.kit.ctx.rig.pose, this.hintBit);
  }
  async begin() {
    const { ctx, ui, pause } = this.kit;
    ctx.env.mood = ctx.env.moodTo = 1;
    ctx.env.dawn = ctx.env.dawnTo = 0;
    ctx.entities.people.party(false);
    ctx.entities.people.cast([{ id: 'zina', at: 'door' }]);
    ctx.entities.equip.bag(0);
    ctx.entities.equip.coffee.level({ beans: 0.1, milk: 0, cups: 0, tray: 1 });
    const clog = this.chores.some(q => q.c.id === 'sink');
    ctx.fx.sink(clog ? 0.85 : 0.1, clog ? 0.8 : 0.2, 0);
    ctx.fx.smell(0, 0);
    ctx.paper.board([]);
    ctx.audio.music('clean');
    ctx.audio.loop('silence', 1);
    this.refresh();
    await ctx.rig.go('kitchen');
    this.kit.later(ctx.entities.people.go('zina', 'center'));
    await pause(0.6);
    this.zina(this.party.zina.start);
    this.render();
  }
  /** Пакет полон: сначала вынести. */
  full = () => this.bag >= CAP;
  zina(text: string) {
    const { ctx, ui } = this.kit;
    ui.say(text, undefined, 'zina');
    ctx.audio.voice('zina', text);
    ctx.entities.people.act('zina', 'talk', 1.6);
  }
  goto(p: PoseId) {
    if (this.busy) return;
    const { ctx } = this.kit;
    const q = this.chores.find(c => c.k < 1 && CHORE[c.c.id].pose === p);
    if (q) this.setTool(CHORE[q.c.id].tool);
    else if (this.piece.pose === p && this.stage < this.stages) this.setTool(this.party.piece.steps[this.stage].tool);
    void ctx.rig.go(p);
    this.news = -1;
    this.lull = 0;
    this.shown = '';
    this.render();
  }
  back() {
    if (this.finding) return;
    if (this.kit.ctx.rig.pose !== 'kitchen') this.goto('kitchen');
  }
  /** Дверцы сами открываются там, куда заглянули. */
  private doors(p: PoseId) {
    const e = this.kit.ctx.entities.equip,
      { audio } = this.kit.ctx,
      want = p === 'freezer' ? 'freezer' : p === 'micro' ? 'micro' : '';
    if (want === this.opened) return;
    const swing = (w: typeof this.opened, on: boolean) => {
      if (w === 'freezer') this.kit.later(e.freezer('right', on));
      if (w === 'micro') this.kit.later(e.micro.door(on));
      if (w) audio.play(w === 'micro' ? 'microDoor' : on ? 'fridgeOpen' : 'fridgeClose');
    };
    swing(this.opened, false);
    swing(want, true);
    this.opened = want;
  }
  setTool(t: Tool) {
    if (t === this.tool) return;
    this.tool = t;
    this.kit.ctx.entities.tool.use(t === 'hand' || t === 'bag' ? null : t);
    this.bar();
  }
  progress() {
    return this.mess.progress(this.chores.filter(q => q.k >= 1).length, this.chores.length, this.stage / this.stages);
  }
  /** Шкалы, инструменты, рассвет. */
  refresh() {
    const { ctx, ui } = this.kit,
      k = this.progress(),
      min = Math.round(6 * 60 + 40 + k * 140);
    ctx.env.dawnTo = k;
    setClock(min);
    ui.hud({
      clock: `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`,
      gauges: [{ icon: 'sponge', label: 'Чистота', text: `${Math.floor(k * 100)}%`, v: k, tone: '#7cc7f2' }],
    });
    this.bar();
    this.render();
    if (k >= 0.5) this.once('half', this.party.zina.half);
    const left = this.todo();
    if (left === 1) this.once('last', this.party.zina.last);
    if (left === 0 && !this.busy && !this.said.has('end')) {
      this.said.add('end');
      this.kit.later(this.finish());
    }
  }
  private once(id: string, text: string) {
    if (this.said.has(id)) return;
    this.said.add(id);
    this.zina(text);
  }
  todo() {
    return this.mess.bits.filter(b => !b.done).length + this.chores.filter(q => q.k < 1).length + (this.stage < this.stages ? 1 : 0);
  }
  toolFor(b: Bit): Tool {
    if (b.m.k !== 'stain') return b.dish === 'sink' ? 'sponge' : 'hand';
    return b.m.hard === 3 ? 'scraper' : b.m.zone.toLowerCase().includes('floor') ? 'mop' : 'sponge';
  }
  /** Внизу только то, что нажимают: пакет и подсказка. Инструмент берётся сам. */
  private bar() {
    if (this.said.has('end')) return this.kit.ui.tools(null);
    this.kit.ui.tools([
      ...(this.bag ? [{ id: 'bag', label: `Пакет: ${this.bag} из ${CAP}`, on: this.full(), pick: () => this.kit.later(this.takeOut()) }] : []),
      { id: 'look', label: 'Что осталось?', on: false, pick: () => this.ask() },
    ]);
  }
  /** Показать следующее дело, где бы оно ни было. */
  private ask() {
    if (this.busy || this.finding) return;
    this.kit.ctx.audio.play('click');
    this.asked = true;
    if (!this.plan.job && this.plan.place) this.goto(this.plan.place);
    this.point();
  }
  /** Рука над одним делом: пока жест новый, по просьбе или после паузы. */
  private point() {
    const { ui, ctx } = this.kit,
      j = this.plan.job;
    if (!j || this.busy || this.finding || this.full()) return ui.hint(null);
    const c = j.k === 'chore' ? this.choreHere() : null,
      kind: HintKind = c?.c.id === 'sink' ? 'pump' : HOW[j.k].hint,
      learn = (this.known[kind] ?? 0) < 3;
    if (!learn && !this.asked && this.lull < 6) return ui.hint(null);
    const at = c ? CHORE[c.c.id].at.clone() : j.k === 'wash' ? CHORE.sink.at.clone().setY(0.84) : j.k === 'piece' ? this.targetAt() : j.ref!.at;
    this.aimAt(at, ctx.rig.pose);
    this.hintBit = j.ref;
    ui.hint({ at: () => at, kind, text: c?.c.id === 'sink' ? 'Качай вверх и вниз' : HOW[j.k].text });
  }
  private targetAt() {
    const b = new THREE.Box3().setFromObject(this.piece.target(this.stage));
    return b.isEmpty() ? this.pieceAt() : b.getCenter(new THREE.Vector3());
  }
  /** Жест удался: счётчик освоения и пауза заново. */
  private did(kind: HintKind) {
    this.asked = false;
    this.lull = 0;
    const n = (this.known[kind] ?? 0) + 1;
    if (n > 3) return;
    this.known = { ...this.known, [kind]: n };
    this.kit.ctx.save.set('knows-touch', this.known);
  }
  /** На вертикальном экране видна не вся поверхность, на широком не видны края: ведём кадр к самому делу, но не дальше нужного. */
  aim(b: Bit) {
    this.aimAt(b.at, this.poseOf(b));
  }
  private aimAt(at: THREE.Vector3, pose: PoseId) {
    const { rig } = this.kit.ctx,
      v = POSES[pose];
    if (!rig.moving && this.kit.ui.sees(at)) return;
    if (innerWidth < innerHeight) return rig.focus(at);
    const over = (d: number, r: number) => Math.sign(d) * Math.max(0, Math.abs(d) - r),
      dx = over(at.x - v.t[0], v.w * 0.3),
      dz = over(at.z - v.t[2], v.h * 0.3);
    if (rig.moving && !dx && !dz) return;
    rig.focus(new THREE.Vector3(v.t[0] + dx, v.t[1], v.t[2] + dz));
  }
  poseOf(b: Bit): PoseId {
    if (b.dish === 'sink') return 'sink';
    const z = b.m.zone;
    const map: Partial<Record<typeof z, PoseId>> = { table: 'table', counterL: 'counter', counterR: 'counter', backsplash: 'counter', cabinetDoors: 'counter', floor: 'floor', floorFront: 'floor', fridgeLDoor: 'fridges', fridgeRDoor: 'fridges', fridgeTop: 'fridges', freezer: 'freezer', sinkIn: 'sink', microIn: 'micro', wallRight: 'window', wallBack: 'wall', sill: 'window', glass: 'window', partition: 'partition' };
    return map[z] ?? 'office';
  }
  // ───── дела ─────
  /** Всё, что осталось от события, убрано: картинка вечера складывается. */
  finishBit(b: Bit) {
    if (b.done) return;
    b.done = true;
    this.reveal(b.m.ev);
    this.refresh();
  }
  private reveal(ev: number) {
    if (this.seen.has(ev) || !this.party.events[ev]) return;
    const mine = this.mess.bits.filter(b => b.m.ev === ev),
      left = mine.filter(b => !b.done).length,
      open = this.chores.some(q => q.c.ev === ev && q.k < 1) || (this.party.piece.ev === ev && this.stage < this.stages);
    // хватает и части улик: последнюю крошку искать не обязательно
    if (left > Math.floor(mine.length * 0.25) || (open && !mine.length)) return;
    this.seen.add(ev);
    this.kit.ctx.audio.play('sparkle');
    this.news = ev;
    this.shown = '';
  }
  async grab(b: Bit) {
    const { ctx, ui } = this.kit,
      m = b.m;
    if (m.k === 'find') {
      if (this.finding || this.busy) return;
      this.finding = b;
      ctx.audio.play('pick');
      return findPanel(this, m);
    }
    if (m.k === 'dish') {
      if (b.dish !== 'out') return;
      b.dish = 'sink';
      this.did('tap');
      ctx.audio.play('dish');
      if (!this.said.has('dish')) {
        this.said.add('dish');
        ui.toast('Посуда едет в раковину, помоем позже');
      }
      b.obj.rotation.set(0, b.obj.rotation.y, 0);
      await this.kit.fly(b.obj, this.mess.sinkPlace(this.mess.bits.filter(q => q.dish === 'sink').length - 1), { arc: 0.4, sec: 0.6 });
      ctx.fx.burst('drops', V(AT.sink), 8);
      return this.refresh();
    }
    if (m.k !== 'trash' || b.done) return;
    if (this.bag >= CAP + 3) return this.rip();
    this.did('tap');
    this.bag++;
    this.bagged.push(b);
    // полный пакет — повод остановиться, а не наказание
    if (this.bag === CAP) ctx.audio.play('bagTie');
    this.finishBit(b);
    ctx.audio.play(/bottle/.test(m.look) ? 'bottle' : m.look === 'can' ? 'canCrush' : /cup|plate|pizza|box/i.test(m.look) ? 'crunch' : 'bagDrop', { pos: b.at });
    const to = ctx.entities.equip.bagMouth();
    await this.kit.fly(b.obj, to, { arc: 0.5, sec: 0.55, scale: 0.6 });
    // пакет успел порваться, вещь уже снова на полу
    if (!b.done) return;
    b.obj.visible = false;
    // пока пакет несут, его не трогаем: наполним, когда вернётся
    if (!this.busy) ctx.entities.equip.bag(Math.min(1, this.bag / CAP));
  }
  private async rip() {
    const { ctx, ui } = this.kit;
    ctx.audio.play('pop');
    ctx.rig.shake(0.4);
    ui.toast('Пакет порвался: был полон. Три предмета снова на полу');
    const mouth = ctx.entities.equip.bagMouth();
    for (const [i, b] of this.bagged.splice(-3).entries()) {
      b.done = false;
      this.bag--;
      b.obj.visible = true;
      b.obj.scale.setScalar(1);
      const to = new THREE.Vector3(mouth.x - 0.35 + i * 0.35, 0.005, mouth.z + 0.35 + (i % 2) * 0.12);
      b.n.set(0, 1, 0);
      b.at.copy(to);
      // теперь это мусор на полу: искать его надо там
      b.m = { ...b.m, zone: 'floorFront' };
      this.kit.later(
        this.kit.fly(b.obj, to, { arc: 0.3, sec: 0.6 }).then(() => {
          if (b.done) return;
          b.obj.position.copy(to);
          b.obj.scale.setScalar(1);
        }),
      );
    }
    this.refresh();
    await this.takeOut();
  }
  /** Зина выносит пакет. Сбой показа не должен остановить уборку. */
  private carry() {
    const out = this.kit.ctx.entities.equip.bagOut().catch(e => console.warn('Пакет', e));
    return Promise.race([out, this.kit.pause(6)]);
  }
  async takeOut() {
    const { ctx, ui } = this.kit;
    if (this.busy) return;
    if (!this.bag) return ui.toast('Пакет пуст');
    this.busy = true;
    ui.busy(true);
    ui.hint(null);
    const from = ctx.rig.pose;
    ctx.audio.play('bagTie');
    if (ctx.rig.pose !== 'kitchen') void ctx.rig.go('kitchen');
    await this.carry();
    ctx.audio.play('door');
    this.bag = 0;
    this.bagged = [];
    this.bagsOut++;
    ctx.entities.equip.bag(0);
    this.busy = false;
    ui.busy(false);
    // возвращаемся туда, где остановились
    if (from !== ctx.rig.pose && this.todo()) this.goto(from);
    this.shown = '';
    this.refresh();
  }
  answer(id: string) {
    const b = this.finding!,
      m = b.m as Extract<Mess, { k: 'find' }>,
      ok = id === m.owner,
      { ctx } = this.kit;
    this.finding = null;
    this.did('tap');
    this.shown = '';
    if (ok) this.returned++;
    ctx.audio.play(ok ? 'good' : 'bad');
    this.zina(ok ? m.right : m.wrong);
    this.finishBit(b);
    this.kit.later(this.kit.fly(b.obj, b.obj.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { sec: 0.4, arc: 0, scale: 0.01 }).then(() => void (b.obj.visible = false)));
    this.render();
  }
  wiped(b: Bit) {
    const { ctx } = this.kit;
    ctx.audio.play('squeak', { pos: b.at });
    ctx.fx.burst('stars', b.at, 7);
    void b.stain!.vanish();
    this.did('rub');
    this.finishBit(b);
  }
  /** Вымытая посуда уезжает в шкаф. */
  async washed(b: Bit) {
    const { ctx } = this.kit;
    b.dish = 'rack';
    this.did('rub');
    this.finishBit(b);
    ctx.items.dirt(b.obj, 0);
    ctx.audio.play('squeak');
    ctx.fx.burst('stars', b.obj.position, 6);
    await this.kit.fly(b.obj, this.mess.rackPlace(this.mess.bits.filter(q => q.dish === 'rack').length - 1), { arc: 0.12, sec: 0.6, scale: 0.7 });
    b.obj.visible = false;
    ctx.audio.play('dish');
  }
  /** Работа над поломкой; k прибавляется жестом. */
  chore(q: { c: Chore; k: number }, d: number) {
    if (q.k >= 1) return;
    q.k = Math.min(1, q.k + d);
    const { ctx } = this.kit;
    if (q.c.id === 'sink') ctx.fx.sink(0.85 * (1 - q.k) + 0.06, 0.8 * (1 - q.k), 0.3);
    if (q.c.id === 'coffee') ctx.entities.equip.coffee.level({ beans: 1, milk: 1, cups: 1, tray: 1 - q.k });
    if (q.k < 1) return;
    ctx.audio.play(q.c.id === 'sink' ? 'unclog' : 'good');
    ctx.fx.burst(q.c.id === 'sink' ? 'splash' : 'stars', CHORE[q.c.id].at, 20);
    this.zina(q.c.done);
    this.did(q.c.id === 'sink' ? 'pump' : 'rub');
    this.setTool('hand');
    this.reveal(q.c.ev);
    this.refresh();
    this.render();
  }
  async pieceWork(d: number) {
    if (this.busy || this.stage >= this.stages) return;
    this.stageK = Math.min(1, this.stageK + d);
    if (this.stageK < 1) return;
    const { ctx } = this.kit,
      step = this.party.piece.steps[this.stage];
    this.busy = true;
    this.stageK = 0;
    this.stage++;
    ctx.audio.play('good');
    await this.piece.stage(this.stage >= this.stages ? PIECES[this.party.piece.id] - 1 : this.stage);
    this.zina(step.done);
    this.busy = false;
    if (this.stage >= this.stages) {
      ctx.audio.play('tada');
      ctx.taps.remove('clean:piece');
      this.reveal(this.party.piece.ev);
    }
    if (this.stage < this.stages) this.setTool(this.party.piece.steps[this.stage].tool);
    this.refresh();
    this.render();
  }
  render() {
    if (this.dead || this.finding) return;
    this.replan();
    const { ui, ctx } = this.kit,
      { place, job, open, left } = this.plan,
      pose = ctx.rig.pose,
      got = this.places.filter(id => !this.waits(id)).length;
    ui.trail({
      goal: open.length ? `Убери кухню. Готово мест: ${got} из ${this.places.length}` : 'Чисто',
      steps: this.places.map(id => ({ state: !this.waits(id) ? ('done' as const) : id === place ? ('now' as const) : ('todo' as const) })),
    });
    this.point();
    // лист не перерисовываем на каждую крошку: он не должен прыгать под рукой
    const key = [pose, job?.k, this.full(), this.stage, open.length, place, this.news, job?.k === 'chore' ? this.choreHere()?.c.id : ''].join();
    if (key === this.shown) {
      const more = document.getElementById('left');
      if (more) more.textContent = String(left[job?.k ?? 'trash'] ?? '');
      return;
    }
    this.shown = key;
    cleanPanel(this);
  }
  update(dt: number) {
    this.idle += dt;
    const was = this.lull;
    this.lull += dt;
    if (was < 6 && this.lull >= 6 && !this.busy) this.point();
    if (this.idle > 45 && !this.busy && this.party.zina.idle.length) {
      this.idle = 0;
      this.zina(this.party.zina.idle.shift()!);
    }
  }
  poke() {
    this.idle = this.lull = 0;
  }
  private async finish() {
    const { ctx, ui } = this.kit;
    this.busy = true;
    ui.busy(true);
    ui.hint(null);
    ui.trail(null);
    ctx.save.set('knows-clean', true);
    ui.tools(null);
    this.party.events.forEach((_, i) => this.seen.add(i));
    void ctx.rig.go('kitchen');
    if (this.bag) await this.carry();
    this.zina(this.party.zina.end);
    await this.kit.pause(3.5);
    ui.busy(false);
    this.done(this);
  }
  /** Доделать за игрока: проверки и нетерпеливые. */
  async skipAll() {
    for (const b of this.mess.bits.filter(q => !q.done)) {
      if (b.stain) void b.stain.vanish();
      else b.obj.visible = false;
      b.done = true;
    }
    this.chores.forEach(q => (q.k = 1));
    this.stage = this.stages;
    await this.piece.stage(PIECES[this.party.piece.id] - 1, true);
    this.refresh();
  }
  dispose() {
    this.dead = true;
    const { ctx, ui } = this.kit;
    this.off();
    ctx.gesture = null;
    this.doors('kitchen');
    ctx.entities.tool.use(null);
    ctx.entities.equip.bag(null);
    ctx.hotspots.clear('clean:');
    ctx.taps.clear('clean:');
    this.mess.dispose();
    this.piece.root.removeFromParent();
    ctx.fx.sink(0, 0, 0);
    ctx.audio.loop('silence', 0);
    ui.busy(false);
    ui.tools(null);
    ui.panel(null);
    ui.hud(null);
    ui.hint(null);
    ui.trail(null);
  }
}

