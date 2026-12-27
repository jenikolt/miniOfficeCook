// Палец и мышь в уборке. Касание мусора — в пакет, ведение по пятну — стирает, инструмент подбирается сам. Мимо дела — камера.
import * as THREE from 'three';
import type { Gesture, Pointer } from '../../core/types';
import { POSES } from '../../core/layout';
import { CHORE, type CleanFlow } from './flow';
import type { Bit } from './scene';
type Job = { k: 'pick' } | { k: 'wipe' } | { k: 'wash'; b: Bit } | { k: 'chore'; q: CleanFlow['chores'][number] } | { k: 'piece' };
export function cleanGesture(f: CleanFlow): Gesture {
  const { ctx } = f.kit,
    tool = ctx.entities.tool,
    ray = new THREE.Ray(),
    v = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0),
    plane = new THREE.Plane();
  let job: Job | null = null,
    pump = 0,
    dir = 0,
    foam = 0,
    noise = 0;
  const reach = (p: Pointer) => (p.touch ? 40 : 24),
    loose = (b: Bit) => b.dish !== 'sink' && b.dish !== 'rack' && !(f.finding === b),
    /** Кисть шире издалека: на экране она всегда размером с подушечку пальца. */
    brush = (p: THREE.Vector3, base: number) => Math.max(base, p.distanceTo(ctx.camera.position) * 0.018),
    onPlane = (p: Pointer, at: THREE.Vector3, n: THREE.Vector3) => {
      plane.setFromNormalAndCoplanarPoint(n, at);
      return p.ray.ray.intersectPlane(plane, v) ? v : null;
    },
    on = (p: Pointer, at: THREE.Vector3, r: number) => {
      const q = at.clone().project(ctx.camera);
      return Math.hypot(((q.x + 1) / 2) * innerWidth - p.x, ((1 - q.y) / 2) * innerHeight - p.y) < r;
    },
    px = (m: number, at: THREE.Vector3) => (m * innerHeight) / (2 * Math.tan((ctx.camera.fov * Math.PI) / 360) * at.distanceTo(ctx.camera.position));
  function find(p: Pointer): Job | null {
    const pose = ctx.rig.pose;
    if (f.busy || f.finding) return null;
    if (pose === 'sink') {
      const b = f.mess.bits.find(q => q.dish === 'sink');
      if (b && !f.chores.some(q => q.c.id === 'sink' && q.k < 1) && on(p, CHORE.sink.at, px(0.34, CHORE.sink.at))) return { k: 'wash', b };
    }
    const q = f.choreHere();
    if (q && on(p, CHORE[q.c.id].at, px(q.c.id === 'fridge' ? 0.4 : 0.26, CHORE[q.c.id].at))) return { k: 'chore', q };
    if (f.atPiece() && p.ray.intersectObject(f.piece.target(f.stage), true).length) return { k: 'piece' };
    if (f.mess.near(p.x, p.y, reach(p), pose, loose)) return { k: 'pick' };
    ray.copy(p.ray.ray);
    if (f.mess.stainAt(ray, (p.touch ? 24 : 10) / px(1, new THREE.Vector3(...POSES[pose].t)), pose)) return { k: 'wipe' };
    return null;
  }
  const scrub = (kind: 'scrub' | 'mop', k: number) => {
    noise = k;
    ctx.audio.loop(kind, k);
  };
  function pick(p: Pointer) {
    const b = f.mess.near(p.x, p.y, reach(p), ctx.rig.pose, loose);
    if (b && !f.finding) f.kit.later(f.grab(b));
  }
  const cast = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  /** Быстрый росчерк приходит редкими точками: протираем и путь между ними. */
  function stroke(p: Pointer) {
    const n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(p.dx, p.dy) / 14)));
    for (let i = 1; i <= n; i++) {
      const x = p.x - p.dx * (1 - i / n),
        y = p.y - p.dy * (1 - i / n);
      cast.setFromCamera(ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), ctx.camera);
      wipe(cast.ray, Math.min(1, Math.hypot(p.dx, p.dy) / n / 14));
    }
  }
  function wipe(at: THREE.Ray, speed: number) {
    const h = f.mess.stainAt(at, 0.09, ctx.rig.pose);
    if (!h) return;
    const m = h.bit.m as Extract<Bit['m'], { k: 'stain' }>,
      t = f.toolFor(h.bit);
    f.setTool(t);
    tool.at(h.p, h.bit.n, true);
    const was = h.bit.left;
    h.bit.left = h.bit.stain!.wipe(h.p, brush(h.p, t === 'mop' ? 0.15 : t === 'scraper' ? 0.06 : 0.075), (m.hard === 1 ? 0.6 : 0.34) * (0.25 + speed));
    scrub(t === 'mop' ? 'mop' : 'scrub', speed);
    foam += was - h.bit.left;
    if (foam > 0.06) {
      foam = 0;
      ctx.fx.burst(t === 'scraper' ? 'crumbs' : 'foam', h.p, 4);
    }
    if (h.bit.left < 0.12) f.wiped(h.bit);
  }
  function work(p: Pointer) {
    const move = Math.min(40, Math.hypot(p.dx, p.dy)) / (p.touch ? 900 : 1100);
    if (job?.k === 'wash') {
      const b = job.b;
      if (b.done) return void (job = null);
      f.setTool('sponge');
      const s = onPlane(p, CHORE.sink.at.clone().setY(0.84), up);
      if (s) tool.at(s, up, true);
      b.left = Math.max(0, b.left - move * 1.6);
      ctx.items.dirt(b.obj, b.left);
      ctx.fx.sink(0.4, 1 - b.left, 0.8);
      scrub('scrub', 0.7);
      if ((foam += move) > 0.05) {
        foam = 0;
        ctx.fx.burst('foam', CHORE.sink.at, 5);
      }
      if (b.left <= 0) {
        f.kit.later(f.washed(b));
        job = null;
        ctx.fx.sink(0.1, 0.1, 0.4);
      }
    } else if (job?.k === 'chore') {
      const c = CHORE[job.q.c.id];
      f.setTool(c.tool);
      const s = onPlane(p, c.at, c.n);
      if (c.tool === 'plunger') {
        // качок — смена направления после заметного хода
        const d = Math.sign(p.dy);
        pump += Math.abs(p.dy);
        tool.at(c.at, c.n, d > 0);
        if (d && d !== dir && pump > 26) {
          dir = d;
          pump = 0;
          ctx.audio.play('plunge', { rate: 0.9 + job.q.k * 0.3 });
          ctx.fx.burst('drops', c.at, 6);
          f.chore(job.q, 0.09);
        }
      } else {
        if (s) tool.at(s, c.n, true);
        scrub('scrub', 0.7);
        f.chore(job.q, move * 0.7);
      }
      if (job.q.k >= 1) job = null;
    } else if (job?.k === 'piece') {
      const h = p.ray.intersectObject(f.piece.target(f.stage), true)[0];
      const t = f.party.piece.steps[f.stage]?.tool ?? 'hand';
      f.setTool(t);
      if (h) {
        tool.at(h.point, h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : up, true);
        if ((foam += move) > 0.08) {
          foam = 0;
          ctx.fx.burst('crumbs', h.point, 5);
          ctx.audio.play(t === 'scraper' ? 'scrape' : t === 'sponge' ? 'wipe' : 'peel');
        }
      }
      f.kit.later(f.pieceWork(move * 1.3));
      if (f.busy) job = null;
    }
  }
  return {
    grab(p) {
      f.poke();
      job = find(p);
      pump = dir = 0;
      return !!job;
    },
    down(p) {
      if (job?.k === 'pick') {
        f.setTool('hand');
        pick(p);
      } else if (job?.k === 'wipe') wipe(p.ray.ray, 0);
      else if (job?.k === 'piece') f.kit.later(f.pieceWork(0.12));
    },
    move(p) {
      if (job?.k === 'pick') pick(p);
      else if (job?.k === 'wipe') stroke(p);
      else work(p);
    },
    up() {
      job = null;
      tool.hide();
      if (noise) {
        ctx.audio.loop('scrub', 0);
        ctx.audio.loop('mop', 0);
        noise = 0;
      }
    },
  };
}
