// Стенные часы. Игра зовёт setClock(минуты от полуночи): 13:07 → 787. До сборки модуля вызов только запоминается.
import * as THREE from 'three';
import { damp } from '../core/anim';
import { AT } from '../core/layout';
import { fuse } from './atlas';
import type { Kit } from './kit';
import { clockFace } from './pages';
let want = 13 * 60;
export function setClock(min: number) {
  if (Number.isFinite(min)) want = min;
}
export function createClock(kit: Kit) {
  const [X, Y, Z] = AT.clock,
    R = 0.17,
    { ctx } = kit;
  const face = kit.pic('clock', R * 2, R * 2, clockFace, 0.1, 900),
    uv = face.geometry.attributes.uv as THREE.BufferAttribute,
    c = [uv.getX(0), uv.getY(0), uv.getX(uv.count - 1), uv.getY(uv.count - 1)],
    disc = new THREE.CircleGeometry(R * 0.95, 32),
    q = disc.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) q.setXY(i, c[0] + (c[2] - c[0]) * (0.5 + (q.getX(i) - 0.5) * 0.95), c[3] + (c[1] - c[3]) * (0.5 + (q.getY(i) - 0.5) * 0.95));
  const dial = kit.mesh(disc, 0.1);
  dial.position.set(X, Y, Z + 0.016);
  kit.room.add(dial);
  const rim = kit.mesh(kit.flat(new THREE.TorusGeometry(R, 0.017, 8, 32)), 0.85, new THREE.Color(0xc4211d));
  rim.position.set(X, Y, Z + 0.014);
  rim.castShadow = true;
  kit.room.add(rim);
  const s = kit.shade(R * 2.1, R * 2.1);
  s.position.set(X, Y - 0.012, Z - 0.01);
  kit.inkK.add(s);
  // три стрелки одной сеткой: вершин сотня, поворачиваем их сами
  const part = (w: number, l: number, z: number, color: number) => {
      const shape = new THREE.Shape([[-w * 0.6, -l * 0.2], [w * 0.6, -l * 0.2], [w * 0.32, l], [-w * 0.32, l]].map(p => new THREE.Vector2(p[0], p[1])));
      return kit.mesh(kit.flat(new THREE.ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false }).translate(0, 0, z)), 0.6, new THREE.Color(color));
    },
    group = new THREE.Group();
  group.add(part(0.014, 0.088, 0.02, 0x26272e), part(0.01, 0.132, 0.025, 0x26272e), part(0.004, 0.14, 0.03, 0xc9211f));
  const hands = fuse(group, 'decor:clock').children[0] as THREE.Mesh,
    pos = hands.geometry.attributes.position as THREE.BufferAttribute,
    rest = Float32Array.from(pos.array),
    third = pos.count / 3,
    old = [9, 9, 9],
    turn = (i: number, a: number) => {
      if (Math.abs(a - old[i]) < 1e-4) return;
      old[i] = a;
      const cs = Math.cos(a),
        sn = Math.sin(a);
      for (let k = i * third; k < (i + 1) * third; k++) pos.setXY(k, rest[k * 3] * cs - rest[k * 3 + 1] * sn, rest[k * 3] * sn + rest[k * 3 + 1] * cs);
      pos.needsUpdate = true;
    };
  hands.position.set(X, Y, Z);
  hands.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.2);
  ctx.live.add(hands);
  let shown = want;
  return (dt: number, t: number) => {
    // к новому времени стрелки едут сами; большой скачок (новый режим) — сразу
    shown = Math.abs(want - shown) > 90 ? want : damp(shown, want, 3, dt);
    turn(0, (-shown / 720) * Math.PI * 2);
    turn(1, (-shown / 60) * Math.PI * 2);
    // секундная бегает рывками и на двенадцати чуть застревает
    const k = Math.floor(t % 60) + Math.min(1, (t % 1) * 9) - 1;
    turn(2, (-k / 60) * Math.PI * 2);
  };
}
