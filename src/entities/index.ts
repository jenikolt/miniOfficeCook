// Сущности: люди, техника, инструменты уборки.
import type { Ctx, Part } from '../core/types';
import { createEquip } from './equip';
import { People } from './people';
import { createTool } from './tool';
export function createEntities(ctx: Ctx): Part {
  const people = new People(ctx),
    equip = createEquip(ctx, people),
    tool = createTool(ctx);
  ctx.entities = { people, equip: equip.api, tool: tool.api };
  return {
    update(dt, t) {
      people.update(dt);
      equip.update(dt, t);
      tool.update(dt);
    },
  };
}
