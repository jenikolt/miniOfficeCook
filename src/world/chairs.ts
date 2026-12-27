// Пять кухонных стульев. В ctx.live лежат узлы chair0…chair4: их можно двигать, вращать, ронять и прятать как обычные объекты.
// Рисуются они общими инстансами — три вызова вместо пятнадцати; матрицы переносятся, только если узел сдвинули.
import * as THREE from 'three';
import { SPOTS } from '../core/layout';
import { tapBox } from '../core/taps';
import type { Ctx } from '../core/types';
import { compact } from './kit';
const N = 5;
export function buildChairs(ctx: Ctx) {
  const model = ctx.assets.model('chair'),
    nodes: THREE.Group[] = [],
    parts: THREE.InstancedMesh[] = [],
    last = Array.from({ length: N }, () => new THREE.Matrix4().makeScale(0, 0, 0)),
    zero = new THREE.Matrix4().makeScale(0, 0, 0);
  compact(ctx, model.children[0] ?? model);
  model.updateWorldMatrix(true, true);
  model.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const q = new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material, N);
    q.name = 'chairs:' + (m.material as THREE.Material).name;
    q.castShadow = q.receiveShadow = true;
    q.frustumCulled = false;
    q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    q.raycast = () => {};
    parts.push(q);
    ctx.live.add(q);
  });
  for (let i = 0; i < N; i++) {
    const s = SPOTS[`seat${i}` as 'seat0'],
      g = new THREE.Group();
    g.name = `chair${i}`;
    g.position.set(s.at[0], 0, s.at[1]);
    g.rotation.y = (s.ry * Math.PI) / 180;
    tapBox(g, [0.42, 0.86, 0.46], [0, 0.43, 0]);
    ctx.live.add(g);
    nodes.push(g);
  }
  return () => {
    let moved = false;
    for (let i = 0; i < N; i++) {
      const g = nodes[i];
      let shown = g.visible;
      for (let p = g.parent; p; p = p.parent) shown &&= p.visible;
      g.updateWorldMatrix(true, false);
      const m = shown ? g.matrixWorld : zero;
      if (m.equals(last[i])) continue;
      last[i].copy(m);
      for (const q of parts) q.setMatrixAt(i, m);
      moved = true;
    }
    if (!moved) return;
    for (const q of parts) q.instanceMatrix.needsUpdate = true;
    ctx.shadowsDirty();
  };
}
