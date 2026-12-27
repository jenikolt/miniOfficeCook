// Свет: одно солнце с тенью, небо и формулы из shade.ts (лампа, гирлянда, окна, холодильники). Обед — ровный белый, утро — синее, к концу уборки светает.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { AT, OFFICE, POSES, ROOM, type V3 } from '../core/layout';
import { A, ART } from './shared';
import { createEnvs, type EnvName } from './env';

interface Mood {
  sun: number;
  sunK: number;
  /** Направление НА источник. */
  dir: V3;
  sky: number;
  ground: number;
  hemi: number;
  fill: number;
  fillK: number;
  env: number;
  tint: number;
  win: number;
  winK: number;
  lamp: number;
  office: number;
  tree: number;
  bulb: number;
}
/** Настройка света; на съёмке правится через scene.userData.light. */
export const LOOK: Record<'day' | 'night' | 'dawn', Mood> & { lampColor: number; close: number } = {
  // пасмурный полдень: мягкий верхний свет, слабая тень, белый холодок из окон
  day: { sun: 0xfff9f2, sunK: 1.45, dir: [0.34, 1.0, 0.5], sky: 0xf2f6fb, ground: 0xb3aba0, hemi: 0.85, fill: 0xfbfcff, fillK: 0.66, env: 0.46, tint: 0xffffff, win: 0xdcecff, winK: 4.5, lamp: 0.55, office: 1, tree: 0.05, bulb: 0.7 },
  // до рассвета: из окна синева, горят лампа и ёлка
  night: { sun: 0x7ea2f0, sunK: 1.7, dir: [0.86, 0.5, 0.08], sky: 0x5a7cc4, ground: 0x2c2a38, hemi: 0.66, fill: 0x8ba5e6, fillK: 0.42, env: 0.55, tint: 0xffffff, win: 0x5f8cf0, winK: 5, lamp: 15, office: 0.04, tree: 0.9, bulb: 2.4 },
  // рассвет: низкое розовое солнце сквозь окно
  dawn: { sun: 0xffc08a, sunK: 6.5, dir: [0.9, 0.37, 0.06], sky: 0xc9cdea, ground: 0x8d7a6c, hemi: 1.2, fill: 0xf8e6de, fillK: 0.8, env: 0.8, tint: 0xffe6da, win: 0xffd0b4, winK: 7, lamp: 3.2, office: 0.04, tree: 0.4, bulb: 1.6 },
  lampColor: 0xffd3a2,
  /** Крупный план утром чуть подсвечен: грязь должна читаться. */
  close: 0.55,
};
const BOX = [OFFICE.x0 - 0.3, -0.35, ROOM.z0 - 0.3, ROOM.x1 + 0.3, ROOM.h + 0.1, ROOM.z1 + 0.4] as const;
export interface LightRig {
  update(dt: number, t: number): void;
}
export function createLights(ctx: Ctx): LightRig {
  const { scene, env, quality: q } = ctx,
    sun = new THREE.DirectionalLight(0xffffff, 1),
    hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1),
    cam = sun.shadow.camera,
    envs = createEnvs(ctx.renderer);
  scene.userData.light = LOOK;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(q.shadow);
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target, hemi);

  const c1 = new THREE.Color(),
    c2 = new THREE.Color(),
    v = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    last = new THREE.Vector3(),
    view = new THREE.Matrix4(),
    inv = new THREE.Matrix4(),
    lo = new THREE.Vector3(),
    hi = new THREE.Vector3(),
    zero = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  let envName: EnvName | '' = '',
    first = true,
    close = 0;
  const doors: { o: THREE.Object3D | null; k: number }[] = [
      { o: null, k: 0 },
      { o: null, k: 0 },
    ],
    micro: { o: THREE.Object3D | null; k: number } = { o: null, k: 0 };
  /** Смесь трёх обстановок: обед → ночь по mood, ночь → рассвет по dawn. */
  const num = (k: 'sunK' | 'hemi' | 'fillK' | 'env' | 'winK' | 'lamp' | 'office' | 'tree' | 'bulb') => {
    const n = LOOK.night[k] + (LOOK.dawn[k] - LOOK.night[k]) * env.dawn;
    return LOOK.day[k] + (n - LOOK.day[k]) * env.mood;
  };
  const col = (k: 'sun' | 'sky' | 'ground' | 'fill' | 'tint' | 'win') =>
    c1.set(LOOK.day[k]).lerp(c2.set(LOOK.night[k]).lerp(c3.set(LOOK.dawn[k]), env.dawn), env.mood);
  const c3 = new THREE.Color();
  /** Рамка теней — точно по макету. */
  const fit = () => {
    for (let i = 0; i < 3; i++) {
      const n = LOOK.night.dir[i] + (LOOK.dawn.dir[i] - LOOK.night.dir[i]) * env.dawn;
      dir.setComponent(i, LOOK.day.dir[i] + (n - LOOK.day.dir[i]) * env.mood);
    }
    dir.normalize();
    if (dir.distanceToSquared(last) < 1e-6) return;
    last.copy(dir);
    view.lookAt(dir, zero, up);
    inv.copy(view).invert();
    lo.setScalar(1e9);
    hi.setScalar(-1e9);
    for (let i = 0; i < 8; i++) {
      v.set(BOX[i & 1 ? 3 : 0], BOX[i & 2 ? 4 : 1], BOX[i & 4 ? 5 : 2]).applyMatrix4(inv);
      lo.min(v);
      hi.max(v);
    }
    const w = (hi.x - lo.x) / 2,
      h = (hi.y - lo.y) / 2,
      deep = hi.z - lo.z;
    v.copy(lo).add(hi).multiplyScalar(0.5).applyMatrix4(view);
    sun.target.position.copy(v);
    sun.position.copy(v).addScaledVector(dir, deep / 2 + 2);
    cam.left = -w;
    cam.right = w;
    cam.top = h;
    cam.bottom = -h;
    cam.near = 0.5;
    cam.far = deep + 4;
    cam.updateProjectionMatrix();
    sun.shadow.normalBias = Math.min(0.05, ((2 * Math.max(w, h)) / q.shadow) * 1.6);
    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    ctx.shadowsDirty();
  };
  /** Прозрачное и светящееся тени не отбрасывает, иначе окна закрывают солнце. Заодно находим дверцы. */
  const survey = () => {
    scene.traverse(o => {
      const m = o as THREE.Mesh,
        a = m.material as THREE.Material;
      if (m.isMesh && a && !Array.isArray(a) && (a.transparent || a.name === 'glowLamp')) m.castShadow = false;
      if (o.name === 'fridge_left') doors[0].o ??= o.getObjectByName('door') ?? null;
      if (o.name === 'fridge_right') doors[1].o ??= o.getObjectByName('door') ?? null;
      if (o.name === 'microwave') micro.o ??= o.getObjectByName('glow') ?? null;
    });
  };
  let tree: THREE.Object3D | null = null;
  return {
    update(dt, t) {
      if (first) {
        first = false;
        survey();
      }
      fit();
      sun.color.copy(col('sun'));
      sun.intensity = num('sunK');
      // пасмурный свет мягче утреннего луча
      sun.shadow.radius = 4.5 - env.mood * 2;
      hemi.color.copy(col('sky'));
      hemi.groundColor.copy(col('ground'));
      hemi.intensity = num('hemi');
      scene.environmentIntensity = num('env');
      const want: EnvName = env.mood > 0.5 ? 'night' : 'day';
      if (want !== envName) scene.environment = envs[(envName = want)];
      const near = POSES[ctx.rig.pose].w < 2.6 ? 1 : 0;
      close += (near - close) * Math.min(1, dt * 3);
      ART[A.ENV].set(env.mood, env.dawn, 0.55 + 0.45 * env.mood, t % 1000);
      v.set(0.3, 0.62, 0.8).normalize();
      ART[A.FILL].set(v.x, v.y, v.z, (num('fillK') + LOOK.close * close * env.mood) * Math.PI * 0.5);
      col('fill');
      // на крупном плане утренняя подсветка почти белая: видно, что отмыто
      c1.lerp(c2.set(0xffeede), close * env.mood * 0.6);
      ART[A.FCOL].set(c1.r, c1.g, c1.b, 0);
      ART[A.LAMP].set(AT.lamp[0], AT.lamp[1] + 0.12, AT.lamp[2], num('lamp'));
      c1.set(LOOK.lampColor);
      ART[A.LCOL].set(c1.r, c1.g, c1.b, num('office'));
      col('win');
      ART[A.WIN].set(c1.r, c1.g, c1.b, num('winK'));
      // ёлку могли унести в раковину: отсвет уходит вместе с ней
      tree ??= ctx.scene.getObjectByName('tree') ?? null;
      ART[A.TREE].set(AT.tree[0], 0.95, AT.tree[2], tree?.visible === false ? 0 : num('tree'));
      for (const d of doors) d.k = d.o ? THREE.MathUtils.smoothstep(Math.abs(d.o.rotation.y), 0.05, 0.9) : 0;
      micro.k += ((micro.o?.visible ? 1 : 0) - micro.k) * Math.min(1, dt * 10);
      ART[A.BULB].set(doors[0].k, doors[1].k, num('bulb'), micro.k * 0.35);
      col('tint');
      ART[A.ETINT].set(c1.r, c1.g, c1.b, 1);
    },
  };
}
