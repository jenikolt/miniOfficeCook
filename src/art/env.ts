// Окружение для отражений: маленькие сцены-студии вместо снимка комнаты. Мягкие ящики света дают длинные блики на металле и краске.
import * as THREE from 'three';
export type EnvName = 'day' | 'night' | 'studio';
type Card = [w: number, h: number, pos: [number, number, number], color: number, k: number];
const SETS: Record<EnvName, { top: number; mid: number; low: number; cards: Card[] }> = {
  // день: светлый потолок-небо, окна слева и сзади, тёплый пол
  day: {
    top: 0xcfdcde,
    mid: 0xc9ccbf,
    low: 0x6f7265,
    cards: [
      [7, 5, [-2, 8, 3], 0xfff6e6, 3.4],
      [3, 4, [-9, 3, -1], 0xdcecf6, 4.6],
      [3, 4, [-9, 3, 5], 0xdcecf6, 3.2],
      [2.4, 3, [-3, 3, -9], 0xe2eef4, 3],
      [2.4, 3, [3.5, 3, -9], 0xe2eef4, 3],
      [1.2, 7, [9, 3, 3], 0xfff0dc, 2],
      [12, 6, [2, 3.4, 10], 0xf6f3ea, 1.7],
      [6, 0.7, [1, 6.4, 9], 0xffffff, 3.4],
      [4, 1.6, [6, -1, -8], 0x31493e, 1],
    ],
  },
  // ночь: ряды тёплых ламп и холодные окна
  night: {
    top: 0x232833,
    mid: 0x3a3128,
    low: 0x0c0d0d,
    cards: [
      [1.2, 1.2, [-4, 8, 1], 0xffc27a, 17],
      [1.2, 1.2, [0, 8, 3], 0xffc27a, 17],
      [1.2, 1.2, [4, 8, 1], 0xffc27a, 17],
      [1.2, 1.2, [0, 8, -3], 0xffc27a, 12],
      [3, 4, [-9, 3, 0], 0x5f84b8, 1.1],
      [2.4, 3, [0, 3, -9], 0x4a74b8, 1.2],
      [12, 4, [1, 3, 10], 0xffc890, 0.62],
    ],
  },
  // музей: чёрный зал, крупный ключевой ящик, узкие контровые полосы
  studio: {
    top: 0x0d1113,
    mid: 0x0f1415,
    low: 0x070909,
    cards: [
      [5, 3.4, [5, 7, 6], 0xfff2dd, 6.5],
      [9, 6, [-2, 11, -3], 0xdfe9ee, 1.5],
      [0.8, 7, [-9, 3, -3], 0xa9cdf2, 9],
      [0.8, 7, [9, 3, -5], 0xffd2a0, 7],
      [7, 0.7, [0, 8, -5], 0xe7f1ff, 6],
      [3, 1.6, [-6, 1, 8], 0x5d7a8c, 1.2],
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
    out[name] = gen.fromScene(scene, 0.025, 0.1, 60).texture;
    g.dispose();
  }
  gen.dispose();
  return out;
}
