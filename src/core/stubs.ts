// Заглушки: модуль, который ещё не готов, упал или отключён при съёмке, не роняет игру.
import * as THREE from 'three';
import { AT, SPOTS, ZONES, type SpotId } from './layout';
import { PIECES, type PieceId } from './looks';
import type { AudioApi, Ctx, Entities, Fx, Items, Paper, PersonId, Piece, Stains } from './types';
const nop = async () => {},
  no = () => {};
export function stubs(ctx: Ctx) {
  const box = (w: number, h: number, d: number, c = 0x999999) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ color: c, name: 'stub' }));
    m.castShadow = true;
    return m;
  };
  const stains: Stains = {
    make(o) {
      const obj = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2).scale(o.w, 1, o.h),
        new THREE.MeshStandardMaterial({ color: 0x7a2038, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      let left = 1;
      const set = () => ((obj.material as THREE.MeshStandardMaterial).opacity = left);
      return {
        obj,
        wipe: (_p, _r, k) => ((left = Math.max(0, left - k * 0.05)), set(), left),
        left: () => left,
        vanish: async () => void ((left = 0), set(), obj.removeFromParent()),
        dispose: () => obj.removeFromParent(),
      };
    },
  };
  const fx: Fx = { smell: no, smellAt: () => 0, burst: no, steam: no, sink: no };
  const paper: Paper = {
    make: (_t, _s, o) => new THREE.Mesh(new THREE.PlaneGeometry(o?.w ?? 0.1, o?.h ?? 0.1), new THREE.MeshStandardMaterial({ color: o?.color ?? 0xffe27a })),
    board: no,
  };
  const items: Items = {
    make(look, o) {
      const g = new THREE.Group(),
        s = items.size(look);
      let h = 0;
      for (const c of look) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      g.add(box(s[0], s[1], s[2], o?.tint ?? new THREE.Color().setHSL((h % 100) / 100, 0.5, 0.55).getHex()));
      return g;
    },
    relabel: no,
    dirt: no,
    size: () => [0.15, 0.12, 0.13],
    piece(id: PieceId): Piece {
      const root = new THREE.Group(),
        b = box(0.3, 0.4, 0.3, 0xff44aa);
      root.add(b);
      root.position.set(0.5, 0.75, 0.35);
      ctx.live.add(root);
      return {
        id,
        root,
        pose: 'table',
        target: () => b,
        stage: async n => {
          b.scale.setScalar(Math.max(0.01, 1 - n / PIECES[id]));
          root.visible = n < PIECES[id] - 0;
        },
      };
    },
  };
  const at = new Map<PersonId, SpotId>(),
    ghost = new THREE.Object3D();
  const entities: Entities = {
    people: {
      cast: l => l.forEach(p => p.at && at.set(p.id, p.at)),
      place: (id, s) => void at.set(id, s),
      hide: id => void at.delete(id),
      go: async (id, s) => void at.set(id, s),
      act: no,
      mood: no,
      hold: no,
      where: id => at.get(id) ?? null,
      head: id => {
        const s = SPOTS[at.get(id) ?? 'center'].at;
        return new THREE.Vector3(s[0], 1.75, s[1]);
      },
      party: no,
      body: () => ghost,
    },
    equip: {
      fridge: nop,
      freezer: nop,
      micro: { door: nop, put: no, run: no, display: no, boom: no },
      coffee: { level: no, brew: nop, display: no, trayOut: nop },
      faucet: no,
      binLid: nop,
      bag: no,
      bagOut: nop,
      bagMouth: () => new THREE.Vector3(AT.bin[0], 0.7, AT.bin[2]),
    },
    tool: { use: no, at: no, hide: no },
  };
  const audio: AudioApi = { unlock: no, mute: no, volume: no, play: no, loop: no, voice: no, music: no };
  void ZONES;
  return { stains, fx, paper, items, entities, audio };
}
