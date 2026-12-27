// Декоратор А: бумага, доска, магниты, ёлка, растения, вещи на столах. Порядок сборки: атласы, комнаты, слияние.
import type { Ctx, Part } from '../core/types';
import type { FridgeId } from '../core/layout';
import { createBoard } from './board';
import { createClock } from './clock';
import { dressDoor } from './fridge';
import { Lights } from './garland';
import { Kit } from './kit';
import { buildKitchen } from './kitchen';
import { buildOffice } from './office';
import { createMaker } from './paper';
import { createTree } from './tree';
export function createDecor(ctx: Ctx): Part {
  const kit = new Kit(ctx),
    maker = createMaker(ctx),
    lights = new Lights(kit),
    treeLights = new Lights(kit);
  ctx.paper = { make: maker.make, board: createBoard(kit) };
  const clock = createClock(kit);
  const tree = createTree(kit, treeLights).root;
  treeLights.build(ctx, tree);
  buildKitchen(kit, lights);
  const screens = buildOffice(kit, lights);
  lights.build(ctx);
  kit.finish();
  let doors = false,
    treeShown = true;
  return {
    update(dt, t) {
      if (!doors) {
        // все модули собраны: двери холодильников уже на местах и закрыты
        doors = true;
        for (const id of ['left', 'right'] as FridgeId[]) dressDoor(kit, id, ctx.scene.getObjectByName('fridge_' + id)?.getObjectByName('door') ?? null);
      }
      clock(dt, t);
      lights.update(t, ctx.env.mood);
      treeLights.update(t, ctx.env.mood);
      // ёлку спрятали или вернули — тень на полу тоже
      if (tree.visible !== treeShown) {
        treeShown = tree.visible;
        ctx.shadowsDirty();
      }
      screens(ctx.env.mood);
    },
  };
}
