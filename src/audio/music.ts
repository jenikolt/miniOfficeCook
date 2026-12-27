// Музыкант: играет партитуру по часам AudioContext с запасом вперёд, поэтому редкие кадры ритму не мешают.
import { rng } from '../core/anim';
import type { Bank } from './bank';
import type { Engine } from './engine';
import { DRUMS, INST, keyOf, nearest, type InstName } from './instruments';
import { SONGS, type Hit, type Song, type TrackName } from './tunes';
/** На сколько вперёд расставлены ноты, с. Больше самого редкого кадра (12 к/с) с большим запасом. */
const AHEAD = 0.5;
interface Playing {
  s: AudioBufferSourceNode;
  g: GainNode;
}
class Track {
  readonly out: GainNode;
  private lp: BiquadFilterNode | null = null;
  readonly live = new Set<Playing>();
  private queue: Hit[] = [];
  private t0 = 0;
  private bar = 0;
  private head = 0;
  key = 0;
  /** Когда убрать совсем; 0 — играет. */
  end = 0;
  private r = rng((Math.random() * 1e9) | 0);
  constructor(
    private e: Engine,
    private song: Song,
  ) {
    const { ac } = e;
    this.out = ac.createGain();
    this.out.gain.setValueAtTime(0, ac.currentTime);
    this.out.gain.setTargetAtTime(song.g, ac.currentTime, 0.5);
    if (song.lp) {
      this.lp = ac.createBiquadFilter();
      this.lp.type = 'lowpass';
      this.lp.frequency.value = song.lp;
      this.lp.Q.value = 0.9;
      this.out.connect(this.lp).connect(e.music);
    } else this.out.connect(e.music);
    this.t0 = ac.currentTime + 0.12;
  }
  update(bank: Bank, dawn: number) {
    const { ac } = this.e,
      now = ac.currentTime,
      { song } = this,
      spb = 60 / song.bpm,
      len = song.beats * spb;
    if (this.end) return;
    for (let guard = 0; guard < 4; guard++) {
      while (this.head < this.queue.length) {
        const h = this.queue[this.head],
          at = this.t0 + h.at * spb;
        if (at > now + AHEAD) return;
        // кадр завис дольше запаса: сдвигаем такт, а не играем всё разом
        if (at < now - 0.03) this.t0 += now + 0.05 - at;
        this.note(bank, h, Math.max(now, this.t0 + h.at * spb), spb);
        this.head++;
      }
      if (this.bar) {
        if (this.t0 + len > now + AHEAD) return;
        this.t0 += len;
      }
      const b = song.bar(this.bar++, this.r, dawn);
      this.key = b.key;
      this.queue = b.hits.sort((p, q) => p.at - q.at);
      this.head = 0;
    }
  }
  private note(bank: Bank, h: Hit, at: number, spb: number) {
    const { ac } = this.e,
      base = nearest(h.i, h.n),
      buf = bank.bed(ac, keyOf(h.i, base));
    if (!buf || h.g < 0.01) return;
    const s = ac.createBufferSource(),
      g = ac.createGain(),
      p: Playing = { s, g },
      drum = DRUMS.has(h.i),
      rate = drum ? 0.98 + 0.04 * this.r() : 2 ** ((h.n - base) / 12);
    s.buffer = buf;
    s.playbackRate.value = rate;
    g.gain.setValueAtTime(h.g, at);
    s.connect(g).connect(this.out);
    s.start(at);
    if (!drum) {
      const off = at + h.len * spb;
      if (off < at + buf.duration / rate) {
        g.gain.setTargetAtTime(0, off, 0.06);
        s.stop(off + 0.42);
      }
    }
    this.live.add(p);
    s.onended = () => {
      this.live.delete(p);
      s.disconnect();
      g.disconnect();
    };
  }
  stop(tau: number) {
    const now = this.e.ac.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, tau);
    this.end = now + tau * 6;
  }
  free() {
    for (const p of this.live) p.s.stop();
    this.out.disconnect();
    this.lp?.disconnect();
  }
}
export class Music {
  name: TrackName | null = null;
  private song: Song | null = null;
  private track: Track | null = null;
  private tails: Track[] = [];
  private need: string[] = [];
  set(n: TrackName | null) {
    if (n === this.name) return;
    this.name = n;
    if (this.track) {
      this.track.stop(0.4);
      this.tails.push(this.track);
      this.track = null;
    }
    this.song = n ? (SONGS[n]?.() ?? null) : null;
    this.need = this.song ? this.song.need.flatMap((i: InstName) => INST[i].notes.map(q => keyOf(i, q))) : [];
  }
  /** Тональность, в полутонах от до: под неё звенит чистота. */
  get key() {
    return this.track?.key ?? 0;
  }
  get playing() {
    return (this.track?.live.size ?? 0) + this.tails.reduce((n, t) => n + t.live.size, 0);
  }
  update(e: Engine, bank: Bank, dawn: number) {
    const now = e.ac.currentTime;
    for (let i = this.tails.length - 1; i >= 0; i--)
      if (now >= this.tails[i].end) {
        this.tails[i].free();
        this.tails.splice(i, 1);
      }
    if (!this.song) return;
    if (!this.track) {
      if (!bank.ready(this.need)) return;
      this.track = new Track(e, this.song);
    }
    this.track.update(bank, dawn);
  }
}
