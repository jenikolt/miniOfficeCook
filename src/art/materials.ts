// Библиотека материалов. Цвета — в palette.json (их же читает Blender). Основа ведущего; дальше — художник.
import * as THREE from 'three';
import type { Ctx, MatName, Mats } from '../core/types';
import palette from './palette.json';
const METAL = /^(steel|chrome|inox|brass|foil|aluFrame|tinsel|ball)/;
export function createMats(_ctx: Ctx): Mats {
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const get = (n: MatName) => {
    let m = cache.get(n);
    if (!m) {
      const c = (palette as Record<string, string>)[n];
      if (!c) console.warn('Нет материала', n);
      m = new THREE.MeshStandardMaterial({ name: n, color: c ?? '#888', roughness: METAL.test(n) ? 0.3 : 0.6, metalness: METAL.test(n) ? 0.8 : 0 });
      if (/^(glass|clearPlastic|jelly)/.test(n)) Object.assign(m, { transparent: true, opacity: n === 'jelly' ? 0.75 : 0.25, depthWrite: false });
      if (/^glow/.test(n)) (m.emissive.set(c), (m.emissiveIntensity = 1.5));
      if (/^(paper|sticky|leaf|petal)/.test(n)) m.side = THREE.DoubleSide;
      cache.set(n, m);
    }
    return m;
  };
  return {
    get,
    tint(n, color) {
      const k = n + '#' + color;
      let m = cache.get(k);
      if (!m) {
        m = get(n).clone();
        m.color.set(color);
        cache.set(k, m);
      }
      return m;
    },
  };
}
