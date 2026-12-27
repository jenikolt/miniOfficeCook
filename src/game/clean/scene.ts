// Беспорядок в сцене: мусор, посуда, пятна, находки. Кто что оставил — в party.
import * as THREE from 'three';
import { AT, ZONES, zonePos, type ZoneId } from '../../core/layout';
import type { Ctx, Stain } from '../../core/types';
import type { Mess, Party } from '../schema';
export interface Bit {
  m: Mess;
  obj: THREE.Object3D;
  stain?: Stain;
  /** Середина в мире. */
  at: THREE.Vector3;
  n: THREE.Vector3;
  left: number;
  done: boolean;
  /** Где посуда: на месте, в раковине, на сушилке. */
  dish?: 'out' | 'sink' | 'rack';
}
/** Закрытые места видны, только когда туда заглянули. */
export const INSIDE: Partial<Record<ZoneId, 'freezer' | 'micro' | 'sink'>> = { freezer: 'freezer', microIn: 'micro' };
export class MessScene {
  bits: Bit[] = [];
  root = new THREE.Group();
  constructor(
    private ctx: Ctx,
    party: Party,
  ) {
    ctx.live.add(this.root);
    const X = new THREE.Vector3(),
      Y = new THREE.Vector3(),
      Z = new THREE.Vector3(),
      M = new THREE.Matrix4();
    let layer = 0;
    for (const m of party.mess) {
      const z = ZONES[m.zone],
        n = new THREE.Vector3(...z.n),
        at = new THREE.Vector3(...zonePos(m.zone, m.u, m.v));
      let obj: THREE.Object3D, stain: Stain | undefined;
      if (m.k === 'stain') {
        stain = ctx.stains.make({ kind: m.stain, w: m.w, h: m.h, seed: m.seed, text: m.text });
        obj = stain.obj;
        // наклейка лежит в XZ: u → X, нормаль → Y, вниз по стене или к зрителю → Z
        X.set(...z.u);
        Y.copy(n);
        Z.crossVectors(X, Y);
        obj.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
        obj.position.copy(at).addScaledVector(n, 0.002 + (layer++ % 12) * 0.0004);
      } else {
        obj = ctx.items.make(m.look, m.k === 'dish' ? { dirt: 1 } : m.k === 'trash' ? { tint: m.tint } : {});
        obj.position.copy(at);
        if (Math.abs(n.y) < 0.5) obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        obj.rotateY(THREE.MathUtils.degToRad(m.rot));
      }
      this.root.add(obj);
      this.bits.push({ m, obj, stain, at, n, left: 1, done: false, dish: m.k === 'dish' ? 'out' : undefined });
    }
  }
  /** Доля сделанного по весам: пятно и предмет стоят поровну, посуда вдвое. */
  progress(chores: number, choresAll: number, piece: number) {
    let a = 0,
      b = 0;
    for (const q of this.bits) {
      const w = q.m.k === 'dish' ? 2 : 1;
      a += w;
      b += w * (q.done ? 1 : q.dish === 'sink' ? 0.4 : q.m.k === 'stain' ? (1 - q.left) * 0.8 : 0);
    }
    return (b + chores * 3 + piece * 5) / (a + choresAll * 3 + 5);
  }
  open(q: Bit, pose: string) {
    const need = INSIDE[q.m.zone];
    return !need || need === pose;
  }
  /** Ближайший к касанию предмет: по экрану, с запасом на палец. */
  near(x: number, y: number, r: number, pose: string, ok: (b: Bit) => boolean): Bit | null {
    const v = new THREE.Vector3();
    let best: Bit | null = null,
      d = r;
    for (const q of this.bits) {
      if (q.done || q.stain || !this.open(q, pose) || !ok(q)) continue;
      v.copy(q.obj.position).addScaledVector(q.n, 0.04).project(this.ctx.camera);
      if (v.z > 1) continue;
      const e = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y);
      if (e < d) {
        d = e;
        best = q;
      }
    }
    return best;
  }
  private plane = new THREE.Plane();
  private hit = new THREE.Vector3();
  private loc = new THREE.Vector3();
  /** Пятно под лучом: пересечение с плоскостью поверхности, края с запасом pad метров. */
  stainAt(ray: THREE.Ray, pad: number, pose: string): { bit: Bit; p: THREE.Vector3 } | null {
    let best: Bit | null = null,
      d = Infinity;
    const out = new THREE.Vector3();
    for (const q of this.bits) {
      if (!q.stain || q.done || !this.open(q, pose) || ray.direction.dot(q.n) > -0.05) continue;
      this.plane.setFromNormalAndCoplanarPoint(q.n, q.at);
      if (!ray.intersectPlane(this.plane, this.hit)) continue;
      const m = q.m as Extract<Mess, { k: 'stain' }>,
        l = q.obj.worldToLocal(this.loc.copy(this.hit)),
        e = this.hit.distanceTo(ray.origin);
      if (Math.abs(l.x) > m.w / 2 + pad || Math.abs(l.z) > m.h / 2 + pad || e >= d) continue;
      d = e;
      best = q;
      out.copy(this.hit);
    }
    return best ? { bit: best, p: out } : null;
  }
  sinkPlace(i: number) {
    return new THREE.Vector3(AT.sink[0] - 0.14 + (i % 3) * 0.14, 0.75 + Math.floor(i / 3) * 0.05, AT.sink[2] - 0.05 + (i % 2) * 0.1);
  }
  /** Чистое — в навесной шкаф над раковиной. */
  rackPlace(i: number) {
    return new THREE.Vector3(-0.5 + (i % 4) * 0.12, 1.72, -2.2);
  }
  dispose() {
    for (const q of this.bits) q.stain?.dispose();
    this.root.removeFromParent();
    this.bits = [];
  }
}
