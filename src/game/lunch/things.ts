// Предметы обеда в сцене: место каждого следует из состояния правил.
import * as THREE from 'three';
import { AT, slotPos, zonePos } from '../../core/layout';
import type { Kit } from '../kit';
import type { Thing } from '../schema';
export class Things {
  objs = new Map<number, THREE.Object3D>();
  private look = new Map<number, string>();
  private inMicro: number | null = null;
  root = new THREE.Group();
  constructor(
    private kit: Kit,
    private list: () => Thing[],
    onTap: (uid: number) => void,
    can: (t: Thing) => boolean,
  ) {
    const { ctx } = kit;
    ctx.live.add(this.root);
    for (const t of list()) {
      if (t.at === 'gone') continue;
      const o = ctx.items.make(t.look, { label: t.label, tint: t.tint });
      this.objs.set(t.uid, o);
      this.look.set(t.uid, t.label ?? '');
      this.root.add(o);
      const p = this.place(t);
      if (p) o.position.copy(p);
      ctx.taps.add({ id: 'thing:' + t.uid, obj: o, label: () => t.name, top: true, enabled: () => can(t), onTap: () => onTap(t.uid) });
    }
  }
  /** Где предмет должен быть сейчас. */
  place(t: Thing): THREE.Vector3 | null {
    const nth = (at: string) => this.list().filter(q => q.at === at).findIndex(q => q.uid === t.uid);
    if (typeof t.at === 'object') return new THREE.Vector3(...slotPos(t.at.fridge, t.at.shelf, t.at.col, t.at.depth, t.at.wide));
    if (t.at === 'tray') {
      const i = nth('tray');
      return new THREE.Vector3(AT.table[0] - 0.42 + (i % 2) * 0.24, 0.755, AT.table[2] + 0.08 + Math.floor(i / 2) * 0.2);
    }
    if (t.at === 'aside') {
      const i = nth('aside');
      return new THREE.Vector3(...zonePos('counterL', 0.16 + (i % 3) * 0.34, 0.85 - (Math.floor(i / 3) % 2) * 0.6)).add(new THREE.Vector3(0, Math.floor(i / 6) * 0.13, 0));
    }
    return null;
  }
  async sync(uid: number, quick = false) {
    const t = this.list().find(q => q.uid === uid),
      o = this.objs.get(uid),
      { ctx } = this.kit;
    if (!t || !o) return;
    if ((t.label ?? '') !== this.look.get(uid)) {
      this.look.set(uid, t.label ?? '');
      ctx.items.relabel(o, t.label ?? '');
      ctx.audio.play('sticker');
    }
    if (t.at === 'micro') {
      if (this.inMicro !== uid) {
        this.inMicro = uid;
        ctx.entities.equip.micro.put(o);
      }
      return;
    }
    if (this.inMicro === uid) {
      this.inMicro = null;
      const w = o.getWorldPosition(new THREE.Vector3());
      ctx.entities.equip.micro.put(null);
      this.root.add(o);
      o.position.copy(w);
      o.rotation.set(0, 0, 0);
    }
    const to = this.place(t);
    if (!to) {
      if (!quick) await this.kit.fly(o, o.position.clone().add(new THREE.Vector3(0, 0.12, 0.2)), { sec: 0.25, arc: 0, scale: 0.01 });
      o.removeFromParent();
      ctx.taps.remove('thing:' + uid);
      this.objs.delete(uid);
      return;
    }
    if (o.position.distanceTo(to) < 0.004) return;
    if (quick) o.position.copy(to);
    else {
      ctx.audio.play('pick');
      await this.kit.fly(o, to, { arc: Math.min(0.35, 0.1 + o.position.distanceTo(to) * 0.12), sec: 0.3 + Math.min(0.5, o.position.distanceTo(to) * 0.12) });
      ctx.audio.play('put');
    }
  }
  async syncAll(quick = false) {
    await Promise.all([...this.objs.keys()].map(u => this.sync(u, quick)));
  }
  /** Предмет подпрыгивает: выбран. */
  nudge(uid: number) {
    const o = this.objs.get(uid);
    if (!o) return;
    const y = o.position.y;
    void this.kit.fly(o, o.position.clone().setY(y), { sec: 0.28, arc: 0.035 });
  }
  dispose() {
    if (this.inMicro !== null) this.kit.ctx.entities.equip.micro.put(null);
    this.kit.ctx.taps.clear('thing:');
    this.root.removeFromParent();
    this.objs.clear();
  }
}
