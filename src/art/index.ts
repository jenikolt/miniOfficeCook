import * as THREE from 'three';
import type { Ctx, Part } from '../core/types';
import { createBackdrop } from './backdrop';
import { createLights } from './lights';
import { createMats } from './materials';
import { patchStandard } from './shade';
import { createStains } from './stains';
/** Картинки с готовым цветом; остальные текстуры — служебные карты. */
const PICTURES = ['view_city', 'poster', 'calendar', 'photo'];
/** Художник: материалы, свет, фон, пятна. Кадр собирает post.ts. */
export function createArt(ctx: Ctx): Part {
  for (const n of PICTURES) {
    const t = ctx.assets.texture(n);
    if (!t) continue;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  }
  // правка шейдера — до первой компиляции
  patchStandard(n => ctx.assets.texture(n));
  ctx.mats = createMats(ctx);
  ctx.stains = createStains(ctx);
  const lights = createLights(ctx);
  createBackdrop(ctx);
  return { update: (dt, t) => lights.update(dt, t) };
}
