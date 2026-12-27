// Один человек: ходьба без проскальзывания, посадка, жест и настроение, лицо, предмет в руке.
import * as THREE from 'three';
import { clamp, damp } from '../core/anim';
import type { Act, Ctx, Mood, PersonId, SpotId } from '../core/types';
import { figure, type Figure } from './figure';
import { FACE, J, MOUTHS, moodPose, N, gesture, idle, STYLE, arm, type Pose } from './poses';
import type { P2 } from './nav';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  Q1 = new THREE.Quaternion(),
  B = new THREE.Box3(),
  S3 = new THREE.Vector3();
/** Жесты одной правой рукой: предмет в ней остаётся виден. */
const HANDS: Partial<Record<Act, 1>> = { idle: 1 };
/** Жесты, которые адресованы людям, а не столешнице. */
const OPEN = new Set<Act>(['talk', 'phone', 'eat', 'drink', 'wave', 'laugh', 'shrug', 'angry', 'faint', 'dance', 'sing', 'hide', 'toast', 'carry']);
export class Person {
  readonly f: Figure;
  readonly root: THREE.Group;
  x = 0;
  z = 0;
  /** Куда смотрит на месте. */
  goal = 0;
  spot: SpotId | null = null;
  /** Точка, которую человек занял или к которой идёт. */
  claim: P2 = [99, 99];
  /** Обратная дорога от стула или стола. */
  exit: P2[] = [];
  sit = 0;
  act: Act = 'idle';
  mood: Mood = 'ok';
  shown = false;
  away = false;
  v = 0;
  /** Точка внимания: на говорящего смотрят все, кто свободен. */
  focus: THREE.Vector3 | null = null;
  onStep: (() => void) | null = null;
  held: THREE.Object3D | null = null;
  private big = false;
  private style;
  private left = Infinity;
  private since = 0;
  private to: Pose = new Float32Array(N);
  private cur: Pose = new Float32Array(N);
  private t: number;
  private way: P2[] = [];
  private done: (() => void) | null = null;
  private onEnd: (() => void) | null = null;
  private speed = 2;
  private phase = 0;
  private steps = 0;
  /** Сдвиг в сторону при встрече. */
  private ox = 0;
  private oz = 0;
  dodge = 0;
  slow = 1;
  /** Сколько уже уступает дорогу: терпение конечно, поход всегда завершится. */
  wait = 0;
  /** Точек в начале пути (выход из-за стола) и в конце (подход к месту): их не перестраивать. */
  lead = 0;
  retry = 0;
  tail = 0;
  private hip: number;
  private thigh: number;
  private shin: number;
  private blink = 2;
  private look = { up: 0, tilt: 0, eye: 1, r: 1, g: 1, b: 1, a: 0, cheek: 0.15 };
  private browY: number[];
  private eyeY = 1;
  private skirt: boolean;
  constructor(
    private ctx: Ctx,
    readonly id: PersonId,
    readonly seed: number,
  ) {
    this.f = figure(ctx, id);
    this.root = this.f.root;
    this.style = STYLE[id];
    const n = this.f.n;
    this.hip = n.body.position.y;
    this.thigh = Math.abs(n.shinL.position.y);
    this.shin = this.hip - this.thigh;
    this.skirt = this.f.has('skirt');
    this.t = seed * 7.31;
    n.head.rotation.order = 'YXZ';
    for (const k of ['armL', 'armR']) n[k].rotation.order = 'ZXY';
    for (const k of ['legL', 'legR']) n[k].rotation.order = 'ZXY';
    this.browY = [n.browL?.position.y ?? 0, n.browR?.position.y ?? 0];
    this.root.visible = false;
    this.wear('ok');
  }
  get walking() {
    return this.way.length > 0;
  }
  /** Поставить сразу. */
  place(at: P2, face: number, sit: number) {
    this.stop();
    [this.x, this.z] = at;
    this.goal = this.root.rotation.y = face;
    this.sit = sit;
    this.v = this.ox = this.oz = this.dodge = 0;
    this.pose(0);
    this.cur.set(this.to);
    this.apply();
  }
  private stop() {
    this.way = [];
    this.onEnd = null;
    const f = this.done;
    this.done = null;
    f?.();
  }
  /** Идти по точкам; прежний поход обрывается, его обещание выполняется. */
  walk(path: P2[], face: number, end: () => void): Promise<void> {
    this.stop();
    this.way = path;
    this.goal = face;
    let L = 0,
      a: P2 = [this.x, this.z];
    for (const p of path) {
      L += Math.hypot(p[0] - a[0], p[1] - a[1]);
      a = p;
    }
    if (L < 0.05) {
      this.way = [];
      end();
      return Promise.resolve();
    }
    this.speed = clamp(L / 2.4, 1.35, 2.5) * this.style.pace;
    this.onEnd = end;
    if (this.act !== 'carry') this.gesture('idle');
    return new Promise(ok => (this.done = ok));
  }
  /** Ближайшая точка пути. */
  get next(): P2 | undefined {
    return this.way[0];
  }
  /** Обойти того, кто встал на дороге: середина пути новая. */
  detour(find: (to: P2) => P2[]) {
    const cut = this.way.length - this.tail;
    if (cut < 1) return;
    this.way = [...find(this.way[cut - 1]), ...this.way.slice(cut)];
  }
  hurry(k: number) {
    this.speed *= k;
  }
  gesture(a: Act, sec?: number) {
    if (a !== this.act) this.since = 0;
    this.act = a;
    this.left = sec ?? Infinity;
  }
  /** Предмет в руке; крупный — двумя перед собой. */
  hold(o: THREE.Object3D | null) {
    if (this.held && this.held !== o) this.held.removeFromParent();
    this.held = o;
    if (!o) return;
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.updateMatrixWorld(true);
    B.setFromObject(o).getSize(S3);
    this.big = Math.max(S3.x, S3.z) > 0.23;
    (this.big ? this.f.chest : this.f.hand).add(o);
    o.position.y = this.big ? 0 : -Math.min(0.045, S3.y * 0.4);
    if (!this.big) o.position.z = 0.02;
  }
  feel(m: Mood) {
    if (m === this.mood) return;
    this.mood = m;
    this.wear(m);
  }
  private wear(m: Mood) {
    const n = this.f.n,
      w = FACE[m];
    for (const k of MOUTHS) if (n[k]) n[k].scale.setScalar(k === w.mouth ? w.size : 1e-4);
  }
  private pose(dt: number) {
    const o = this.to.fill(0),
      t = this.t,
      sit = this.sit > 0,
      st = this.style;
    if (this.v > 0.06) {
      const sick = this.mood === 'sick' || this.mood === 'sad',
        A = Math.min(this.skirt ? 0.4 : 0.52, 0.3 + this.v * 0.11),
        L = this.hip * 0.94,
        k = clamp(this.v / 0.9, 0, 1);
      // скорость стопы на опоре равна скорости тела
      this.phase += (this.v * dt) / (L * A);
      const p = this.phase,
        a = Math.sin(p),
        b = Math.cos(p),
        sw = (0.62 + st.live * 0.1) * k;
      arm(o, 0, -a * sw, st.out, 0.42 - a * 0.25, 0.2);
      arm(o, 1, a * sw, st.out, 0.42 + a * 0.25, 0.2);
      if (st.idle === 'case') arm(o, 0, -a * 0.12, 0.12, 0.06, 0);
      if (st.idle === 'straps') arm(o, 1, 0.42, 0.1, 2.05, 0.1);
      if (st.idle === 'back') (arm(o, 0, -0.45, 0.16, 0.95, 1.35), arm(o, 1, -0.45, 0.16, 0.95, 1.35));
      o[J.hL] = a * A * k;
      o[J.hR] = -a * A * k;
      o[J.kL] = 0.1 + Math.max(0, Math.cos(p + 0.35)) ** 1.4 * 1.05 * k;
      o[J.kR] = 0.1 + Math.max(0, -Math.cos(p + 0.35)) ** 1.4 * 1.05 * k;
      o[J.y] = -L * (1 - Math.cos(a * A)) * 0.75 - 0.004;
      o[J.lean] = st.lean + 0.03 + this.v * 0.02 + (sick ? 0.12 : 0);
      o[J.twist] = a * 0.12 * k;
      o[J.side] = b * 0.035 * k * (0.6 + st.live * 0.5);
      o[J.nod] = st.nod - 0.03 + (sick ? 0.22 : 0);
      o[J.turn] = a * 0.05;
      if (this.act === 'carry') gesture(o, 'carry', t, this.since, this.seed, false);
      this.carryArms(o);
      const n = Math.floor(p / Math.PI);
      if (n !== this.steps) {
        this.steps = n;
        this.onStep?.();
      }
      return;
    }
    idle(o, st, t, this.seed, sit);
    if (sit) {
      const seat = this.sit + 0.075;
      o[J.y] = seat - this.hip;
      o[J.st] = this.skirt ? 0.02 : 0.1;
      // бёдра чуть вниз, чтобы ступни доставали до пола
      const h = clamp(Math.acos(clamp((seat - this.shin) / this.thigh, -0.2, 1)) + 0.16, 0.9, 1.5);
      o[J.hL] = o[J.hR] = h;
      o[J.kL] = h + Math.sin(t * 0.7 + this.seed) * 0.05;
      o[J.kR] = h - 0.08;
    }
    const busy = !HANDS[this.act];
    gesture(o, this.act, t, this.since, this.seed, sit);
    moodPose(o, this.mood, t, busy || !!this.held, sit);
    if (!busy) this.carryArms(o);
    if (o[J.z] > 0) {
      // присед: стопа стоит ровно, таз опускается на вертикальных голенях
      const h = Math.acos(clamp(1 + o[J.y] / this.thigh, 0, 1));
      o[J.hL] = o[J.kL] = h;
      o[J.hR] = o[J.kR] = h * 0.96;
      o[J.z] = -Math.sin(h) * this.thigh * 0.7;
      o[J.st] = 0.14;
    }
    if (this.focus && !o[J.fall] && (this.act === 'idle' || this.act === 'eat' || this.act === 'drink' || this.act === 'wave' || this.act === 'toast' || this.act === 'carry')) {
      const yaw = wrap(Math.atan2(this.focus.x - this.x, this.focus.z - this.z) - this.root.rotation.y);
      o[J.turn] = clamp(yaw, -1.05, 1.05);
      if (!sit) o[J.twist] += clamp(yaw - o[J.turn], -0.35, 0.35);
      o[J.nod] = this.act === 'idle' ? 0 : o[J.nod];
    }
  }
  /** Стоящий спиной к зрителю разворачивается вполоборота, когда чувствует или говорит: иначе лица не видно. */
  private facing() {
    const g = wrap(this.goal);
    if (this.sit || Math.abs(g) < 1.7) return g;
    return this.mood !== 'ok' || OPEN.has(this.act) ? (this.x < -0.2 ? 0.62 : -0.62) : g;
  }
  /** Отодвинуть плечом: вызывается при сближении вплотную. */
  shove(x: number, z: number) {
    this.ox = clamp(this.ox + x, -0.5, 0.5);
    this.oz = clamp(this.oz + z, -0.5, 0.5);
    this.root.position.x = this.x + this.ox;
    this.root.position.z = this.z + this.oz;
  }
  private carryArms(o: Pose) {
    if (!this.held) return;
    if (this.big) (arm(o, 0, 0.78, 0.04, 0.85, 0.2), arm(o, 1, 0.78, 0.04, 0.85, 0.2));
    else arm(o, 1, 0.5, 0.1, 1.12, 0.2);
  }
  update(dt: number) {
    this.t += dt;
    this.since += dt;
    if (this.left !== Infinity && (this.left -= dt) <= 0) this.gesture('idle');
    this.move(dt);
    this.pose(dt);
    const c = this.cur,
      o = this.to,
      fast = this.v > 0.06 ? 22 : this.act === 'dance' || this.act === 'laugh' ? 18 : 10;
    for (let i = 0; i < N; i++) c[i] = damp(c[i], o[i], i === J.turn || i === J.nod ? 6 : i === J.fall ? 4.6 : fast, dt);
    this.face(dt);
    this.apply();
  }
  private move(dt: number) {
    if (this.way.length) {
      let rest = 0,
        x = this.x,
        z = this.z;
      for (const p of this.way) {
        rest += Math.hypot(p[0] - x, p[1] - z);
        [x, z] = p;
      }
      this.v = damp(this.v, Math.min(this.speed * this.slow, 0.45 + rest * 3), 8, dt);
      let step = this.v * dt,
        face = this.root.rotation.y;
      while (step > 0 && this.way.length) {
        const p = this.way[0],
          dx = p[0] - this.x,
          dz = p[1] - this.z,
          d = Math.hypot(dx, dz);
        if (d > 0.02) face = Math.atan2(dx, dz);
        if (d <= step) {
          [this.x, this.z] = p;
          step -= d;
          this.way.shift();
          if (this.lead > 0) this.lead--;
        } else {
          this.x += (dx / d) * step;
          this.z += (dz / d) * step;
          step = 0;
        }
      }
      const r = this.root.rotation;
      r.y += wrap(face - r.y) * Math.min(1, dt * 9);
      const k = 1 - Math.exp(-5 * dt);
      this.ox += (Math.cos(face) * this.dodge - this.ox) * k;
      this.oz += (-Math.sin(face) * this.dodge - this.oz) * k;
      this.ctx.shadowsDirty();
      if (!this.way.length) {
        const e = this.onEnd,
          f = this.done;
        this.onEnd = this.done = null;
        e?.();
        f?.();
      }
      return;
    }
    this.v = damp(this.v, 0, 14, dt);
    this.ox = damp(this.ox, 0, 5, dt);
    this.oz = damp(this.oz, 0, 5, dt);
    const r = this.root.rotation;
    r.y += wrap(this.facing() - r.y) * Math.min(1, dt * 7);
  }
  private face(dt: number) {
    const n = this.f.n,
      w = FACE[this.mood],
      l = this.look,
      k = 1 - Math.exp(-7 * dt),
      faint = this.act === 'faint' && this.since > 0.6;
    l.up += (w.up - l.up) * k;
    l.tilt += (w.tilt - l.tilt) * k;
    l.eye += (w.eye - l.eye) * k;
    l.r += (w.tint[0] - l.r) * k;
    l.g += (w.tint[1] - l.g) * k;
    l.b += (w.tint[2] - l.b) * k;
    l.a += (w.tint[3] - l.a) * k * 0.6;
    l.cheek += (w.cheek - l.cheek) * k;
    this.f.u.uTint.value.set(l.r, l.g, l.b, l.a);
    this.f.u.uCheek.value = l.cheek;
    if ((this.blink -= dt) < 0) this.blink = 1.6 + ((this.t * 7.7) % 3);
    const shut = faint || this.act === 'laugh' || this.act === 'sing' || this.blink < 0.12 ? 0.1 : 1,
      talk = this.act === 'talk' || this.act === 'phone' || this.act === 'sing' || this.act === 'angry';
    this.eyeY = damp(this.eyeY, shut, 40, dt);
    for (let i = 0; i < 2; i++) {
      const e = i ? n.eyeR : n.eyeL,
        b = i ? n.browR : n.browL;
      e?.scale.set(l.eye, l.eye * this.eyeY, 1);
      if (b) {
        b.position.y = this.browY[i] + l.up + (talk ? Math.sin(this.t * 3.1) * 0.004 : 0);
        b.rotation.z = (i ? -1 : 1) * l.tilt;
      }
    }
    const base = n[w.mouth],
      oh = n.mOh;
    if (!base || !oh || w.mouth === 'mOh') {
      if (oh && w.mouth === 'mOh') oh.scale.set(w.size, w.size * (talk ? 0.75 + Math.sin(this.t * 19) * 0.3 : 1), 1);
      return;
    }
    const open = talk ? Math.max(0, Math.sin(this.t * 17 + this.seed) * 0.6 + Math.sin(this.t * 6.7) * 0.55) : this.act === 'eat' ? Math.max(0, Math.sin(this.t * 9)) * 0.45 : faint ? 0.6 : 0;
    if (open > 0.18) {
      base.scale.setScalar(1e-4);
      oh.scale.set(0.95, 0.35 + open * 0.75, 1);
    } else {
      base.scale.setScalar(this.act === 'laugh' && w.mouth === 'mOk' ? 1e-4 : w.size);
      oh.scale.setScalar(1e-4);
      if (n.mGrin && w.mouth === 'mOk') n.mGrin.scale.setScalar(this.act === 'laugh' ? 1.2 : 1e-4);
    }
  }
  private apply() {
    const c = this.cur,
      n = this.f.n,
      y = this.hip + c[J.y];
    this.root.position.set(this.x + this.ox, 0, this.z + this.oz);
    // обморок: ложится навзничь, спина на полу
    this.f.inner.rotation.x = -1.5 * c[J.fall];
    this.f.inner.position.y = 0.13 * c[J.fall];
    n.body.position.y = y;
    n.legL.position.y = n.legR.position.y = y;
    n.body.position.z = n.legL.position.z = n.legR.position.z = c[J.z];
    n.body.rotation.set(c[J.lean], c[J.twist], c[J.side]);
    n.head.rotation.set(c[J.nod] - c[J.lean] * 0.6, c[J.turn], c[J.tip] - c[J.side] * 0.5);
    n.armL.rotation.set(-c[J.aL], -c[J.tL], c[J.oL]);
    n.armR.rotation.set(-c[J.aR], c[J.tR], -c[J.oR]);
    n.foreL.rotation.x = -c[J.eL];
    n.foreR.rotation.x = -c[J.eR];
    n.legL.rotation.set(-c[J.hL], 0, c[J.st]);
    n.legR.rotation.set(-c[J.hR], 0, -c[J.st]);
    n.shinL.rotation.x = c[J.kL];
    n.shinR.rotation.x = c[J.kR];
    if (this.skirt) {
      const k = n.skirt;
      k.position.y = y + 0.01;
      k.position.z = c[J.z];
      k.rotation.x = -(c[J.hL] + c[J.hR]) / 2;
      // подол расходится за шагом
      k.scale.z = 1 + Math.min(0.5, Math.abs(c[J.hL] - c[J.hR]) * 0.55);
    }
    if (n.case) n.case.rotation.x = c[J.aL] + c[J.eL] - c[J.lean];
    if (this.held && !this.big) {
      // предмет в кисти держится ровно, как бы ни повернулась рука
      Q1.copy(n.body.quaternion).multiply(n.armR.quaternion).multiply(n.foreR.quaternion);
      this.f.hand.quaternion.copy(Q1).invert();
    }
  }
  party(on: boolean) {
    this.f.n.party.scale.setScalar(on ? 1 : 1e-4);
    this.f.n.tinsel.scale.setScalar(on ? 1 : 1e-4);
  }
  /** Точка над макушкой. */
  over(o: THREE.Vector3) {
    const h = this.f.n.head.position.y + this.f.top + this.hip + this.cur[J.y];
    return this.cur[J.fall] > 0.5
      ? o.set(this.x - Math.sin(this.root.rotation.y) * 1.2, 0.6, this.z - Math.cos(this.root.rotation.y) * 1.2)
      : o.set(this.x + this.ox, h + 0.08, this.z + this.oz);
  }
}
