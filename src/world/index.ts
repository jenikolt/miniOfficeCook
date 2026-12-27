// Архитектор: оболочка комнаты и офиса, окна, неподвижная мебель, эффекты (ctx.fx). Устройство — docs/WORLD.md.
import type { Ctx, Part } from '../core/types';
import { buildDetails } from './details';
import { buildFurniture } from './furniture';
import { createFx } from './fx';
import { createZones, flushClear } from './kit';
import { buildPartition } from './partition';
import { buildShell } from './shell';
import { buildWindows } from './windows';
export function createWorld(ctx: Ctx): Part {
  const zones = createZones(ctx);
  const shell = buildShell(ctx, zones);
  buildPartition(ctx, zones);
  const windows = buildWindows(ctx, zones);
  const chairs = buildFurniture(ctx, zones),
    details = buildDetails(ctx, zones),
    fx = createFx(ctx);
  flushClear();
  return {
    update(dt, t) {
      shell();
      windows(dt);
      chairs();
      details();
      fx(dt, t);
    },
  };
}
