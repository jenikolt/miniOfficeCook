// Окружение для отражений: маленькие сцены-студии вместо снимка комнаты. Мягкие ящики света дают длинные блики на эмали и хроме.
import * as THREE from 'three';
export type EnvName = 'day' | 'night';
type Card = [w: number, h: number, pos: [number, number, number], color: number, k: number];
const SETS: Record<EnvName, { top: number; mid: number; low: number; cards: Card[] }> = {
  // обед: ровный белый офис; спереди слева узкое высокое окно-блик на красной эмали, справа окно кухни
  day: {
    top: 0xd3d9da,
    mid: 0xb9b8ae,
    low: 0x77746a,
    cards: [
      [8, 4, [0, 9, 2], 0xffffff, 2.6],
      [1.6, 6.5, [-7, 4.2, 8], 0xf4f9ff, 7.5],
      [0.35, 6.5, [-5.2, 4.2, 9], 0xf4f9ff, 5],
      [4, 3, [10, 3, -1], 0xe4eef6, 4.5],
      [3.5, 0.5, [3, 7, 9], 0xffffff, 5],
      [3.5, 0.5, [3, 5.8, 9.4], 0xffffff, 3],
      [14, 3, [0, 0.4, 10], 0x6a675f, 1],
      [2.6, 2, [-5, 3, -10], 0xe2eef4, 2],
    ],
  },
  // утро до рассвета: тёмный офис, холодное окно справа, тёплая лампа и отблеск гирлянды
  night: {
    top: 0x565a62,
    mid: 0x3b3e48,
    low: 0x2a2622,
    cards: [
      [1.4, 6, [-7, 4, 8], 0x6f93d6, 3.6],
      [4, 3, [10, 3, -1], 0x5c86d0, 4],
      [1.3, 0.9, [3.2, 5, 6], 0xffbf74, 22],
      [2.6, 2, [-5, 3, -10], 0x42609c, 1.6],
      [0.5, 0.5, [9, 2, 6], 0xff5030, 7],
      [0.5, 0.5, [8, 4, 7], 0x46d070, 5],
      [0.5, 0.5, [8.6, 1, 7], 0xffb030, 7],
    ],
  },
};
export function createEnvs(r: THREE.WebGLRenderer): Record<EnvName, THREE.Texture> {
  const gen = new THREE.PMREMGenerator(r),
    box = new THREE.BoxGeometry(24, 20, 24),
    plane = new THREE.PlaneGeometry(1, 1),
    out = {} as Record<EnvName, THREE.Texture>;
  for (const name of Object.keys(SETS) as EnvName[]) {
    const s = SETS[name],
      scene = new THREE.Scene(),
      col = (c: number) => new THREE.Color(c),
      p = box.attributes.position,
      a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) (p.getY(i) > 0 ? col(s.top) : col(s.low)).toArray(a, i * 3);
    const g = box.clone();
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const room = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
    room.position.y = 6;
    // пояс посередине: стены
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(11.6, 11.6, 5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: s.mid, side: THREE.BackSide }),
    );
    band.position.y = 2;
    scene.add(room, band);
    for (const [w, h, pos, c, k] of s.cards) {
      const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.scale.set(w, h, 1);
      m.position.set(...pos);
      m.lookAt(0, 1, 0);
      scene.add(m);
    }
    out[name] = gen.fromScene(scene, 0.015, 0.1, 60).texture;
    g.dispose();
  }
  gen.dispose();
  return out;
}
