// Звук игры целиком: реализация ctx.audio.
import type { AudioApi, Ctx, LoopName, Mood, PersonId, SoundName } from '../core/types';
import { Bank, SHOTS } from './bank';
import { Engine } from './engine';
import { Loops } from './loops';
import { Music } from './music';
import { Speaker } from './speaker';
import { db } from './dsp';
interface P3 {
  x: number;
  y: number;
  z: number;
}
type Opts = { pos?: P3; gain?: number; rate?: number };
/** Интерфейс и награды звучат без отзвука кухни, если место не указано. */
const DRY = new Set<string>([
  'click',
  'open',
  'back',
  'good',
  'bad',
  'tada',
  'stamp',
  'paper',
  'pen',
  'sparkle',
  'whoosh',
  'rewind',
  'heartbeat',
  'pop',
]);
/** Разброс скорости: музыкальные и сигнальные звуки не плывут. */
const STEADY = new Set<string>([
  'good',
  'bad',
  'tada',
  'open',
  'back',
  'microBeep',
  'microDing',
  'phone',
  'alarm',
  'sparkle',
  'clock',
  'heartbeat',
  'unclog',
  'jingle',
  'printer',
]);
/** Не чаще, с: одинаковые звуки в один миг сливаются в один. */
const GAP: Record<string, number> = {
  alarm: 1.2,
  phone: 1.4,
  boom: 0.4,
  tada: 1,
  crowd: 0.8,
  laugh: 0.25,
  gasp: 0.3,
  step: 0.07,
  wipe: 0.12,
  sparkle: 0.06,
  unclog: 1,
  coffeeGrind: 0.8,
  milkHiss: 0.6,
  coffeePour: 0.6,
};
/** Награды подряд идут вверх по пентатонике, полутона. */
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16];
const span = (a: number, b: number) => a + Math.random() * (b - a);
export class Sound implements AudioApi {
  readonly bank: Bank;
  readonly loops = new Loops();
  readonly score = new Music();
  readonly speaker = new Speaker();
  private engine: Engine | null = null;
  private live: AudioContext | null = null;
  private muted = false;
  private vol = { all: 1, music: 0.7 };
  private time = 0;
  /** Сколько ещё дать громкости угаснуть, прежде чем остановить контекст. */
  private fade = 0;
  private asked = -9e3;
  private at = new Map<string, number>();
  private rung = 0;
  /** Отложенный шелест камеры: уступает, если игра озвучила переход сама. */
  private swish = 0;
  constructor(private ctx: Ctx) {
    this.bank = new Bank(ctx.quality.mobile ? 2 : 9);
    ctx.events.on('pose', e => {
      if (e.from !== e.to) this.swish = 0.06;
    });
    ctx.events.on('ui', e => {
      if (e.kind === 'click') this.play('click');
    });
  }
  // ——— ctx.audio
  unlock() {
    // в проверках звука нет совсем
    if (this.ctx.qa) return;
    if (!this.engine) {
      const A = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!A) return;
      // «ambient»: не прерывает музыку игрока и слушается бокового выключателя телефона
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session)
        try {
          session.type = 'ambient';
        } catch {
          /* старый Safari */
        }
      try {
        this.live = new A({ latencyHint: 'interactive' });
        this.attach(this.live);
      } catch (e) {
        console.warn('Звук недоступен', e);
        this.engine = null;
        this.live = null;
        return;
      }
      document.addEventListener('visibilitychange', () => this.sync());
      // после звонка или сна контекст оживает только по касанию
      for (const n of ['pointerup', 'keydown'] as const) addEventListener(n, () => this.sync(), { passive: true });
    }
    this.sync();
  }
  /** Подключить контекст; для проверки — офлайновый. */
  attach(ac: BaseAudioContext) {
    const { mobile } = this.ctx.quality;
    this.engine = new Engine(ac, this.ctx.camera, mobile ? 16 : 24, mobile);
    this.engine.volume('all', this.vol.all);
    this.engine.volume('music', this.vol.music);
    this.engine.open(!this.muted);
  }
  /** Контекст работает, только когда вкладка видна и звук включён. */
  private sync() {
    const ac = this.live;
    if (!ac) return;
    const want = !document.hidden && (!this.muted || this.fade > 0);
    if (want && ac.state !== 'running') {
      this.asked = performance.now();
      ac.resume().catch(() => {});
    } else if (!want && ac.state === 'running') ac.suspend().catch(() => {});
  }
  /** Слышно ли сейчас: иначе звуки не копим. */
  private get awake() {
    if (!this.engine || this.muted) return false;
    const ac = this.live;
    return !ac || ac.state === 'running' || (!document.hidden && performance.now() - this.asked < 500);
  }
  mute(on: boolean) {
    if (on === this.muted) return;
    this.muted = on;
    this.fade = on ? 0.15 : 0;
    this.sync();
    this.engine?.open(!on);
  }
  volume(kind: 'all' | 'music', v: number) {
    if (!Number.isFinite(v)) return;
    this.vol[kind] = v;
    this.engine?.volume(kind, v);
  }
  play(n: SoundName, o: Opts = {}) {
    if (!SHOTS[n]) return;
    const { gain = 1, pos = null } = o,
      since = this.time - (this.at.get(n) ?? -9);
    let rate = o.rate ?? 1;
    if (since < (GAP[n] ?? 0.03)) return;
    if (n === 'sparkle') {
      // чистота за чистотой: каждая следующая на ступеньку выше, в тональности вальса
      this.rung = since < 4 ? Math.min(LADDER.length - 1, this.rung + 1) : 0;
      const key = ((this.score.key + 5) % 12) - 5;
      rate *= 2 ** ((LADDER[this.rung] + key) / 12);
    }
    this.at.set(n, this.time);
    if (!this.awake || !(gain > 0) || !(rate > 0)) return;
    const e = this.engine!,
      b = this.bank.shot(e.ac, n),
      wide = STEADY.has(n) ? 0 : 0.045;
    if (!b) return;
    e.shot(b, {
      bus: DRY.has(n) && !pos ? 'ui' : 'room',
      pos,
      gain: Math.min(4, gain) * db(span(-1.2, 0.5)),
      rate: Math.min(4, Math.max(0.25, rate * span(1 - wide, 1 + wide))),
    });
  }
  loop(n: LoopName, k: number) {
    this.loops.set(n, k);
  }
  voice(who: PersonId, text: string, mood: Mood = 'ok') {
    if (!this.awake) return;
    let pos: P3 | null = null;
    // себя слышим посередине, остальных — оттуда, где стоят
    if (who !== 'you')
      try {
        const h = this.ctx.entities?.people?.head(who);
        if (h && Number.isFinite(h.x + h.y + h.z)) pos = { x: h.x, y: h.y, z: h.z };
      } catch {
        /* человека нет на сцене */
      }
    this.speaker.say(this.engine!, who, text, mood, pos);
  }
  music(track: 'lunch' | 'clean' | 'party' | null) {
    this.score.set(track);
  }
  // ——— каждый кадр
  update(dt: number) {
    this.time += dt;
    if (this.ctx.qa && !this.engine) return;
    const e = this.engine;
    // печём звуки понемногу; в покое кадры редкие — времени больше
    if (this.bank.left) this.bank.work(dt > 0.03 ? 5 : 2);
    if (!e) return;
    if (this.fade > 0 && (this.fade -= dt) <= 0) this.sync();
    if (!this.awake) {
      this.swish = 0;
      return;
    }
    if (this.swish > 0 && (this.swish -= dt) <= 0 && this.time - (this.at.get('whoosh') ?? -9) > 0.3) this.play('whoosh', { gain: 0.45 });
    this.loops.update(e, this.bank, this.ctx, dt);
    this.speaker.update(e);
    e.duck(Math.min(1, this.loops.k('coffee')), this.speaker.busy);
    this.score.update(e, this.bank, this.ctx.env.dawn);
  }
}
