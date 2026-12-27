// Мусорный пакет у стола: пухнет, пружинит от каждого попадания; полный Зина уносит за дверь.
import * as THREE from 'three';
import { SPOTS } from '../core/layout';
import { damp, ease, tween } from '../core/anim';
import type { Ctx } from '../core/types';
import { dyn, meld, node, take } from './mix';
import type { People } from './people';
const HOME = new THREE.Vector3(1.78, 0, 1.02);
export function createBag(ctx: Ctx, people: People) {
  const root = dyn(new THREE.Group()),
    m = take(ctx, 'bag', r =>
      r
        .sub('body', 0, 0, 0, take(ctx, '—', q => q.add('plasticBlack', new THREE.SphereGeometry(0.2, 16, 12).scale(1, 1.1, 1), 0, 0.21, 0)))
        .sub('rim', 0, 0.4, 0, take(ctx, '—', q => q.add('plasticBlack', new THREE.TorusGeometry(0.13, 0.018, 6, 20).rotateX(Math.PI / 2)))),
    ),
    body = node(m, 'body'),
    rim = node(m, 'rim'),
    rimY = rim.position.y,
    tied = take(ctx, 'bag_tied', r => r.add('plasticBlack', new THREE.SphereGeometry(0.19, 16, 12), 0, 0.19, 0).cyl('plasticBlack', 0.05, 0.02, 0.09, 0, 0.36, 0)),
    mouth = new THREE.Vector3();
  meld(body);
  meld(rim);
  meld(tied);
  root.add(m);
  root.position.copy(HOME);
  root.visible = tied.visible = false;
  ctx.live.add(root, dyn(tied));
  let fill = 0,
    want = 0,
    wob = 0,
    vel = 0,
    busy = false,
    /** Что попросили, пока пакет несли. */
    next: number | null | undefined;
  const show = () => {
    const tall = 0.62 + 0.38 * fill + wob,
      fat = 0.74 + 0.26 * fill - wob * 0.5;
    body.scale.set(fat, tall, fat);
    rim.position.y = rimY * tall;
    rim.scale.set(1, 1, 1);
  };
  show();
  // методы раздают поштучно, поэтому обращаемся по имени, а не через this
  const api = {
    set(k: number | null) {
      if (busy) return void (next = k);
      if (k === null) root.visible = false;
      else {
        if (!root.visible || k < want - 0.4) {
          fill = k;
          root.scale.setScalar(0.01);
          void tween(0.4, q => root.scale.setScalar(Math.max(0.01, q)), ease.back);
        }
        if (k > want) vel -= 1.6;
        want = k;
        root.visible = true;
      }
      ctx.shadowsDirty();
    },
    mouth: () => mouth.set(root.position.x, rimY * (0.62 + 0.38 * want) + 0.03, root.position.z).clone(),
    async out() {
      if (busy || !root.visible) return;
      busy = true;
      next = undefined;
      const here = people.where('zina'),
        z = people.all.get('zina')!;
      if (!here) people.place('zina', 'center');
      // горловина стягивается, пакет завязан
      await tween(0.35, k => {
        rim.scale.set(1 - 0.75 * k, 1 + k, 1 - 0.75 * k);
        body.scale.y *= 1 + 0.004 * Math.sin(k * 20);
      });
      root.visible = false;
      tied.visible = true;
      tied.position.copy(root.position);
      tied.scale.setScalar(0.7 + 0.3 * want);
      people.act('zina', 'idle');
      await people.reach('zina', [2.15, 1.25], Math.atan2(HOME.x - 2.15, HOME.z - 1.25));
      const from = tied.position.clone();
      await tween(0.3, k => tied.position.lerpVectors(from, z.root.position, k * 0.5).setY(Math.sin(k * Math.PI) * 0.2 + 0.25 * k));
      tied.position.set(0, 0, 0);
      people.hold('zina', tied);
      people.act('zina', 'carry');
      const s = SPOTS.aisle.at;
      await people.reach('zina', [s[0] - 1.35, s[1]], -Math.PI / 2, 1.45);
      people.hold('zina', null);
      tied.visible = false;
      ctx.live.add(tied);
      people.act('zina', 'idle');
      busy = false;
      want = fill = 0;
      const k = next;
      next = undefined;
      if (k !== undefined) api.set(k);
      // обратно — своим ходом, новый пакет уже ждёт
      await people.go('zina', here && here !== 'aisle' ? here : 'center');
    },
    update(dt: number) {
      if (!root.visible) return;
      const was = fill;
      fill = damp(fill, want, 7, dt);
      vel += (-wob * 260 - vel * 13) * Math.min(dt, 0.033);
      wob += vel * Math.min(dt, 0.033) * 0.35;
      if (Math.abs(vel) > 1e-3 || Math.abs(was - fill) > 1e-4) {
        show();
        ctx.shadowsDirty();
      }
    },
  };
  return api;
}
