// Техника кухни: холодильники, микроволновка, ведро, кран, мелочь на столешнице. Кофемашина и пакет — в своих файлах.
import * as THREE from 'three';
import { AT, FRIDGE, type FridgeId } from '../core/layout';
import { ease, tween } from '../core/anim';
import type { Ctx, Equip } from '../core/types';
import { createCoffee } from './coffee';
import { createBag } from './bag';
import { label } from './label';
import { dyn, meld, node, take, type Rough } from './mix';
import type { People } from './people';
const RAD = Math.PI / 180;
/** Подвижная створка: новое движение подхватывает с текущего места, старые обещания завершаются. */
export class Hinge {
  k = 0;
  private id = 0;
  constructor(private set: (k: number) => void) {}
  to(v: number, sec: number, e = ease.io): Promise<void> {
    const me = ++this.id,
      a = this.k;
    if (Math.abs(a - v) < 1e-3) return Promise.resolve();
    return tween(sec * Math.max(0.35, Math.min(1, Math.abs(v - a))), q => {
      if (me !== this.id) return;
      this.k = a + (v - a) * q;
      this.set(this.k);
    }, e);
  }
}
export function createEquip(ctx: Ctx, people: People): { api: Equip; update(dt: number, t: number): void } {
  const { fixed, live, mats } = ctx,
    put = (o: THREE.Object3D, at: readonly number[], to: THREE.Object3D = fixed) => {
      o.position.set(at[0], at[1], at[2]);
      to.add(o);
      return o;
    };
  // ── холодильники ──
  const cold = {} as Record<FridgeId, { door: Hinge; freezer: Hinge }>;
  for (const f of ['left', 'right'] as const) {
    const L = f === 'left',
      s = L ? 1 : -1,
      m = put(
        take(ctx, 'fridge_' + f, r => {
          const leaf = (h: number) => (q: Rough) => q.box('fridgeRed', 0.7, h, 0.06, s * 0.35, 0, 0.03).box('chrome', 0.03, Math.min(0.4, h * 0.5), 0.04, s * 0.63, h * 0.2, 0.08);
          const part = (h: number) => take(ctx, '—', leaf(h));
          r.box('fridgeRed', 0.7, 1.85, 0.03, 0, 0, -0.32).box('fridgeRed', 0.05, 1.85, 0.6, -0.325, 0, -0.02).box('fridgeRed', 0.05, 1.85, 0.6, 0.325, 0, -0.02);
          r.box('fridgeRed', 0.7, 0.07, 0.6, 0, 1.78, -0.02).box('fridgeRed', 0.7, 0.14, 0.6, 0, 0, -0.02).box('fridgeInside', 0.6, 0.05, 0.56, 0, 0.55, -0.02);
          for (const y of [0.64, 0.92, 1.2, 1.48]) r.box('glassFrost', 0.6, 0.008, 0.54, 0, y - 0.008, -0.02);
          return r.sub('bulb', 0, 1.76, -0.2, take(ctx, '—', q => q.box('glowFridge', 0.16, 0.02, 0.06))).sub('door', -s * 0.35, 0.58, 0.28, part(1.26)).sub('freezer', -s * 0.35, 0.09, 0.28, part(0.47));
        }),
        FRIDGE[f],
      );
    m.name = 'fridge_' + f;
    const door = node(m, 'door'),
      ice = node(m, 'freezer'),
      bulb = node(m, 'bulb');
    meld(door, ['fridgeRed', 'chrome']);
    meld(ice, ['fridgeRed', 'chrome']);
    bulb.visible = false;
    // свет внутри: мягкое пятно на задней стенке дешевле настоящей лампы
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.16), glow());
    wash.position.set(0, 1.18, -0.255);
    wash.renderOrder = 3;
    dyn(wash).visible = false;
    m.add(wash);
    // у левого рядом стена офиса: дальше 95° ручка упрётся
    const wide = (L ? -95 : 110) * RAD;
    cold[f] = {
      door: new Hinge(k => {
        door.rotation.y = wide * k;
        bulb.visible = wash.visible = k > 0.03;
        (wash.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k * 1.6) * 0.34;
        ctx.shadowsDirty();
      }),
      freezer: new Hinge(k => {
        ice.rotation.y = wide * k;
        ctx.shadowsDirty();
      }),
    };
  }
  // тяжёлая дверь: уплотнитель отлипает, разгон, мягкий доводчик
  const heavy = (k: number) => (k < 0.12 ? k * 0.25 : 0.03 + 0.97 * ease.out((k - 0.12) / 0.88)),
    slam = (k: number) => (k < 0.8 ? Math.pow(k / 0.8, 1.7) : 1 - Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.025);
  // ── микроволновка ──
  const micro = put(
      take(ctx, 'microwave', r => {
        r.box('plasticWhite', 0.5, 0.03, 0.38).box('plasticWhite', 0.5, 0.03, 0.38, 0, 0.27, 0).box('plasticWhite', 0.02, 0.3, 0.38, -0.24, 0, 0).box('plasticWhite', 0.12, 0.3, 0.38, 0.19, 0, 0).box('grey', 0.5, 0.3, 0.02, 0, 0, -0.18);
        r.sub('plate', -0.05, 0.04, 0, take(ctx, '—', q => q.cyl('glassFrost', 0.13, 0.13, 0.008)));
        r.sub('glow', -0.05, 0.26, 0, take(ctx, '—', q => q.box('glowMicro', 0.2, 0.01, 0.2)));
        r.sub('door', -0.25, 0, 0.19, take(ctx, '—', q => q.box('plasticBlack', 0.38, 0.04, 0.02, 0.19, 0.01, 0).box('plasticBlack', 0.38, 0.04, 0.02, 0.19, 0.25, 0).box('glass', 0.38, 0.22, 0.01, 0.19, 0.04, 0).box('chrome', 0.015, 0.2, 0.03, 0.35, 0.05, 0.02)));
        return r.sub('screen', 0.19, 0.24, 0.192);
      }),
      AT.micro,
      live,
    ) as THREE.Group,
    mDoor = node(micro, 'door'),
    plate = node(micro, 'plate'),
    mGlow = node(micro, 'glow'),
    mScreen = node(micro, 'screen'),
    mText = label(0.1, 0.035, 192, 68, '#0c1512', '#6dffb0');
  micro.name = 'microwave';
  meld(mDoor);
  meld(plate);
  meld(micro, ['plasticWhite']);
  mScreen.add(mText.mesh);
  mText.set('12:00');
  mGlow.visible = false;
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.22), glow(0xffb95a));
  inner.position.set(mGlow.position.x, 0.15, -0.16);
  inner.visible = false;
  micro.add(inner);
  const mHinge = new Hinge(k => {
    mDoor.rotation.y = -112 * RAD * k;
    mGlow.visible = inner.visible = run || k > 0.08;
    (inner.material as THREE.MeshBasicMaterial).opacity = run ? 0.75 : 0.3;
    ctx.shadowsDirty();
  });
  let run = false,
    food: THREE.Object3D | null = null,
    spin = 0,
    jolt = 0;
  // ── ведро с крышкой, чайник, поднос, ведро уборщицы ──
  const bin = put(take(ctx, 'bin', r => r.cyl('inox', 0.19, 0.17, 0.54, 0, 0, 0, 20).sub('lid', 0, 0.54, -0.18, take(ctx, '—', q => q.cyl('plasticBlack', 0.19, 0.2, 0.05, 0, 0, 0.18, 20)))), AT.bin),
    lid = node(bin, 'lid');
  bin.name = 'bin';
  meld(lid);
  const lidY = lid.rotation.x,
    binHinge = new Hinge(k => {
      lid.rotation.x = lidY - 74 * RAD * k;
      ctx.shadowsDirty();
    });
  put(take(ctx, 'mug_tray', r => r.box('steel', 0.34, 0.012, 0.28).box('steel', 0.34, 0.02, 0.01, 0, 0, 0.14)), AT.mugs).name = 'mug_tray';
  put(take(ctx, 'kettle', r => r.cyl('steel', 0.065, 0.085, 0.2, 0, 0.02, 0, 20).cyl('plasticBlack', 0.09, 0.09, 0.02)), AT.kettle).name = 'kettle';
  const bucket = meld(take(ctx, 'bucket', r => r.cyl('plasticBlue', 0.16, 0.12, 0.3, 0, 0, 0, 18)));
  put(bucket, [3.2, 0, -1.72], live).name = 'bucket';
  bucket.visible = false;
  ctx.events.on('mode', e => (bucket.visible = e.mode === 'clean'));
  // ── кран: модель ставит архитектор, струя наша ──
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.006, 1, 8, 1, true).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ name: 'jet', color: 0xd6eef8, transparent: true, opacity: 0.62, roughness: 0.08, depthWrite: false })),
    nozzle = new THREE.Vector3(AT.sink[0], 1.07, -2.13);
  jet.visible = false;
  jet.renderOrder = 6;
  live.add(dyn(jet));
  let lever: THREE.Object3D | null | undefined,
    flow = 0,
    flowTo = 0;
  const findTap = () => {
      const f = ctx.scene.getObjectByName('faucet');
      lever = f?.getObjectByName('lever') ?? null;
      f?.getObjectByName('nozzle')?.getWorldPosition(nozzle);
    },
    coffee = createCoffee(ctx, put),
    bag = createBag(ctx, people),
    v = new THREE.Vector3();
  const api: Equip = {
    fridge: (f, open) => cold[f].door.to(open ? 1 : 0, open ? 0.85 : 0.55, open ? heavy : slam),
    freezer(f, open) {
      ctx.audio.play('freezer', { pos: v.set(...FRIDGE[f]) });
      return cold[f].freezer.to(open ? 1 : 0, open ? 0.7 : 0.5, open ? heavy : slam);
    },
    micro: {
      door: open => mHinge.to(open ? 1 : 0, open ? 0.42 : 0.32, open ? ease.out : slam),
      put(o) {
        if (o === food) return;
        if (food?.parent === plate) food.removeFromParent();
        food = o;
        if (!o) return;
        plate.add(o);
        o.position.set(0, 0.012, 0);
        o.rotation.set(0, 0, 0);
      },
      run(on) {
        run = on;
        mGlow.visible = inner.visible = on || mHinge.k > 0.08;
        (inner.material as THREE.MeshBasicMaterial).opacity = on ? 0.75 : 0.3;
      },
      display: t => mText.set(t),
      boom() {
        run = false;
        jolt = 1;
        v.set(AT.micro[0] - 0.05, AT.micro[1] + 0.16, AT.micro[2] + 0.22);
        ctx.fx.burst('smoke', v, 14);
        ctx.fx.burst('spark', v, 16);
        void mHinge.to(1, 0.16, ease.out);
      },
    },
    coffee: coffee.api,
    faucet(on) {
      if (flowTo === +on) return;
      flowTo = +on;
      ctx.audio.loop('water', on ? 0.8 : 0);
    },
    binLid: open => binHinge.to(open ? 1 : 0, open ? 0.3 : 0.38, open ? ease.back : ease.bounce),
    bag: bag.set,
    bagOut: bag.out,
    bagMouth: bag.mouth,
  };
  return {
    api,
    update(dt, t) {
      if (run) {
        spin += dt * 1.3;
        plate.rotation.y = spin;
        micro.position.y = AT.micro[1] + Math.sin(t * 95) * 0.0006;
      }
      if (jolt > 0) {
        // коробка подпрыгивает и дрожит, пока не успокоится
        jolt = Math.max(0, jolt - dt * 1.15);
        const j = jolt * jolt;
        micro.position.y = AT.micro[1] + Math.abs(Math.sin((1 - jolt) * 14)) * 0.075 * j;
        micro.rotation.set(Math.sin(jolt * 31) * 0.05 * j, Math.sin(jolt * 23) * 0.07 * j, Math.sin(jolt * 27) * 0.06 * j);
        ctx.shadowsDirty();
      }
      if (flow !== flowTo) {
        if (lever === undefined) findTap();
        flow = flowTo > flow ? Math.min(1, flow + dt * 4) : Math.max(0, flow - dt * 5);
        if (lever) lever.rotation.z = -0.55 * flow;
        jet.visible = flow > 0;
      }
      if (flow > 0) {
        const top = nozzle.y,
          drop = (top - 0.78) * Math.min(1, flow * 1.6);
        jet.position.copy(nozzle);
        jet.scale.set(flow * (1 + Math.sin(t * 31) * 0.08), Math.max(0.01, drop), flow * (1 + Math.cos(t * 27) * 0.08));
        jet.rotation.y = t * 3;
      }
      coffee.update(dt, t);
      bag.update(dt);
    },
  };
  /** Мягкое пятно света: к краям прозрачное. */
  function glow(color = 0xf2fbff) {
    return new THREE.MeshBasicMaterial({ name: 'wash', color, map: spot(), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  function spot() {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!,
      g = x.createRadialGradient(32, 32, 4, 32, 32, 34);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (tex = new THREE.CanvasTexture(c));
  }
}
let tex: THREE.CanvasTexture | null = null;
