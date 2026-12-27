// Шедевры абсурда: общий механизм. Шедевр — список шагов разбора; шаг задан функцией от 0 до 1, поэтому стадию можно и сыграть, и поставить мгновенно.
import * as THREE from 'three';
import { clamp, ease, tween } from '../core/anim';
import { PIECES } from '../core/looks';
import type { Burst, Ctx, Piece, PieceId, PoseId, V3 } from '../core/types';
import type { Paints } from './paint';
import { BUILD } from './pieces-list';
export type Run = (k: number) => void;
export interface Step {
  target: THREE.Object3D;
  /** Секунд. */
  sec: number;
  run: Run;
  /** Брызги и крошки в начале шага. */
  fx?: { kind: Burst; at: V3; n?: number; color?: number }[];
}
export interface Built {
  root: THREE.Group;
  pose: PoseId;
  steps: Step[];
  /** Живёт, пока шедевр не разобран. */
  tick?(dt: number, t: number, stage: number): void;
  /** Чужие вещи, которых не видно, пока стадия меньше until: настоящая ёлка, записки на двери, стулья. */
  hide?: { until: number; list(): (THREE.Object3D | undefined)[] };
  /** Двойники этих вещей: видны, только пока спрятаны настоящие. */
  twins?: THREE.Object3D[];
}
export type Tick = (f: (dt: number, t: number) => void) => void;
/** Отрезок [a, b] шага, растянутый на 0..1. */
export const part = (k: number, a: number, b: number) => clamp((k - a) / (b - a), 0, 1);
export const all = (...l: Run[]): Run => k => {
  for (const f of l) f(k);
};
const w = new THREE.Vector3();
interface Fly {
  t0?: number;
  t1?: number;
  arc?: number;
  spin?: number;
  /** Куда, в мировых координатах. По умолчанию — в горловину пакета, а если он далеко — вверх и в никуда. */
  to?: V3 | (() => THREE.Vector3);
  /** Прилетело и осталось: поза в точке назначения. */
  stay?: { ry?: number; rx?: number; rz?: number; k?: number };
}
/** Предмет улетает дугой. k = 0 — на месте. */
export function fly(ctx: Ctx, o: THREE.Object3D, f: Fly = {}): Run {
  const p0 = o.position.clone(),
    q0 = o.quaternion.clone(),
    s0 = o.scale.clone(),
    dest = new THREE.Vector3(),
    q1 = new THREE.Quaternion(),
    spin = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    { t0 = 0, t1 = 1, arc = 0.35 } = f;
  if (f.stay) q1.setFromEuler(new THREE.Euler(f.stay.rx ?? 0, f.stay.ry ?? 0, f.stay.rz ?? 0));
  let gone = false;
  return k => {
    const u = part(k, t0, t1);
    if (u <= 0) {
      o.position.copy(p0);
      o.quaternion.copy(q0);
      o.scale.copy(s0);
      o.visible = true;
      gone = false;
      return;
    }
    if (!gone) {
      gone = true;
      o.parent!.updateWorldMatrix(true, false);
      if (f.to) dest.copy(typeof f.to === 'function' ? f.to() : w.set(...f.to));
      else {
        w.copy(p0).applyMatrix4(o.parent!.matrixWorld);
        dest.copy(ctx.entities.equip.bagMouth());
        if (dest.distanceTo(w) > 4) dest.copy(w).add(up).setY(w.y + 0.6);
      }
      o.parent!.worldToLocal(dest);
    }
    const e = ease.io(u);
    o.position.lerpVectors(p0, dest, e);
    o.position.y += Math.sin(Math.PI * e) * arc;
    if (f.stay) {
      o.quaternion.slerpQuaternions(q0, q1, e);
      if (f.stay.k) o.scale.copy(s0).multiplyScalar(1 + (f.stay.k / s0.x - 1) * e);
    } else {
      o.quaternion.copy(q0).multiply(spin.setFromAxisAngle(up, e * (f.spin ?? 2.5)));
      o.scale.copy(s0).multiplyScalar(1 - 0.94 * part(u, 0.45, 1) ** 1.5);
    }
    o.visible = !!f.stay || u < 1;
  };
}
/** Оттирается: сплющивается и сходит. */
export function wipe(o: THREE.Object3D, t0 = 0, t1 = 1): Run {
  const s0 = o.scale.clone();
  return k => {
    const u = ease.io(part(k, t0, t1));
    o.scale.set(s0.x * (1 - u * 0.55), s0.y * Math.max(0.02, 1 - u), s0.z * (1 - u * 0.55));
    o.visible = u < 1;
  };
}
/** Мишень шага: невидимый короб по габариту цели. По самим блёсткам и проводам пальцем не попасть. */
function hitBox(root: THREE.Group, o: THREE.Object3D) {
  const p = root.position.clone(),
    q = root.quaternion.clone(),
    s = root.scale.clone(),
    c = new THREE.Vector3(),
    d = new THREE.Vector3();
  root.position.set(0, 0, 0);
  root.quaternion.identity();
  root.scale.setScalar(1);
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o);
  root.position.copy(p);
  root.quaternion.copy(q);
  root.scale.copy(s);
  root.updateMatrixWorld(true);
  if (b.isEmpty()) return o;
  b.getCenter(c);
  b.getSize(d).addScalar(0.03);
  const m = new THREE.Mesh(new THREE.BoxGeometry(d.x, d.y, d.z));
  m.name = 'мишень';
  m.position.copy(c);
  m.visible = false;
  return m;
}
export function createPiece(ctx: Ctx, id: PieceId, paints: Paints, tick: Tick): Piece & { reset(): void } {
  const b = BUILD[id](ctx, paints),
    last = PIECES[id] - 1;
  let at = 0,
    turn = 0;
  const hidden = new Map<THREE.Object3D, boolean>();
  b.root.name = 'piece:' + id;
  const hits = b.steps.map(s => hitBox(b.root, s.target));
  for (const h of hits) if (!h.parent) b.root.add(h);
  const veil = (on: boolean) => {
    if (on === hidden.size > 0) return;
    if (on)
      for (const o of b.hide!.list()) {
        if (!o) continue;
        hidden.set(o, o.visible);
        o.visible = false;
      }
    else {
      for (const [o, v] of hidden) o.visible = v;
      hidden.clear();
      ctx.shadowsDirty();
    }
  };
  /** Спрятать или вернуть настоящие вещи по стадии. */
  const sync = () => {
    if (!b.hide) return;
    const on = !!b.root.parent && at < b.hide.until;
    veil(on);
    for (const o of b.twins ?? []) o.visible = on;
  };
  // игрок вышел раньше времени: анимация бросается, спрятанное возвращается
  b.root.addEventListener('removed', () => {
    turn++;
    veil(false);
  });
  const set = (n: number) => {
    // назад — с конца, чтобы общий для шагов узел вернулся к более раннему виду
    for (let i = b.steps.length - 1; i >= n; i--) b.steps[i].run(0);
    for (let i = 0; i < Math.min(n, b.steps.length); i++) b.steps[i].run(1);
    at = n;
    sync();
  };
  tick((dt, t) => {
    if (b.root.parent && at < last) b.tick?.(dt, t, at);
  });
  return {
    id,
    root: b.root,
    pose: b.pose,
    target: n => hits[clamp(n, 0, hits.length - 1)],
    async stage(n, instant) {
      n = clamp(Math.round(n), 0, last);
      const my = ++turn,
        from = at;
      if (instant || n < from) return set(n);
      set(from);
      for (let i = from; i < n; i++) {
        const s = b.steps[i];
        if (!s) break;
        for (const q of s.fx ?? []) ctx.fx.burst(q.kind, b.root.localToWorld(new THREE.Vector3(...q.at)), q.n, q.color);
        await tween(s.sec, k => my === turn && s.run(k), ease.lin);
        if (my !== turn) return;
        at = i + 1;
        sync();
      }
      ctx.shadowsDirty();
    },
    /** Как нашли: шедевр снова в сцене. */
    reset() {
      turn++;
      set(0);
    },
  };
}
