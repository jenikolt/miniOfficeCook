import * as THREE from 'three';
import type { Ctx, Part } from '../core/types';
import { createEnvs } from './env';
import { createMats } from './materials';
/** Художник: материалы, свет, фон, пятна. Кадр собирает post.ts. Пока — основа ведущего. */
export function createArt(ctx: Ctx): Part {
  ctx.mats = createMats(ctx);
  const envs = createEnvs(ctx.renderer),
    sun = new THREE.DirectionalLight(0xfff0dc, 2.4),
    hemi = new THREE.HemisphereLight(0xeaf2ff, 0x9a8f80, 0.7);
  sun.position.set(6, 9, 6);
  sun.target.position.set(-1.9, 0, -0.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(ctx.quality.shadow);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 0.5, far: 25 });
  ctx.scene.add(sun, sun.target, hemi);
  ctx.scene.environment = envs.day;
  ctx.scene.environmentIntensity = 0.6;
  return {
    update() {
      sun.intensity = 2.4 - ctx.env.mood * 1.8;
    },
  };
}
