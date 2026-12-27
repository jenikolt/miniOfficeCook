// Все одиннадцать: кто где стоит, как расходятся в проходах, на кого смотрят, что держат.
import * as THREE from 'three';
import { SPOTS, type SpotId } from '../core/layout';
import { damp } from '../core/anim';
import { tapBox } from '../core/taps';
import type { Act, Ctx, Mood, People as API, PersonId } from '../core/types';
import { free, GATE, route, type P2 } from './nav';
import { Person } from './person';
import { prop, PROP } from './props';
const IDS: PersonId[] = ['boss', 'buh', 'admin', 'hr', 'sales', 'design', 'law', 'intern', 'you', 'zina', 'serega'],
  RAD = Math.PI / 180,
  TMP = new THREE.Vector3();
/** Места по умолчанию: четверо за столами, остальные в офисе. */
const HOME: Record<PersonId, SpotId> = { buh: 'desk0', admin: 'desk1', design: 'desk2', sales: 'desk3', boss: 'printer', hr: 'aisle', law: 'aisle', intern: 'aisle', you: 'door', zina: 'door', serega: 'door' };
/** Высота сиденья. */
const seatY = (s: SpotId) => (s.startsWith('desk') ? 0.49 : 0.46);
export class People implements API {
  readonly all = new Map<PersonId, Person>();
  private list: Person[] = [];
  private bodies = new Map<PersonId, THREE.Object3D>();
  private speaker: Person | null = null;
  private speak = 0;
  private hearts = 0;
  private festive = false;
  private chairs: { o: THREE.Object3D | null; home: THREE.Vector3; k: number; dir: P2 }[] = [];
  private props = new Map<PersonId, THREE.Object3D>();
  constructor(private ctx: Ctx) {
    IDS.forEach((id, i) => {
      const p = new Person(ctx, id, i * 1.7 + 0.4);
      this.all.set(id, p);
      this.list.push(p);
      ctx.live.add(p.root);
      this.bodies.set(id, tapBox(p.root, [0.5, 1.65, 0.45], [0, 0.82, 0]));
      let n = 0;
      p.onStep = () => {
        if (n++ % 2 === 0) ctx.audio.play('step', { pos: p.root.position, gain: 0.35, rate: 0.92 + (i % 4) * 0.05 });
      };
    });
  }
  private p = (id: PersonId) => this.all.get(id)!;
  /** Свободное место у точки: сама точка или рядом, если её заняли. */
  private settle(me: Person, s: SpotId): { at: P2; face: number; sit: number; path: P2[] } {
    const q = SPOTS[s],
      ry = q.ry * RAD,
      taken = (x: number, z: number) => this.list.some(o => o !== me && o.shown && Math.hypot(o.claim[0] - x, o.claim[1] - z) < 0.46),
      gate = GATE[s];
    if (!taken(q.at[0], q.at[1])) return { at: [q.at[0], q.at[1]], face: ry, sit: q.sit ? seatY(s) : 0, path: gate ? [...gate] : [] };
    const c: P2 = gate ? gate[0] : [q.at[0], q.at[1]];
    for (let r = gate ? 0 : 0.52; r < 3; r += 0.26)
      for (let i = 0; i < 12; i++) {
        // сначала сбоку и сзади, перед носом — в последнюю очередь
        const a = ry + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6) + Math.PI / 2,
          x = c[0] + Math.sin(a) * r,
          z = c[1] + Math.cos(a) * r;
        if (free(x, z) && !taken(x, z)) return { at: [x, z], face: Math.atan2(q.at[0] + Math.sin(ry) * 0.5 - x, q.at[1] + Math.cos(ry) * 0.5 - z), sit: 0, path: [] };
      }
    return { at: c, face: ry, sit: 0, path: [] };
  }
  cast(list: { id: PersonId; at?: SpotId }[]) {
    for (const p of this.list) if (!list.some(q => q.id === p.id)) this.hide(p.id);
    // прежние места освобождаются все разом
    for (const q of list) this.p(q.id).claim = [99, 99];
    for (const q of list) {
      const p = this.p(q.id);
      p.gesture('idle');
      p.feel('ok');
      this.hold(q.id, null);
      this.place(q.id, q.at ?? HOME[q.id]);
      if (p.sit && q.at === undefined) p.gesture('type');
    }
  }
  place(id: PersonId, at: SpotId) {
    const p = this.p(id);
    p.shown = p.root.visible = true;
    p.claim = [99, 99];
    const s = this.settle(p, at);
    p.claim = s.at;
    p.spot = at;
    p.away = false;
    p.exit = s.path.reverse();
    p.party(this.festive);
    p.place([...s.at], s.face, s.sit);
    if (at.startsWith('desk') && s.sit) p.gesture('type');
    this.ctx.shadowsDirty();
  }
  hide(id: PersonId) {
    const p = this.p(id);
    if (p.shown) p.place([p.x, p.z], p.goal, 0);
    p.shown = p.root.visible = false;
    p.spot = null;
    p.claim = [99, 99];
    this.hold(id, null);
    this.ctx.shadowsDirty();
  }
  go(id: PersonId, to: SpotId): Promise<void> {
    const p = this.p(id);
    if (!p.shown) this.place(id, 'aisle');
    if (p.spot === to && !p.walking && !p.away) return Promise.resolve();
    p.claim = [99, 99];
    const s = this.settle(p, to),
      start: P2 = p.exit.length ? p.exit[p.exit.length - 1] : [p.x, p.z],
      mid = s.path[0] ?? s.at,
      stand = this.list.filter(o => o !== p && o.shown && !o.walking).map(o => [o.x, o.z] as P2),
      lead = p.exit.length,
      path = [...p.exit, ...route(start, mid, stand), ...s.path.slice(1)];
    if (s.path.length) path.push(s.at);
    p.claim = s.at;
    p.spot = to;
    p.away = false;
    p.sit = 0;
    p.exit = [...s.path].reverse();
    p.lead = lead;
    p.tail = s.path.length;
    return p.walk(path.map(q => [q[0], q[1]] as P2), s.face, () => {
      p.sit = s.sit;
      if (s.sit && to.startsWith('desk')) p.gesture('type');
    });
  }
  /** К произвольной точке (унести пакет): без места из списка. */
  reach(id: PersonId, at: P2, face: number, pace = 1): Promise<void> {
    const p = this.p(id),
      start: P2 = p.exit.length ? p.exit[p.exit.length - 1] : [p.x, p.z],
      stand = this.list.filter(o => o !== p && o.shown && !o.walking).map(o => [o.x, o.z] as P2),
      path = [...p.exit, ...route(start, at, stand)].map(q => [q[0], q[1]] as P2);
    p.claim = at;
    p.sit = 0;
    p.lead = p.exit.length;
    p.tail = 0;
    p.exit = [];
    const done = p.walk(path, face, () => {});
    p.hurry(pace);
    // место прежнее, но человек уже не там: следующий go() не должен счесть, что пришёл
    p.away = true;
    return done;
  }
  act(id: PersonId, act: Act, sec?: number) {
    const p = this.p(id);
    p.gesture(act, sec);
    this.dress(p);
    if (act === 'talk' || act === 'angry' || act === 'sing' || act === 'toast') {
      this.speaker = p;
      this.speak = sec ?? 4;
    }
  }
  mood(id: PersonId, m: Mood) {
    this.p(id).feel(m);
  }
  hold(id: PersonId, o: THREE.Object3D | null) {
    const p = this.p(id);
    this.props.delete(id);
    p.hold(o);
  }
  /** Реквизит жеста появляется и пропадает вместе с ним; чужой предмет в руке не трогаем. */
  private dress(p: Person) {
    const mine = this.props.get(p.id),
      want = PROP[p.act];
    if (mine?.userData.kind === want) return;
    if (mine) {
      p.hold(null);
      this.props.delete(p.id);
    }
    if (!want || p.held) return;
    const o = prop(this.ctx, want);
    o.userData.kind = want;
    p.hold(o);
    this.props.set(p.id, o);
  }
  where = (id: PersonId) => (this.p(id).shown ? this.p(id).spot : null);
  head(id: PersonId) {
    return this.p(id).over(new THREE.Vector3());
  }
  party(on: boolean) {
    this.festive = on;
    for (const p of this.list) p.party(on);
  }
  body = (id: PersonId) => this.bodies.get(id)!;
  private seats() {
    for (let i = 0; i < 5; i++) {
      const s = SPOTS[('seat' + i) as SpotId],
        o = this.ctx.live.getObjectByName('chair' + i) ?? null,
        a = s.ry * RAD;
      this.chairs.push({ o, home: o ? o.position.clone() : TMP.clone(), k: 0, dir: [-Math.sin(a), -Math.cos(a)] });
    }
  }
  update(dt: number) {
    if (!this.chairs.length) this.seats();
    if (this.speak > 0) this.speak -= dt;
    else this.speaker = null;
    if (this.speaker) this.speaker.over(TMP);
    for (const p of this.list) {
      if (!p.shown) continue;
      // на общем фото все смотрят в объектив
      if (p.spot?.startsWith('photo') && this.ctx.rig.pose === 'photo') p.focus = this.ctx.camera.position;
      else p.focus = this.speaker && this.speaker !== p && Math.hypot(p.x - this.speaker.x, p.z - this.speaker.z) < 3.6 ? this.speaker.root.position : null;
      if (p.walking) this.avoid(p, dt);
      p.update(dt);
      this.dress(p);
    }
    this.part(dt);
    this.feelings(dt);
    // стул отъезжает, пока садятся и встают
    for (let i = 0; i < 5; i++) {
      const c = this.chairs[i];
      if (!c.o) continue;
      let near = 0;
      for (const p of this.list) if (p.shown && p.walking && Math.hypot(p.x - c.home.x, p.z - c.home.z) < 0.5 && (p.spot === 'seat' + i || p.v > 0)) near = 1;
      const k = damp(c.k, near, 9, dt);
      if (Math.abs(k - c.k) > 1e-4) {
        c.k = k;
        c.o.position.set(c.home.x + c.dir[0] * 0.24 * k, c.home.y, c.home.z + c.dir[1] * 0.24 * k);
        this.ctx.shadowsDirty();
      }
    }
  }
  /** Последний рубеж: тела не пересекаются, идущий сдвигается вбок. */
  private part(dt: number) {
    const L = this.list,
      k = 1 - Math.exp(-14 * dt);
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (!a.shown) continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j];
        if (!b.shown || (!a.walking && !b.walking)) continue;
        const A = a.root.position,
          B = b.root.position;
        let dx = B.x - A.x,
          dz = B.z - A.z,
          d = Math.hypot(dx, dz);
        if (d > 0.5) continue;
        if (d < 0.02) ((dx = 0.02), (dz = 0.01), (d = 0.0224));
        const both = a.walking && b.walking,
          f = ((0.5 - d) / d) * k * (both ? 0.5 : 1),
          px = dx * f,
          pz = dz * f;
        if (a.walking && free(A.x - px, A.z - pz)) a.shove(-px, -pz);
        if (b.walking && free(B.x + px, B.z + pz)) b.shove(px, pz);
      }
    }
  }
  /** Расходятся вправо; если идти вплотную за кем-то — сбавить шаг. */
  private avoid(p: Person, dt: number) {
    p.wait = Math.max(0, p.wait - dt * 0.25);
    const to = p.next;
    let block = false;
    const fx = Math.sin(p.root.rotation.y),
      fz = Math.cos(p.root.rotation.y);
    let dodge = 0,
      slow = 1;
    for (const o of this.list) {
      if (o === p || !o.shown) continue;
      const dx = o.x - p.x,
        dz = o.z - p.z,
        d = Math.hypot(dx, dz),
        ahead = (dx * fx + dz * fz) / (d || 1);
      // кто-то встал на дороге после того, как путь был выбран
      if (!o.walking && to && !p.lead && d < 1.1 && ahead > 0.3) {
        const L = Math.hypot(to[0] - p.x, to[1] - p.z) || 1,
          k = Math.max(0, Math.min(1, (dx * (to[0] - p.x) + dz * (to[1] - p.z)) / (L * L)));
        if (Math.hypot(dx - (to[0] - p.x) * k, dz - (to[1] - p.z) * k) < 0.34) block = true;
      }
      if (d > 0.95 || ahead < -0.1) continue;
      // встречные в узком месте: один пропускает другого
      if (o.walking && ahead > 0.25 && d < 0.8 && p.seed > o.seed && p.wait < 1.1) {
        p.wait += dt * 1.25;
        slow = 0.04;
      }
      const side = dx * fz - dz * fx, // >0: встречный слева по ходу
        same = o.walking && Math.sin(o.root.rotation.y) * fx + Math.cos(o.root.rotation.y) * fz > 0.6;
      if (same && ahead > 0.7) slow = Math.min(slow, Math.max(0.35, (d - 0.3) / 0.6));
      else dodge += (o.walking ? -1 : side >= 0 ? -1 : 1) * Math.min(0.3, (0.95 - d) * 0.55);
    }
    // не вышагивать в мебель
    if (dodge && !free(p.x + fz * dodge, p.z - fx * dodge)) dodge = free(p.x - fz * dodge, p.z + fx * dodge) ? -dodge : 0;
    p.dodge = Math.max(-0.32, Math.min(0.32, dodge));
    p.slow = slow;
    if (block && (p.retry -= dt) < 0) {
      p.retry = 0.6;
      const stand = this.list.filter(o => o !== p && o.shown && !o.walking).map(o => [o.x, o.z] as P2);
      p.detour(q => route([p.x, p.z], q, stand));
    }
  }
  /** Значки чувств: сердечки, пар из ушей. */
  private feelings(dt: number) {
    if ((this.hearts -= dt) > 0) return;
    this.hearts = 0.9;
    for (const p of this.list) {
      if (!p.shown) continue;
      if (p.mood === 'love') this.ctx.fx.burst('hearts', p.over(TMP), 2);
      else if (p.mood === 'angry') this.ctx.fx.burst('smoke', p.over(TMP), 2);
    }
  }
}
