// Кофемашина: зёрна и молоко убывают на глазах, стаканчики считаны, варка трясёт корпус, льёт и пускает пар.
import * as THREE from 'three';
import { AT } from '../core/layout';
import { damp, ease, tween } from '../core/anim';
import type { Ctx, Equip } from '../core/types';
import { Hinge } from './equip';
import { label } from './label';
import { dyn, meld, node, take } from './mix';
export function createCoffee(ctx: Ctx, put: (o: THREE.Object3D, at: readonly number[], to?: THREE.Object3D) => THREE.Object3D) {
  const { live } = ctx,
    m = put(
      take(ctx, 'coffee_machine', r => {
        r.box('plasticBlack', 0.34, 0.44, 0.24, -0.03, 0, -0.1).box('plasticBlack', 0.34, 0.03, 0.42, -0.03, 0, 0).cyl('clearPlastic', 0.13, 0.1, 0.12, -0.03, 0.45, -0.05).box('clearPlastic', 0.08, 0.16, 0.16, 0.17, 0.05, 0.03);
        r.sub('beans', -0.03, 0.45, -0.05, take(ctx, '—', q => q.cyl('foodDark', 0.115, 0.095, 0.1)));
        r.sub('milk', 0.17, 0.06, 0.03, take(ctx, '—', q => q.box('foodWhite', 0.07, 0.13, 0.14)));
        r.sub('tray', -0.03, 0, 0.1, take(ctx, '—', q => q.box('steel', 0.3, 0.05, 0.2, 0, 0.03, 0)));
        r.sub('spout', -0.03, 0.2, 0.1, take(ctx, '—', q => q.box('chrome', 0.08, 0.05, 0.06)));
        return r.sub('screen', -0.03, 0.4, 0.03);
      }),
      AT.coffee,
      live,
    ),
    n = (k: string) => node(m, k),
    beans = n('beans'),
    milk = n('milk'),
    tray = n('tray'),
    spout = n('spout'),
    screen = n('screen'),
    text = label(0.12, 0.05, 240, 100, '#0d1a26', '#a9dcff'),
    trayZ = tray.position.z,
    y0 = m.position.y;
  m.name = 'coffee_machine';
  // гуща: горка в поддоне растёт
  const mud = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.55, 0.85), ctx.mats.get('foodDark'));
  dyn(mud).castShadow = true;
  for (const o of [beans, milk, tray, spout]) meld(o);
  const body = m.getObjectByName('body');
  if (body && body !== m) meld(body, ['fridgeRed'], [screen]);
  meld(m, ['fridgeRed'], body ? [body] : []);
  tray.add(mud);
  mud.position.set(0, 0.045, -0.285);
  screen.add(text.mesh);
  text.mesh.position.z = 0.001;
  // стаканчики стойки — одним вызовом
  const block = put(
      take(ctx, 'cup_block', r => {
        r.cyl('plasticBlack', 0.05, 0.055, 0.02);
        for (let i = 0; i < 6; i++) r.sub('cup' + i, 0, 0.02 + i * 0.045, 0, take(ctx, '—', q => q.cyl('paper', 0.036, 0.026, 0.09)));
        return r;
      }),
      AT.cups,
    ) as THREE.Object3D,
    spots: THREE.Vector3[] = [];
  block.name = 'cup_block';
  block.updateMatrixWorld(true);
  let cupGeo: THREE.BufferGeometry | null = null,
    cupMat: THREE.Material | null = null;
  for (let i = 0; i < 6; i++) {
    const c = node(block, 'cup' + i);
    spots.push(c.getWorldPosition(new THREE.Vector3()));
    if (!i) {
      meld(c);
      const q = c.children.find(o => o.name === 'meld') as THREE.Mesh | undefined;
      cupGeo = q?.geometry ?? null;
      cupMat = q ? (q.material as THREE.Material) : null;
    }
  }
  for (let i = 0; i < 6; i++) block.getObjectByName('cup' + i)?.removeFromParent();
  const cups = cupGeo && cupMat ? new THREE.InstancedMesh(cupGeo, cupMat, 6) : null;
  if (cups) {
    const M = new THREE.Matrix4();
    spots.forEach((p, i) => cups.setMatrixAt(i, M.setPosition(p)));
    cups.castShadow = cups.receiveShadow = true;
    live.add(dyn(cups));
  }
  // стаканчик под носиком и две струйки
  const cup = cupGeo && cupMat ? new THREE.Mesh(cupGeo, cupMat) : new THREE.Mesh();
  const ink = ctx.mats.tint('liquidBrown', 0x4a2814) as THREE.MeshStandardMaterial,
    cream = ctx.mats.tint('foodWhite', 0xe8d6bd),
    jets = [-0.013, 0.013].map(x => {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0026, 1, 6, 1, true).translate(0, -0.5, 0), ink);
      j.position.x = x;
      return j;
    }),
    fill = new THREE.Mesh(new THREE.CircleGeometry(0.031, 16).rotateX(-Math.PI / 2), cream),
    under = dyn(new THREE.Group()),
    floor = 0.0692;
  under.add(cup, fill, ...jets);
  under.visible = false;
  m.add(under);
  spout.updateMatrixWorld(true);
  const tip = new THREE.Box3().setFromObject(spout);
  if (!tip.isEmpty()) {
    under.position.set((tip.min.x + tip.max.x) / 2 - m.position.x, 0, tip.max.z - 0.03 - m.position.z);
  }
  const drop = (tip.isEmpty() ? 0.2 : tip.min.y - m.position.y) + 0.004;
  cup.position.y = floor;
  const want = { beans: 1, milk: 1, tray: 0 },
    now = { beans: 1, milk: 1, tray: 0 };
  let shake = 0,
    pour = 0,
    stamp = 0;
  const level = () => {
    beans.scale.y = Math.max(0.02, now.beans);
    beans.visible = now.beans > 0.02;
    milk.scale.y = Math.max(0.02, now.milk);
    milk.visible = now.milk > 0.02;
    mud.scale.setScalar(Math.max(0.01, 0.25 + 0.75 * now.tray));
    mud.visible = now.tray > 0.03;
  };
  const slide = new Hinge(k => {
    tray.position.z = trayZ + 0.27 * k;
    ctx.shadowsDirty();
  });
  const pos = new THREE.Vector3(...AT.coffee),
    vent = new THREE.Vector3();
  text.set('КОФЕ?');
  const api: Equip['coffee'] = {
    level(s) {
      Object.assign(want, { beans: s.beans, milk: s.milk, tray: s.tray });
      if (cups) cups.count = Math.max(0, Math.min(6, Math.ceil(s.cups * 6 - 0.01)));
    },
    async brew(sec, withMilk) {
      const me = ++stamp,
        ok = () => me === stamp,
        grind = sec * 0.34,
        run = sec * (withMilk ? 0.4 : 0.6);
      under.visible = true;
      under.scale.setScalar(1);
      fill.visible = false;
      jets.forEach(j => (j.visible = false));
      text.set('МЕЛЕТ…');
      ctx.audio.loop('coffee', 1);
      cup.scale.setScalar(0.01);
      void tween(0.25, k => ok() && cup.scale.setScalar(Math.max(0.01, k)), ease.back);
      // помол: крупная дрожь
      await tween(grind, k => ok() && (shake = Math.min(1, Math.min(k, 1 - k) * 8) * 1), ease.lin);
      if (!ok()) return;
      text.set('ЛЬЁТ');
      ctx.audio.play('coffeePour', { pos });
      fill.visible = true;
      jets.forEach(j => (j.visible = true));
      vent.set(m.position.x + under.position.x, m.position.y + 0.17, m.position.z + under.position.z);
      await tween(run, k => {
        if (!ok()) return;
        shake = 0.22;
        pour = Math.min(1, k * 6, (1 - k) * 6);
        fill.position.y = floor + 0.02 + 0.055 * k;
        fill.scale.setScalar(0.8 + 0.2 * k);
        ctx.fx.steam('coffee', vent, 0.25 + 0.5 * k);
      }, ease.lin);
      if (!ok()) return;
      if (withMilk) {
        text.set('ПЕНА');
        ctx.audio.play('milkHiss', { pos });
        await tween(sec * 0.26, k => {
          if (!ok()) return;
          shake = 0.4 * (1 - k);
          pour = k < 0.8 ? 0.7 : 0;
          fill.position.y = floor + 0.075 + 0.012 * k;
          ctx.fx.steam('coffee', vent, 1 - k * 0.5);
        }, ease.lin);
      }
      if (!ok()) return;
      shake = pour = 0;
      jets.forEach(j => (j.visible = false));
      ctx.audio.loop('coffee', 0);
      text.set('ГОТОВО');
      // стаканчик постоит, пар растает — ждать этого не нужно
      void tween(2.6, k => ok() && ctx.fx.steam('coffee', vent, 0.5 * (1 - k)), ease.lin).then(() => {
        if (!ok()) return;
        ctx.fx.steam('coffee', vent, 0);
        text.set('КОФЕ?');
        void tween(0.25, k => ok() && under.scale.setScalar(Math.max(0.01, 1 - k))).then(() => ok() && (under.visible = false));
      });
    },
    display: t => text.set(t),
    trayOut: on => slide.to(on ? 1 : 0, 0.5, on ? ease.out : ease.io),
  };
  level();
  return {
    api,
    update(dt: number, t: number) {
      let moved = false;
      for (const k of ['beans', 'milk', 'tray'] as const)
        if (Math.abs(now[k] - want[k]) > 0.002) {
          now[k] = damp(now[k], want[k], 3, dt);
          moved = true;
        }
      if (moved) level();
      if (shake > 0) {
        m.position.y = y0 + Math.abs(Math.sin(t * 61)) * 0.0035 * shake;
        m.rotation.z = Math.sin(t * 73) * 0.006 * shake;
        m.rotation.x = Math.cos(t * 59) * 0.004 * shake;
        beans.rotation.y = Math.sin(t * 47) * 0.05 * shake;
        if (shake < 0.01) shake = 0;
      } else if (m.rotation.z) {
        m.rotation.set(0, 0, 0);
        m.position.y = y0;
      }
      if (under.visible)
        for (const j of jets) {
          const h = Math.max(0.002, drop - (fill.visible ? fill.position.y : floor));
          j.position.y = drop;
          j.scale.set(pour, h, pour);
          j.visible = pour > 0.02;
        }
    },
  };
}
