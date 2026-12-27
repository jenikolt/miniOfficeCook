// Партитуры: обед — ленивый офисный шейк с хитрецой, уборка — вальс, который собирается по мере чистоты, вечер — диско за стеной.
// Такты сочиняются по одному: тема и гармония написаны, форма, украшения и подголоски каждый раз новые.
import type { InstName } from './instruments';
type Rnd = () => number;
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** «Eb5» → 75. */
export const midi = (s: string) => {
  const m = /^([A-G])([b#]?)(\d)$/.exec(s)!;
  return NOTE[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) + 12 * (+m[3] + 1);
};
/** Нота: доля внутри такта, длина в долях, сила; вальс умножает силу на слой чистоты. */
export interface Hit {
  i: InstName;
  at: number;
  n: number;
  len: number;
  g: number;
  /** Порог чистоты, с которого инструмент вступает. */
  from?: number;
}
export interface Q {
  at: number;
  len: number;
  n: number;
}
/** «A4:2 r C5» → ноты такта. */
export const line = (b: string): Q[] => {
  let at = 0;
  return b.split(' ').flatMap(x => {
    const [n, l] = x.split(':'),
      len = l ? +l : 1,
      from = at;
    at += len;
    return n === 'r' ? [] : [{ at: from, len, n: midi(n) }];
  });
};
const tune = (s: string) => s.split('|').map(line);
const chords = (o: Record<string, string>) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split(' ').map(midi)])) as Record<string, number[]>;
const CH = chords({
  // бас и середина
  Am7: 'A1 G3 C4 E4',
  D9: 'D2 F#3 C4 E4',
  Fj: 'F2 A3 C4 E4',
  E7: 'E2 G#3 B3 D4',
  Dm7: 'D2 F3 A3 C4',
  G13: 'G1 F3 B3 E4',
  Cj: 'C2 E3 G3 B3',
  A7: 'A1 G3 C#4 E4',
  C: 'C2 G3 C4 E4',
  Em: 'E2 G3 B3 E4',
  F: 'F2 A3 C4 F4',
  Am: 'A1 A3 C4 E4',
  G7: 'G1 G3 B3 F4',
  G: 'G1 G3 B3 D4',
  C7: 'C2 G3 Bb3 E4',
  Fm6: 'F2 Ab3 C4 D4',
  Dm: 'D2 A3 D4 F4',
  Bb: 'Bb1 Bb3 D4 F4',
  Gm: 'G1 Bb3 D4 G4',
});
export interface Section {
  ch: string[];
  tune: Q[][];
}
const sec = (ch: string, t: string): Section => ({ ch: ch.split(' '), tune: tune(t) });
export const LUNCH: Record<'A' | 'B' | 'G', Section> = {
  A: sec(
    'Am7 D9 Am7 D9 Fj E7 Am7 E7',
    'r:.5 A4:.5 C5:.5 D5:.5 Eb5:.5 D5:.5 C5:.5 A4:.5|r F#4:.5 A4:.5 C5 A4|r:.5 A4:.5 C5:.5 D5:.5 E5 G5:.5 E5:.5|D5:1.5 C5:.5 A4 r|' +
      'r:.5 C5:.5 E5:.5 F5:.5 E5 C5|B4 G#4:.5 B4:.5 D5 B4|C5:.5 B4:.5 A4 r:2|r:2 E4:.5 G#4:.5 B4',
  ),
  B: sec(
    'Dm7 G13 Cj A7 Dm7 G13 E7 E7',
    'F5:1.5 E5:.5 D5 A4|B4:1.5 D5:.5 E5:2|E5 D5:.5 B4:.5 G4:2|r C#5 E5:.5 G5:.5 E5|F5 A5:.5 F5:.5 D5 C5|B4 D5 F5 E5|E5:.5 D5:.5 B4 G#4:2|r:2 B4:.5 C5:.5 C#5:.5 D5:.5',
  ),
  /** Просто идём за кофе: без темы, редкие реплики. */
  G: sec('Am7 D9 Am7 D9 Am7 D9 Am7 D9', 'r:4|r:4|r:4|r:4|r:4|r:4|r:4|r:4'),
};
/** Реплики вибрафона и кларнета в проходах без темы. */
const LICKS = tune(
  'r A4:.5 C5:.5 D5:.5 C5:.5 r|r:.5 E5:.5 D5:.5 C5:.5 A4 r|r:2 G4:.5 A4:.5 C5:.5 r:.5|r C5:.5 r:.5 Eb5:.5 D5:.5 r|A4:.5 r:1.5 E5:.5 G5:.5 A5:.5 r:.5',
);
export const WALTZ: Section = sec(
  'C Em F C Am Dm7 G7 G7 C E7 Am F Fm6 C G7 C F G Em Am Dm G7 C C7 F Fm6 Em A7 Dm7 G7 C C',
  'E5:2 G5|B4:2 D5|C5:2 A4|G4:3|C5:2 E5|F5:1.5 E5:.5 D5|D5:2 F5|B4:3|E5:2 G5|G#5:2 E5|A5:2 E5|C5:2 A4|Ab4 C5 D5|E5:2 C5|D5 B4 D5|C5:3|' +
    'A4 C5 F5|G5:2 D5|E5:2 B4|C5:3|D5 F5 A5|G5:2 F5|E5:3|r Bb4 C5|A4:2 C5|Ab4:2 C5|B4:2 E5|C#5 E5 G5|F5:2 D5|B4 D5 F5|E5:2 D5|C5:3',
);
export const DISCO: Section = sec(
  'Dm Bb F C7 Dm Bb Gm A7',
  'D5:1.5 F5:.5 E5 D5|D5:1.5 Bb4:.5 D5 F5|C5:1.5 A4:.5 C5 F5|E5:2 G5 E5|D5:1.5 F5:.5 A5 F5|F5:1.5 D5:.5 Bb4 D5|G5 Bb5 A5 G5|E5:1.5 C#5:.5 A4:2',
);
export type TrackName = 'lunch' | 'clean' | 'party';
export interface Song {
  bpm: number;
  beats: number;
  /** Громкость дорожки. */
  g: number;
  /** Срез: музыка за стеной. */
  lp?: number;
  /** Инструменты, без которых не начинаем. */
  need: InstName[];
  /** Сочинить такт номер n. */
  bar(n: number, r: Rnd, dawn: number): { hits: Hit[]; key: number };
}
/** Плавное вступление слоя: 0 до порога, 1 через .12 чистоты. */
export const layer = (dawn: number, from = 0) => {
  const k = from <= 0 ? 1 : Math.min(1, Math.max(0, (dawn - from) / 0.12));
  return k * k * (3 - 2 * k);
};
export const SONGS: Record<TrackName, () => Song> = {
  lunch: () => {
    let form: ('A' | 'B' | 'G')[] = [],
      part: 'A' | 'B' | 'G' = 'G',
      lead: InstName = 'clar',
      thin = false,
      round = 0;
    return {
      bpm: 98,
      beats: 4,
      g: 0.62,
      need: ['ep', 'bass', 'pizz', 'clar', 'vibes', 'snap', 'shaker', 'kick', 'rim'],
      bar(n, r) {
        const b = n % 8;
        if (!b) {
          if (!form.length) form = round++ % 2 ? ['G', 'A', 'B', 'A', 'G'] : ['G', 'A', 'A', 'B', 'G'];
          part = form.shift()!;
          // мелодию каждый раз ведёт другой; в конце круга играют почти одни бас и щелчки
          lead = part === 'B' ? 'vibes' : (['clar', 'pizz', 'vibes', 'clar'] as const)[(r() * 4) | 0];
          thin = part === 'G' && !form.length;
        }
        const hits: Hit[] = [],
          { ch, tune } = LUNCH[part],
          [root, ...mid] = CH[ch[b]],
          next = CH[ch[(b + 1) % 8]][0],
          add = (i: InstName, at: number, n: number, len: number, g: number) => hits.push({ i, at, n, len, g }),
          // свинг: слабая восьмая опаздывает
          sw = (x: number) => (x % 1 === 0.5 ? x + 0.12 : x);
        // бас крадётся: тоника, квинта, полутоном к следующему аккорду
        const low = root < 33 ? root + 12 : root,
          to = next < 33 ? next + 12 : next;
        add('bass', 0, low, 0.8, 0.9);
        add('bass', sw(1.5), low + (r() < 0.5 ? 7 : 3), 0.4, 0.55);
        add('bass', 2, low + (low < 38 ? 7 : -5), 0.8, 0.75);
        add('bass', 3, to + (r() < 0.6 ? -1 : 1), 0.7, 0.7);
        for (const x of [1, 3]) add('snap', x, 0, 1, 0.5);
        for (let x = 0; x < 8; x++) add('shaker', sw(x / 2), 0, 1, (x % 2 ? 0.2 : 0.11) * (0.8 + 0.4 * r()));
        if (!thin) {
          add('kick', 0, 0, 1, 0.5);
          if (b % 2) add('kick', 2.62, 0, 1, 0.32);
          const stabs = b % 2 ? [1.5, 3.5] : [0.5, 2.5];
          for (const x of stabs) if (r() < 0.86) for (const m of mid) add('ep', sw(x), m, 0.35, 0.26);
          if (b === 7) for (const [k, x] of [2, 2.5, 3, 3.5].entries()) add('rim', sw(x), 0, 1, 0.2 + k * 0.06);
        }
        if (part !== 'G')
          for (const q of tune[b]) {
            const g = 0.62 * (0.85 + 0.25 * r());
            // форшлаг снизу: та самая хитреца
            if (q.at % 1 === 0 && q.len >= 1 && r() < 0.22) add(lead, sw(q.at) - 0.09 < 0 ? 0 : sw(q.at) - 0.09, q.n - 1, 0.1, g * 0.5);
            add(lead, sw(q.at), q.n, q.len * 0.88, g);
            if (lead === 'pizz') add('vibes', sw(q.at), q.n + 12, 0.4, g * 0.16);
          }
        else if (!thin && b > 1 && r() < 0.42) {
          const v: InstName = r() < 0.5 ? 'vibes' : 'clar';
          for (const q of LICKS[(r() * LICKS.length) | 0]) add(v, sw(q.at), q.n, q.len * 0.7, 0.36);
        }
        return { hits, key: 0 };
      },
    };
  },
  clean: () => {
    const KEYS = [0, -5, 2, -3];
    let pass = 0,
      key = 0,
      voice: InstName = 'clar';
    return {
      bpm: 92,
      beats: 3,
      g: 0.76,
      need: ['box', 'pizz', 'guitar', 'bass'],
      bar(n, r, dawn) {
        // 32 такта темы и четыре такта вдоха
        const b = n % 36,
          rest = b >= 32;
        if (!b) {
          key = KEYS[pass++ % KEYS.length];
          voice = pass % 2 ? 'clar' : 'accord';
        }
        const hits: Hit[] = [],
          [root, ...mid] = CH[rest ? ['C', 'Am', 'F', 'G7'][b - 32] : WALTZ.ch[b]],
          add = (i: InstName, at: number, n: number, len: number, g: number, from = 0) => {
            const k = layer(dawn, from);
            if (k > 0.02) hits.push({ i, at, n: n + key, len, g: g * k, from });
          };
        // шкатулка: в грязной кухне — по фразе через раз, словно вспоминает
        if (!rest) {
          const shy = dawn < 0.1 && b % 8 > 3;
          if (!shy) for (const q of WALTZ.tune[b]) add('box', q.at, q.n + 12, 2.5, (q.at ? 0.5 : 0.62) * (0.88 + 0.24 * r()));
          else if (b % 2 === 0) add('box', 0, mid[1] + 24, 3, 0.3);
        } else if (b === 32 || dawn > 0.3) add('box', 0, mid[2] + 24, 3, 0.36);
        const low = root < 33 ? root + 12 : root;
        add('bass', 0, b % 2 && low < 40 ? low + 7 : low, 1.6, 0.62, 0.08);
        for (const x of [1, 2]) for (const [q, m] of mid.entries()) add('pizz', x + q * 0.012, m, 0.5, x === 1 ? 0.3 : 0.24, 0.2);
        const arp = [low + 12, mid[0], mid[1], mid[2], mid[1], mid[0] + (r() < 0.3 ? 12 : 0)];
        for (const [q, m] of arp.entries()) add('guitar', q / 2, m, 1.4, q ? 0.26 : 0.34, 0.34);
        if (!rest) {
          // подголосок: длинная нота аккорда под темой
          const m = mid[(b >> 1) % 3] + (mid[(b >> 1) % 3] < 60 ? 12 : 0);
          add(voice, 0, m, 2.7, 0.24, 0.5);
        }
        for (const m of mid) add('strings', 0, m, 3, 0.16, 0.65);
        for (const x of [1, 2]) add('brush', x, 0, 1, x === 1 ? 0.12 : 0.08, 0.8);
        if (b % 4 === 0) add('tri', 0, 0, 3, 0.1, 0.82);
        if (!rest && b % 2 === 0) for (const q of WALTZ.tune[b].slice(0, 1)) add('vibes', q.at, q.n, 2, 0.3, 0.86);
        return { hits, key };
      },
    };
  },
  party: () => ({
    bpm: 118,
    beats: 4,
    g: 0.8,
    lp: 520,
    need: ['kick', 'saw', 'clap', 'strings'],
    bar(n, r) {
      const b = n % 8,
        hits: Hit[] = [],
        [root, ...mid] = CH[DISCO.ch[b]],
        low = root < 33 ? root + 12 : root,
        add = (i: InstName, at: number, n: number, len: number, g: number) => hits.push({ i, at, n, len, g });
      for (let x = 0; x < 4; x++) {
        if (n % 32 !== 31 || x < 2) add('kick', x, 0, 1, 0.85);
        add('saw', x, low, 0.4, 0.5);
        add('saw', x + 0.5, low + 12, 0.35, 0.42);
        add('hat', x + 0.5, 0, 1, 0.24);
      }
      for (const x of [1, 3]) add('clap', x, 0, 1, 0.45);
      for (const m of mid) add('strings', 0, m, 3.6, 0.2);
      if (n % 16 > 3) for (const q of DISCO.tune[b]) add('accord', q.at, q.n - (r() < 0.12 ? 12 : 0), q.len * 0.9, 0.42);
      return { hits, key: 0 };
    },
  }),
};
