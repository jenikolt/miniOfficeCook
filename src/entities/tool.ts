// Инструмент под пальцем: пружиной догоняет точку, наклоняется по ходу, сжимается при нажиме, роняет капли.
import * as THREE from 'three';
import { clamp, damp } from '../core/anim';
import type { Ctx, Tool, ToolRig } from '../core/types';
import { dyn, meld, take } from './mix';
type Kind = Exclude<Tool, 'hand' | 'bag'>;
/** Жёсткость догона, наклон по скорости, высота над поверхностью без нажима, мягкость сжатия. */
const FEEL: Record<Kind, { k: number; damp: number; tilt: number; up: number; squash: number }> = {
  sponge: { k: 620, damp: 0.62, tilt: 0.5, up: 0.035, squash: 0.34 },
  scraper: { k: 1100, damp: 0.85, tilt: 0.22, up: 0.03, squash: 0 },
  plunger: { k: 420, damp: 0.42, tilt: 0.16, up: 0.09, squash: 0.3 },
  mop: { k: 260, damp: 0.6, tilt: 0.34, up: 0.05, squash: 0.12 },
};
const Y = new THREE.Vector3(0, 1, 0);
export function createTool(ctx: Ctx): { api: ToolRig; update(dt: number): void } {
  const root = dyn(new THREE.Group()),
    models = {} as Record<Kind, THREE.Object3D>,
    make = (k: Kind) => {
      const m = take(ctx, 'tool_' + k, r =>
        k === 'sponge'
          ? r.box('plasticYellow', 0.12, 0.032, 0.08).box('plasticGreen', 0.12, 0.013, 0.08, 0, 0.032, 0)
          : k === 'scraper'
            ? r.box('steel', 0.09, 0.004, 0.06, 0, 0, 0.03).box('plasticRed', 0.035, 0.025, 0.12, 0, 0, -0.06)
            : k === 'plunger'
              ? r.cyl('plasticRed', 0.03, 0.075, 0.08, 0, 0, 0, 20).cyl('wood', 0.013, 0.013, 0.46, 0, 0.08, 0)
              : r.cyl('ceramic', 0.09, 0.13, 0.07).cyl('plasticBlue', 0.013, 0.013, 1.28, 0, 0.07, 0),
      );
      meld(m);
      const g = new THREE.Group();
      g.add(m);
      g.visible = false;
      root.add(g);
      return g;
    };
  for (const k of Object.keys(FEEL) as Kind[]) models[k] = make(k);
  root.visible = false;
  ctx.live.add(root);
  let cur: Kind | null = null,
    on = false,
    pressed = false,
    show = 0,
    push = 0,
    pushV = 0,
    fresh = true,
    drip = 0;
  const want = new THREE.Vector3(),
    norm = new THREE.Vector3(0, 1, 0),
    n = new THREE.Vector3(0, 1, 0),
    p = new THREE.Vector3(),
    v = new THREE.Vector3(),
    lag = new THREE.Vector3(),
    a = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    dirV = new THREE.Vector3(0, 0, 1),
    api: ToolRig = {
      use(t) {
        const k = !t || t === 'hand' || t === 'bag' ? null : t;
        if (k === cur) return;
        if (cur) models[cur].visible = false;
        cur = k;
        if (k) models[k].visible = true;
        fresh = true;
        show = 0;
        if (!k) root.visible = on = false;
      },
      at(at, nn, press) {
        if (!cur) return;
        want.copy(at);
        norm.copy(nn).normalize();
        pressed = press;
        if (!on || fresh) {
          // подлетает к точке сверху, а не через всю комнату
          if (show < 0.05 || fresh) {
            p.copy(at).addScaledVector(norm, 0.12);
            v.set(0, 0, 0);
            lag.set(0, 0, 0);
            n.copy(norm);
          }
          fresh = false;
        }
        on = root.visible = true;
      },
      hide() {
        on = pressed = false;
      },
    };
  return {
    api,
    update(dt) {
      if (!cur || !root.visible) return;
      const f = FEEL[cur],
        c = 2 * Math.sqrt(f.k) * f.damp;
      show = damp(show, on ? 1 : 0, on ? 18 : 12, dt);
      if (!on && show < 0.02) {
        root.visible = false;
        ctx.shadowsDirty();
        return;
      }
      const up = pressed ? 0 : on ? f.up : 0.14;
      for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 0.008) {
        const h = Math.min(0.008, left);
        a.copy(want).addScaledVector(norm, up).sub(p).multiplyScalar(f.k).addScaledVector(v, -c);
        v.addScaledVector(a, h);
        p.addScaledVector(v, h);
        // сжатие — своя пружина: отпустил — чуть подпрыгнул
        pushV += ((pressed ? 1 : 0) - push) * 520 * h - pushV * 19 * h;
        push += pushV * h;
      }
      // ниже поверхности не проваливается
      const deep = a.copy(p).sub(want).dot(norm);
      if (deep < 0) p.addScaledVector(norm, -deep);
      n.lerp(norm, 1 - Math.exp(-14 * dt)).normalize();
      lag.lerp(v, 1 - Math.exp(-(cur === 'mop' ? 9 : 16) * dt));
      const g = models[cur],
        speed = lag.length();
      root.position.copy(p);
      root.scale.setScalar(Math.max(0.01, show));
      // стоит на поверхности, развёрнут к зрителю
      q.setFromUnitVectors(Y, n);
      if (cur === 'mop' || cur === 'plunger') {
        // ручка смотрит к зрителю и отстаёт от движения
        a.copy(ctx.camera.position).sub(p).projectOnPlane(n).normalize().multiplyScalar(cur === 'mop' ? 0.42 : 0.12);
        a.addScaledVector(lag, -f.tilt * 0.5);
        if (a.length() > 0.75) a.setLength(0.75);
        a.add(n).normalize();
        q2.setFromUnitVectors(n, a);
        root.quaternion.copy(q2).multiply(q);
        g.rotation.y = damp(g.rotation.y, clamp(lag.x, -1, 1) * 0.6, 8, dt);
      } else {
        if (cur === 'scraper') {
          // лезвие поворачивается за рукой
          if (speed > 0.08) dirV.lerp(lag, 1 - Math.exp(-10 * dt));
          a.copy(dirV).applyQuaternion(q2.copy(q).invert());
          const yaw = Math.atan2(a.x, a.z);
          g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * (1 - Math.exp(-10 * dt));
          g.rotation.x = 0;
        } else g.rotation.y = damp(g.rotation.y, clamp(lag.x, -1, 1) * 0.35, 9, dt);
        // передний край прижат, задний приподнят
        a.crossVectors(n, lag);
        const k = a.length();
        q2.identity();
        if (k > 1e-4) q2.setFromAxisAngle(a.divideScalar(k), Math.min(0.42, k * f.tilt * 0.5));
        root.quaternion.copy(q2).multiply(q);
      }
      const s = clamp(push, -0.3, 1.4) * f.squash,
        str = cur === 'sponge' ? Math.min(0.16, speed * 0.08) : 0;
      if (cur !== 'mop') g.scale.set(1 + s * 0.35 + str, 1 - s, 1 + s * 0.35);
      if (cur !== 'scraper' && pressed && speed > 0.7 && (drip -= dt) < 0) {
        drip = 0.22;
        ctx.fx.burst('drops', p, 2);
      }
    },
  };
}
