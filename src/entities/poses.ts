// Язык тела: жест — числа суставов в зависимости от времени. Человек сам плавно тянется к заданной позе.
import { clamp } from '../core/anim';
import type { Act, Mood, PersonId } from '../core/types';
/** Руки: вперёд, в сторону, локоть, поворот локтя внутрь; ноги: бедро, колено; корпус, голова, таз. */
export const J = { aL: 0, aR: 1, oL: 2, oR: 3, eL: 4, eR: 5, tL: 6, tR: 7, hL: 8, hR: 9, kL: 10, kR: 11, lean: 12, twist: 13, side: 14, nod: 15, turn: 16, tip: 17, y: 18, z: 19, fall: 20, st: 21 } as const;
export const N = 22;
export type Pose = Float32Array;
const s = Math.sin,
  c = Math.cos,
  /** Мягкий меандр 0..1: рука поднялась, подержала, опустила. */
  hold = (x: number) => clamp(s(x) * 1.9 + 0.35, 0, 1);
/** Рука целиком: side 0 — левая, 1 — правая. */
export function arm(o: Pose, side: 0 | 1, a: number, out: number, e: number, t: number) {
  o[side] = a;
  o[2 + side] = out;
  o[4 + side] = e;
  o[6 + side] = t;
}
/** Осанка и привычная стойка каждого: по ней узнают издалека. */
export interface Style {
  lean: number;
  nod: number;
  /** Плечи: насколько руки отстоят от тела. */
  out: number;
  stand: number;
  /** Живость покачиваний и темп шага. */
  live: number;
  pace: number;
  idle: 'back' | 'clasp' | 'cross' | 'hips' | 'pocket' | 'chin' | 'case' | 'pouch' | 'easy' | 'fists' | 'straps';
}
export const STYLE: Record<PersonId, Style> = {
  boss: { lean: -0.07, nod: -0.04, out: 0.22, stand: 0.1, live: 0.6, pace: 0.86, idle: 'back' },
  buh: { lean: -0.02, nod: 0.05, out: 0.08, stand: 0, live: 0.4, pace: 1, idle: 'clasp' },
  admin: { lean: 0.07, nod: 0.05, out: 0.18, stand: 0.08, live: 0.5, pace: 0.9, idle: 'cross' },
  hr: { lean: -0.03, nod: -0.05, out: 0.12, stand: 0.02, live: 1.5, pace: 1.14, idle: 'hips' },
  sales: { lean: -0.05, nod: -0.06, out: 0.14, stand: 0.08, live: 1, pace: 1.1, idle: 'pocket' },
  design: { lean: 0.02, nod: 0, out: 0.12, stand: 0.03, live: 0.8, pace: 0.95, idle: 'chin' },
  law: { lean: 0, nod: 0.03, out: 0.05, stand: 0, live: 0.3, pace: 0.96, idle: 'case' },
  intern: { lean: 0.12, nod: -0.02, out: 0.06, stand: 0.02, live: 1.2, pace: 1.1, idle: 'pouch' },
  you: { lean: 0, nod: -0.02, out: 0.1, stand: 0.04, live: 1, pace: 1.05, idle: 'easy' },
  zina: { lean: -0.03, nod: 0, out: 0.24, stand: 0.14, live: 0.7, pace: 1, idle: 'fists' },
  serega: { lean: -0.04, nod: -0.04, out: 0.16, stand: 0.1, live: 0.6, pace: 0.92, idle: 'straps' },
};
/** Стойка без дела. */
export function idle(o: Pose, st: Style, t: number, seed: number, sit: boolean) {
  const w = s(t * 0.37 * (0.6 + st.live * 0.4) + seed),
    br = s(t * 1.7 + seed),
    look = Math.floor(t * 0.42 + seed * 3);
  arm(o, 0, 0.04, st.out, 0.24, 0.2);
  arm(o, 1, 0.04, st.out, 0.24, 0.2);
  o[J.st] = st.stand;
  o[J.y] = br * 0.003 - 0.004;
  o[J.lean] = st.lean + br * 0.01;
  o[J.side] = w * 0.028 * st.live;
  o[J.hL] = o[J.hR] = 0.02;
  o[J.kL] = Math.max(0, w) * 0.13;
  o[J.kR] = Math.max(0, -w) * 0.13;
  o[J.turn] = s(look * 12.9898) * 0.4;
  o[J.nod] = st.nod + s(look * 78.233) * 0.08;
  o[J.tip] = s(look * 37.7) * 0.06;
  if (sit) {
    arm(o, 0, 0.62, 0.1, 0.95, 0.35);
    arm(o, 1, 0.58, 0.1, 1.0, 0.35);
    return;
  }
  switch (st.idle) {
    case 'back':
      arm(o, 0, -0.5, 0.16, 0.95, 1.35);
      arm(o, 1, -0.5, 0.16, 0.95, 1.35);
      // перекатывается с пятки на носок
      o[J.lean] += s(t * 1.1 + seed) * 0.025;
      break;
    case 'clasp':
      arm(o, 0, 0.42, 0.1, 1.05, 0.95);
      arm(o, 1, 0.42, 0.1, 1.05, 0.95);
      break;
    case 'cross':
      arm(o, 0, 0.62, 0.14, 1.55, 1.05);
      arm(o, 1, 0.52, 0.14, 1.65, 1.1);
      break;
    case 'hips':
      arm(o, 0, -0.28, 0.72, 1.45, 0.95);
      if (s(t * 0.5 + seed) > 0.2) arm(o, 1, -0.28, 0.72, 1.45, 0.95);
      o[J.side] += s(t * 1.9 + seed) * 0.025;
      break;
    case 'pocket':
      arm(o, 0, -0.18, 0.26, 0.75, 0.5);
      arm(o, 1, 0.12, 0.2, 0.55 + s(t * 0.8) * 0.2, 0.2);
      o[J.kR] += 0.1;
      break;
    case 'chin':
      arm(o, 0, 0.5, 0.1, 1.5, 1.05);
      arm(o, 1, 0.75, 0.08, 2.15, 0.35);
      o[J.tip] += 0.1;
      break;
    case 'case':
      arm(o, 0, 0, 0.12, 0.08, 0);
      arm(o, 1, 0.25, 0.05, 1.3, 0.9);
      break;
    case 'pouch':
      arm(o, 0, 0.3, 0.1, 1.05, 0.85);
      arm(o, 1, 0.3, 0.1, 1.05, 0.85);
      o[J.nod] += 0.06;
      break;
    case 'fists':
      arm(o, 0, -0.25, 0.8, 1.5, 0.9);
      arm(o, 1, -0.25, 0.8, 1.5, 0.9);
      break;
    case 'straps':
      arm(o, 0, 0.42, 0.1, 2.05, 0.1);
      arm(o, 1, 0.42, 0.1, 2.05, 0.1);
      break;
    case 'easy':
      arm(o, 0, 0.06 + w * 0.05, 0.12, 0.3, 0.25);
      arm(o, 1, 0.1 - w * 0.05, 0.12, 0.4 + br * 0.03, 0.3);
      break;
  }
}
/** Жест поверх стойки. a — сколько он уже длится, t — своё время человека. */
export function gesture(o: Pose, act: Act, t: number, a: number, seed: number, sit: boolean) {
  switch (act) {
    case 'idle':
      break;
    case 'talk': {
      // руки говорят по очереди
      const k = s(t * 1.3 + seed);
      arm(o, 1, 0.62 + s(t * 5.1) * 0.13, 0.2 + s(t * 3.3) * 0.1, 1.25 + s(t * 6.3 + 1) * 0.28, 0.15);
      if (k > 0.1) arm(o, 0, 0.55 + s(t * 4.7 + 2) * 0.13, 0.2, 1.2 + s(t * 5.9) * 0.28, 0.15);
      o[J.nod] = s(t * 4.6) * 0.09;
      o[J.turn] *= 0.35;
      o[J.tip] = s(t * 2.1) * 0.08;
      o[J.lean] += 0.04;
      break;
    }
    case 'phone':
      arm(o, 1, 0.8, 0.3, 2.42, -0.12);
      arm(o, 0, 0.2 + hold(t * 0.9) * 0.5, 0.16, 0.8 + s(t * 4) * 0.2, 0.5);
      o[J.tip] = -0.2;
      o[J.turn] = s(t * 0.6) * 0.3;
      o[J.twist] = s(t * 0.45) * 0.18;
      break;
    case 'eat': {
      const k = hold(t * 2.4);
      arm(o, 1, 0.6 + k * 0.42, 0.12 + k * 0.16, 1.15 + k * 1.0, 0.45);
      arm(o, 0, sit ? 0.7 : 0.55, 0.12, sit ? 0.95 : 1.35, 0.5);
      o[J.lean] = 0.14 + k * 0.05;
      o[J.nod] = 0.2 - k * 0.14 + s(t * 9) * 0.02;
      o[J.turn] *= 0.2;
      break;
    }
    case 'drink': {
      const k = hold(t * 1.1);
      arm(o, 1, 0.5 + k * 0.52, 0.1 + k * 0.12, 1.3 + k * 0.85, 0.35);
      o[J.nod] = 0.05 - 0.24 * k;
      o[J.turn] *= 0.4 * (1 - k);
      break;
    }
    case 'toast': {
      const k = hold(t * 1.4);
      arm(o, 1, 1.5 + k * 0.65, 0.12, 0.85 - k * 0.5, 0.1);
      arm(o, 0, 0.05, 0.3, 0.9, 1.0);
      o[J.lean] = -0.09;
      o[J.nod] = -0.16;
      break;
    }
    case 'type':
      arm(o, 0, 0.62 + s(t * 13) * 0.025, 0.02, 0.98 + s(t * 17) * 0.07, 0.25);
      arm(o, 1, 0.62 + s(t * 11 + 2) * 0.025, 0.02, 0.98 + s(t * 15 + 1) * 0.07, 0.25);
      o[J.lean] = 0.08;
      o[J.nod] = s(t * 0.5 + seed) > 0.7 ? 0.34 : 0.08;
      o[J.turn] = s(t * 0.31 + seed) * 0.25;
      break;
    case 'reach': {
      const k = clamp(a * 2.5, 0, 1);
      arm(o, 1, 1.45 * k + s(t * 3) * 0.12, 0.06, 0.35 + s(t * 3.4) * 0.16, 0.1);
      arm(o, 0, 0.5, 0.2, 0.9, 0.6);
      o[J.lean] = 0.24 * k;
      o[J.nod] = 0.02;
      o[J.turn] = s(t * 1.7) * 0.18;
      break;
    }
    case 'wash':
      arm(o, 0, 0.95 + s(t * 5) * 0.05, 0.02, 0.75, 0.45);
      arm(o, 1, 0.95 + s(t * 7) * 0.14, 0.02 + c(t * 7) * 0.09, 0.7 + c(t * 7) * 0.16, 0.45);
      o[J.lean] = 0.24;
      o[J.nod] = 0.28;
      o[J.turn] = s(t * 0.7) * 0.14;
      o[J.twist] = s(t * 7) * 0.03;
      break;
    case 'wave':
      arm(o, 1, 0.3, 2.42 + s(t * 10) * 0.32, 0.35, 0);
      o[J.side] = -0.07;
      o[J.nod] = -0.08;
      break;
    case 'laugh': {
      const k = s(t * 15) * 0.5 + 0.5,
        b = hold(t * 1.2);
      arm(o, 0, 0.42, 0.12, 1.45, 1.15);
      arm(o, 1, 0.42, 0.12, 1.45, 1.15);
      o[J.lean] = -0.16 + b * 0.42 + k * 0.05;
      o[J.nod] = -0.28 + b * 0.3 + k * 0.06;
      if (!sit) o[J.y] = -0.012 * k;
      o[J.turn] = 0;
      break;
    }
    case 'shrug': {
      const k = hold(a * 2.6 - 0.2);
      arm(o, 0, 0.3, 0.12 + 0.5 * k, 0.4 + 1.25 * k, -0.75 * k);
      arm(o, 1, 0.3, 0.12 + 0.5 * k, 0.4 + 1.25 * k, -0.75 * k);
      o[J.tip] = 0.26 * k;
      o[J.nod] = 0.04;
      o[J.turn] *= 0.3;
      break;
    }
    case 'angry': {
      const k = s(t * 8.5);
      arm(o, 1, 1.15 + k * 0.36, 0.2, 1.05 - k * 0.45, 0.05);
      arm(o, 0, -0.25, 0.7, 1.5, 0.95);
      o[J.lean] = 0.2 + k * 0.03;
      o[J.nod] = 0.06 + k * 0.06;
      o[J.turn] = s(t * 17) * 0.05;
      break;
    }
    case 'faint':
      if (sit) {
        o[J.lean] = 0.72;
        o[J.nod] = 0.62;
        arm(o, 0, 1.0, 0.5, 0.6, 0);
        arm(o, 1, 0.9, 0.6, 0.5, 0);
        break;
      }
      if (a < 0.7) {
        // пошатнулся, рука ко лбу
        arm(o, 1, 1.1, 0.35, 2.1, 0.2);
        o[J.side] = s(a * 14) * 0.14;
        o[J.lean] = -0.2;
        o[J.nod] = -0.35;
      } else {
        o[J.fall] = 1;
        arm(o, 0, 0.1, 1.15, 0.35, 0);
        arm(o, 1, 0.1, 1.75, 0.6, 0);
        o[J.hL] = 0.06;
        o[J.hR] = 0.5 + s(t * 2) * 0.02;
        o[J.kR] = 0.85;
        o[J.st] = 0.16;
        o[J.nod] = 0.1;
        o[J.lean] = 0;
      }
      break;
    case 'sniff': {
      const k = hold(t * 1.9);
      arm(o, 1, 0.75, 0.1, 1.75, 0.45);
      arm(o, 0, 0.6, 0.1, 1.5, 0.6);
      o[J.lean] = 0.1 + k * 0.17;
      o[J.nod] = -0.05 + k * 0.2 + s(t * 14) * 0.03 * k;
      o[J.turn] = s(t * 0.9) * 0.4;
      break;
    }
    case 'dance': {
      const b = t * 6.6 + (seed % 3) * 2,
        q = s(b),
        kind = Math.floor(seed) % 4,
        d = Math.abs(q);
      o[J.y] = sit ? 0 : -0.055 * d;
      o[J.side] = s(b * 0.5) * 0.13;
      o[J.twist] = s(b * 0.5) * 0.35;
      o[J.nod] = d * 0.12 - 0.05;
      o[J.turn] = s(b * 0.25) * 0.35;
      if (!sit) {
        o[J.kL] = 0.12 + Math.max(0, q) * 0.6;
        o[J.hL] = 0.06 + Math.max(0, q) * 0.38;
        o[J.kR] = 0.12 + Math.max(0, -q) * 0.6;
        o[J.hR] = 0.06 + Math.max(0, -q) * 0.38;
      }
      if (kind === 0) {
        // «диско»: палец в потолок и вниз
        const k = s(b * 0.5) > 0;
        arm(o, 1, k ? 0.5 : 0.7, k ? 2.35 : 0.1, 0.12, 0.2);
        arm(o, 0, -0.25, 0.72, 1.45, 0.95);
      } else if (kind === 1) {
        // «волна» двумя руками над головой
        arm(o, 0, 0.3, 2.35 + s(b * 0.5) * 0.3, 0.45, 0);
        arm(o, 1, 0.3, 2.35 - s(b * 0.5) * 0.3, 0.45, 0);
      } else if (kind === 2) {
        // «паровозик»
        arm(o, 0, 0.8 + q * 0.55, 0.12, 1.45, 0.1);
        arm(o, 1, 0.8 - q * 0.55, 0.12, 1.45, 0.1);
      } else {
        arm(o, 0, 0.45 + q * 0.25, 0.5 + d * 0.25, 1.5, 0.2);
        arm(o, 1, 0.45 - q * 0.25, 0.5 + d * 0.25, 1.5, 0.2);
      }
      break;
    }
    case 'sing': {
      const k = s(t * 1.6);
      arm(o, 1, 0.78, 0.16, 2.05, 0.4);
      arm(o, 0, 0.85 + k * 0.55, 0.55 + k * 0.4, 0.4, 0);
      o[J.lean] = -0.1 - k * 0.07;
      o[J.nod] = -0.18 - Math.max(0, k) * 0.2;
      o[J.side] = s(t * 2.2) * 0.1;
      o[J.turn] *= 0.5;
      break;
    }
    case 'mop': {
      const k = s(t * 3.1);
      arm(o, 1, 0.75 + k * 0.28, 0.1, 0.95 - k * 0.3, 0.5);
      arm(o, 0, 0.95 + k * 0.28, 0.04, 0.6 - k * 0.25, 0.4);
      o[J.lean] = 0.2 + k * 0.06;
      o[J.twist] = s(t * 1.55) * 0.3;
      o[J.nod] = 0.3;
      o[J.turn] = 0;
      if (!sit) {
        o[J.hL] = 0.3;
        o[J.hR] = -0.22;
        o[J.kL] = 0.3;
        o[J.y] = -0.03;
      }
      break;
    }
    case 'carry':
      arm(o, 0, 0.82, 0.02, 0.78, 0.12);
      arm(o, 1, 0.82, 0.02, 0.78, 0.12);
      o[J.lean] -= 0.05;
      break;
    case 'hide':
      if (!sit) {
        o[J.y] = -0.24;
        o[J.z] = 1;
      }
      arm(o, 0, 1.75, 0.35, 2.0, 0.5);
      arm(o, 1, 1.75, 0.35, 2.0, 0.5);
      o[J.lean] = 0.62;
      o[J.nod] = 0.35 + s(t * 21) * 0.02;
      o[J.turn] = hold(t * 0.8) * s(t * 0.8) * 0.5;
      break;
    case 'point':
      arm(o, 1, 1.42 + s(t * 6) * 0.06, 0.12, 0.06, 0);
      arm(o, 0, -0.25, 0.7, 1.5, 0.95);
      o[J.lean] = 0.09;
      o[J.twist] = 0.18;
      o[J.turn] = -0.05;
      break;
  }
}
/** Настроение видно всем телом, а не только лицом: читается с дальней камеры. busy — руки заняты жестом. */
export function moodPose(o: Pose, m: Mood, t: number, busy: boolean, sit: boolean) {
  switch (m) {
    case 'happy':
      if (!sit && !busy) o[J.y] -= Math.abs(s(t * 4.2)) * 0.012;
      o[J.nod] -= 0.07;
      break;
    case 'angry':
      o[J.lean] += 0.09;
      o[J.nod] += 0.1;
      if (!busy) {
        arm(o, 0, -0.25, 0.76, 1.5, 0.95);
        arm(o, 1, -0.25, 0.76, 1.5, 0.95);
        o[J.turn] = s(t * 13) * 0.05;
      }
      break;
    case 'sick':
      o[J.lean] += 0.2;
      o[J.nod] += 0.16;
      o[J.side] += s(t * 1.8) * 0.05;
      if (!busy) {
        // ладонь ко рту, другая к животу
        arm(o, 1, 0.9, 0.22, 2.1, 0.55);
        arm(o, 0, 0.35, 0.08, 1.4, 1.15);
      }
      break;
    case 'shock':
      o[J.lean] -= 0.13;
      o[J.nod] -= 0.05;
      o[J.turn] *= 0.2;
      if (!busy) {
        arm(o, 0, 1.15, 0.45, 2.0, 0.35);
        arm(o, 1, 1.15, 0.45, 2.0, 0.35);
      }
      break;
    case 'sad':
      o[J.lean] += 0.13;
      o[J.nod] += 0.36;
      o[J.turn] *= 0.35;
      if (!busy) {
        arm(o, 0, 0.12, 0.04, 0.1, 0);
        arm(o, 1, 0.12, 0.04, 0.1, 0);
      }
      break;
    case 'love':
      o[J.tip] += 0.2 + s(t * 1.5) * 0.06;
      o[J.side] += s(t * 1.5) * 0.06;
      if (!busy) {
        arm(o, 0, 0.72, 0.08, 1.95, 0.7);
        arm(o, 1, 0.72, 0.08, 1.95, 0.7);
      }
      break;
  }
}
/** Лицо по настроению: рот, брови (подъём, наклон внутрь, сдвиг), глаза, цвет кожи, румянец. */
export type Mouth = 'mOk' | 'mGrin' | 'mFrown' | 'mOh' | 'mWave';
export const MOUTHS: Mouth[] = ['mOk', 'mGrin', 'mFrown', 'mOh', 'mWave'];
export interface Look { mouth: Mouth; up: number; tilt: number; eye: number; tint: [number, number, number, number]; cheek: number; size: number }
export const FACE: Record<Mood, Look> = {
  ok: { mouth: 'mOk', up: 0, tilt: 0, eye: 1, tint: [1, 1, 1, 0], cheek: 0.16, size: 1.1 },
  happy: { mouth: 'mGrin', up: 0.012, tilt: -0.06, eye: 0.92, tint: [1, 1, 1, 0], cheek: 0.42, size: 1.15 },
  angry: { mouth: 'mFrown', up: -0.016, tilt: 0.52, eye: 0.86, tint: [0.8, 0.13, 0.08, 0.34], cheek: 0.6, size: 1.25 },
  sick: { mouth: 'mWave', up: 0.004, tilt: -0.38, eye: 0.6, tint: [0.2, 0.46, 0.09, 0.66], cheek: 0, size: 1.15 },
  shock: { mouth: 'mOh', up: 0.03, tilt: -0.12, eye: 1.28, tint: [0.95, 0.93, 0.9, 0.3], cheek: 0, size: 1.3 },
  sad: { mouth: 'mFrown', up: 0.008, tilt: -0.5, eye: 0.82, tint: [0.35, 0.45, 0.65, 0.16], cheek: 0.05, size: 1 },
  love: { mouth: 'mGrin', up: 0.02, tilt: -0.2, eye: 1.12, tint: [1, 1, 1, 0], cheek: 0.95, size: 1 },
};
