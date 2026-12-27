// Непрерывные звуки: какие петли, где стоят, как меняются от силы k.
import type { Ctx, LoopName } from '../core/types';
import { AT, FRIDGE } from '../core/layout';
import type { Bank } from './bank';
import type { BedName } from './beds';
import { Glide, Spot, at3, clamp, hear, type Bus, type Engine, type Heard } from './engine';
interface P3 {
  x: number;
  y: number;
  z: number;
}
/** Что сейчас делать петле: уровни слоёв, скорость, срез. */
interface Mix {
  g: [number, number];
  rate: number;
  lp: number;
}
interface LoopDef {
  beds: BedName[];
  bus: Bus;
  /** null — вокруг нас. */
  pos: P3 | null;
  /** Скорость отклика, с. */
  tau: number;
  mix(k: number, m: Mix): void;
}
const plain = (from: number, to: number) => (k: number, m: Mix) => {
  m.g[0] = k;
  m.rate = from + (to - from) * k;
  m.lp = 17000;
};
export const LOOPS: Record<LoopName, LoopDef> = {
  office: {
    beds: ['air', 'desks'],
    bus: 'far',
    pos: { x: -5.2, y: 1, z: -0.3 },
    tau: 0.6,
    mix(k, m) {
      m.g[0] = k;
      m.g[1] = k ** 1.5;
      m.rate = 1;
      m.lp = 17000;
    },
  },
  fridge: {
    beds: ['fridge'],
    bus: 'room',
    pos: { x: (FRIDGE.left[0] + FRIDGE.right[0]) / 2, y: 0.6, z: FRIDGE.left[2] },
    tau: 0.5,
    mix: plain(0.96, 1),
  },
  micro: { beds: ['micro'], bus: 'room', pos: at3(AT.micro), tau: 0.08, mix: plain(0.9, 1) },
  // мотор раскручивается вместе с силой
  coffee: { beds: ['coffee'], bus: 'room', pos: at3(AT.coffee), tau: 0.14, mix: plain(0.72, 1) },
  water: {
    beds: ['tap'],
    bus: 'room',
    pos: at3(AT.sink),
    tau: 0.07,
    mix(k, m) {
      m.g[0] = k;
      m.rate = 0.9 + 0.12 * k;
      m.lp = 2600 + 14000 * k;
    },
  },
  silence: {
    beds: ['hush', 'ticks'],
    bus: 'room',
    pos: null,
    tau: 1,
    mix(k, m) {
      m.g[0] = m.g[1] = k;
      m.rate = 1;
      m.lp = 17000;
    },
  },
  // под пальцем: быстрее трём — выше и ярче
  scrub: {
    beds: ['scrub'],
    bus: 'room',
    pos: null,
    tau: 0.05,
    mix(k, m) {
      m.g[0] = k ** 0.7;
      m.rate = 0.78 + 0.4 * k;
      m.lp = 3200 + 12000 * k;
    },
  },
  mop: {
    beds: ['mopping'],
    bus: 'room',
    pos: null,
    tau: 0.07,
    mix(k, m) {
      m.g[0] = k ** 0.7;
      m.rate = 0.8 + 0.35 * k;
      m.lp = 2600 + 12000 * k;
    },
  },
  party: { beds: ['party'], bus: 'far', pos: null, tau: 0.6, mix: plain(1, 1) },
};
/** Одна петля. Источники живут, только пока слышны. */
class Loop {
  k = 0;
  private spot: Spot | null = null;
  private src: { s: AudioBufferSourceNode; g: GainNode; level: Glide; rate: Glide }[] = [];
  private idle = 0;
  constructor(readonly def: LoopDef) {}
  update(e: Engine, bank: Bank, ctx: Ctx, dt: number, m: Mix, w: Heard) {
    const { def } = this,
      now = e.ac.currentTime,
      k = clamp(this.k, 0, 1);
    if (k <= 0.001 && !this.spot) return;
    if (k > 0.001) {
      this.idle = 0;
      if (!this.spot && !this.start(e, bank)) return;
    } else if ((this.idle += dt) > def.tau * 5 + 0.1) return this.stop(e);
    m.g[0] = m.g[1] = 0;
    def.mix(k, m);
    w.gain = 1;
    w.pan = 0;
    w.lp = 17000;
    if (def.pos) hear(ctx.camera, def.pos.x, def.pos.y, def.pos.z, w);
    const s = this.spot!;
    s.gain.to(w.gain, now, 0.08);
    s.pan.to(w.pan, now, 0.08);
    s.lp.to(Math.min(w.lp, m.lp), now, 0.08);
    for (let i = 0; i < this.src.length; i++) {
      this.src[i].level.to(m.g[i], now, def.tau);
      this.src[i].rate.to(m.rate, now, def.tau);
    }
  }
  private start(e: Engine, bank: Bank) {
    const { ac } = e,
      now = ac.currentTime,
      bufs = this.def.beds.map(b => bank.bed(ac, b));
    if (bufs.some(b => !b)) return false;
    this.spot = new Spot(ac, e.bus[this.def.bus]);
    for (const b of bufs) {
      const s = ac.createBufferSource(),
        g = ac.createGain(),
        level = new Glide(g.gain),
        rate = new Glide(s.playbackRate);
      s.buffer = b;
      s.loop = true;
      level.to(0, now, 0);
      s.connect(g).connect(this.spot.in);
      s.start(now, Math.random() * b!.duration);
      this.src.push({ s, g, level, rate });
    }
    e.held += bufs.length;
    return true;
  }
  /** Убрать с коротким спадом, узлы отсоединить. */
  stop(e: Engine) {
    if (!this.spot) return;
    const now = e.ac.currentTime,
      spot = this.spot;
    e.held -= this.src.length;
    this.src.forEach((q, i) => {
      q.g.gain.setTargetAtTime(0, now, 0.015);
      q.s.stop(now + 0.1);
      q.s.onended = () => {
        q.s.disconnect();
        q.g.disconnect();
        if (!i) spot.free();
      };
    });
    this.src = [];
    this.spot = null;
  }
  get on() {
    return !!this.spot;
  }
}
export class Loops {
  private all = {} as Record<LoopName, Loop>;
  private list: Loop[] = [];
  private m: Mix = { g: [0, 0], rate: 1, lp: 17000 };
  private w: Heard = { gain: 1, pan: 0, lp: 17000 };
  constructor() {
    for (const n in LOOPS) this.list.push((this.all[n as LoopName] = new Loop(LOOPS[n as LoopName])));
  }
  set(n: LoopName, k: number) {
    const l = this.all[n];
    if (!l) return;
    l.k = Number.isFinite(k) ? k : 0;
  }
  k(n: LoopName) {
    return this.all[n].k;
  }
  update(e: Engine, bank: Bank, ctx: Ctx, dt: number) {
    for (const l of this.list) l.update(e, bank, ctx, dt, this.m, this.w);
  }
}
