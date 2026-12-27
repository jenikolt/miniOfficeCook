// Предметы: еда, ёмкости, мусор, посуда, находки. Модели — набор items (tools/blender/i_*.py), здесь — склейка, наклейки, грязь.
import * as THREE from 'three';
import { WIDE } from '../core/looks';
import type { Ctx, Items, Look, Part, PieceId, V3 } from '../core/types';
import { createPaints, dress, flatten, type Flat } from './paint';
import { createPiece } from './pieces';
/** Где у ёмкости наклейка кругом: радиус стенки, чтобы бумага облегала банку. */
const ROUND: Partial<Record<Look, number>> = {
  jarPickles: 0.057, jarMystery: 0.057, jarJam: 0.045, jarSoup: 0.054, kefir: 0.045, babyPuree: 0.039, cola: 0.034, champagne: 0.044, ketchup: 0.034, mustard: 0.032, 
  yogurt: 0.042, noodles: 0.053, caviar: 0.055,
};
const LABEL: Partial<Record<Look, [number, number]>> = {
  pizzaBox: [0.16, 0.034], cake: [0.13, 0.045], babyPuree: [0.045, 0.024], syrok: [0.06, 0.022], jarJam: [0.052, 0.034], cola: [0.044, 0.03], mustard: [0.042, 0.024], ketchup: [0.042, 0.03],
  yogurt: [0.05, 0.026], candyBox: [0.12, 0.03], eggs: [0.11, 0.035], seregaBox: [0.086, 0.044], medicine: [0.07, 0.026], caviar: [0.06, 0.024], pot: [0.1, 0.036],
};
interface Meta {
  look: Look;
  flat: Flat;
  label?: THREE.Mesh;
  dirt?: THREE.MeshStandardMaterial;
  dirtMesh?: THREE.Mesh;
}
export function createItems(ctx: Ctx): Part {
  const paints = createPaints(),
    cache = new Map<string, Flat>(),
    metas = new WeakMap<THREE.Object3D, Meta>(),
    pieces = new Map<PieceId, ReturnType<typeof createPiece>>(),
    ticks: ((dt: number, t: number) => void)[] = [];
  const flat = (look: Look, tint?: number, open?: boolean) => {
    const key = `${look}|${tint ?? ''}|${open ? 1 : 0}`;
    let f = cache.get(key);
    if (!f) {
      if (ctx.assets.has(look)) f = flatten(ctx.assets.model(look), { tint, open });
      else {
        // модели ещё нет: коробка размером с ячейку, цвет по имени
        let h = 0;
        for (const c of look) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const w = 0.15 + 0.19 * ((WIDE[look] ?? 1) - 1),
          m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.13).translate(0, 0.05, 0), new THREE.MeshStandardMaterial({ name: 'stub', color: new THREE.Color().setHSL((h % 97) / 97, 0.45, 0.55) }));
        f = flatten(m, { tint });
        f.label = new THREE.Matrix4().makeTranslation(0, 0.05, 0.067);
      }
      cache.set(key, f);
    }
    return f;
  };
  const unlabel = (o: THREE.Object3D, m: Meta) => {
    if (!m.label) return;
    o.remove(m.label);
    if (m.label.userData.curved) m.label.geometry.dispose();
    m.label = undefined;
  };
  /** Лист бумаги → дуга по стенке банки; UV прежние. */
  const curve = (mesh: THREE.Mesh, w: number, h: number, r: number) => {
    const uv = mesh.geometry.attributes.uv,
      n = 8;
    let u0 = 1, u1 = 0, v0 = 1, v1 = 0;
    for (let i = 0; i < uv.count; i++) {
      u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i));
      v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i));
    }
    const g = new THREE.PlaneGeometry(w, h, n, 1),
      p = g.attributes.position,
      q = g.attributes.uv,
      nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / r;
      p.setXYZ(i, Math.sin(a) * r, p.getY(i), (Math.cos(a) - 1) * r);
      nr.setXYZ(i, Math.sin(a), 0, Math.cos(a));
      q.setXY(i, u0 + (u1 - u0) * q.getX(i), v0 + (v1 - v0) * q.getY(i));
    }
    mesh.geometry = g;
    mesh.userData.curved = true;
  };
  const relabel = (o: THREE.Object3D, text: string) => {
    const m = metas.get(o);
    if (!m) return;
    unlabel(o, m);
    if (!text) return;
    const [w, h] = LABEL[m.look] ?? [0.09, 0.042];
    try {
      const l = ctx.paper.make(text, 'label', { w, h }),
        r = ROUND[m.look];
      if (r) curve(l, w, h, r);
      l.castShadow = false;
      if (m.flat.label) l.applyMatrix4(m.flat.label);
      else {
        // места под наклейку нет: приклеиваем к лицевой стороне габарита
        const b = m.flat.box;
        l.position.set((b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * 0.45, b.max.z + 0.001);
      }
      l.name = 'label';
      l.renderOrder = 1;
      o.add((m.label = l));
    } catch (e) {
      console.warn('Наклейка не вышла:', (e as Error).message);
    }
  };
  const dirt = (o: THREE.Object3D, k: number) => {
    const m = metas.get(o);
    if (!m?.dirt || !m.dirtMesh) return;
    m.dirt.opacity = Math.max(0, Math.min(1, k));
    m.dirtMesh.visible = k > 0.01;
  };
  const items: Items = {
    make(look, o = {}) {
      const f = flat(look, o.tint, o.open),
        g = dress(f, paints);
      g.name = 'item:' + look;
      const m: Meta = { look, flat: f };
      metas.set(g, m);
      if (f.dirt) {
        m.dirt = paints.dirt();
        m.dirtMesh = new THREE.Mesh(f.dirt, m.dirt);
        m.dirtMesh.name = 'dirt';
        m.dirtMesh.receiveShadow = true;
        m.dirtMesh.renderOrder = 1;
        g.add(m.dirtMesh);
        dirt(g, o.dirt ?? 1);
      }
      if (o.label) relabel(g, o.label);
      return g;
    },
    relabel,
    dirt,
    size(look) {
      const b = flat(look).box;
      return [b.max.x - b.min.x, b.max.y - Math.min(0, b.min.y), b.max.z - b.min.z] as V3;
    },
    piece(id) {
      let p = pieces.get(id);
      if (!p) pieces.set(id, (p = createPiece(ctx, id, paints, f => ticks.push(f))));
      // после прошлой уборки шедевр снят со сцены: возвращаем как был
      if (!p.root.parent) {
        ctx.live.add(p.root);
        p.reset();
      }
      return p;
    },
  };
  ctx.items = items;
  return {
    update(dt, t) {
      for (const f of ticks) f(dt, t);
    },
  };
}
