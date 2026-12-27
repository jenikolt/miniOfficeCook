// Общие приёмы обеих игр: паузы с пропуском касанием, полёт предметов, лента событий.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import type { UIRoot } from '../ui';
import { ease, tween } from '../core/anim';
import { el } from '../ui/dom';
import { PEOPLE } from './content/people';
import type { PersonId } from './schema';
export interface Kit {
  ctx: Ctx;
  ui: UIRoot;
  /** Пауза на чтение; касание или пробел обрывает. */
  pause(sec: number): Promise<void>;
  skip(): void;
  fly(o: THREE.Object3D, to: THREE.Vector3, o2?: { sec?: number; arc?: number; ry?: number; scale?: number }): Promise<void>;
  later(p: Promise<unknown>): void;
}
export function createKit(ctx: Ctx, ui: UIRoot): Kit {
  let cut: (() => void) | null = null;
  const kit: Kit = {
    ctx,
    ui,
    async pause(sec) {
      let done = false;
      await new Promise<void>(ok => {
        cut = () => {
          done = true;
          ok();
        };
        void tween(sec, () => {}, ease.lin).then(() => {
          if (!done) ok();
        });
      });
      cut = null;
    },
    skip() {
      cut?.();
    },
    fly(o, to, { sec = 0.45, arc = 0.18, ry, scale } = {}) {
      const a = o.position.clone(),
        r0 = o.rotation.y,
        s0 = o.scale.x;
      return tween(
        sec,
        k => {
          o.position.lerpVectors(a, to, k);
          o.position.y += Math.sin(Math.PI * k) * arc;
          if (ry !== undefined) o.rotation.y = r0 + (ry - r0) * k;
          if (scale !== undefined) o.scale.setScalar(s0 + (scale - s0) * k);
        },
        ease.io,
      );
    },
    later(p) {
      p.catch(e => console.error('Показ', e));
    },
  };
  addEventListener('pointerdown', e => {
    if (!(e.target as HTMLElement)?.closest?.('button')) kit.skip();
  });
  return kit;
}
export const nameOf = (id: PersonId | 'all' | 'nobody') => (id === 'all' ? 'общее' : id === 'nobody' ? 'ничьё' : PEOPLE[id].name);
/** Лента: что случилось за последнее действие. */
export class Feed {
  private lines: Node[] = [];
  clear() {
    this.lines = [];
  }
  say(who: PersonId, text: string) {
    this.push(el('p', 'said', el('b', '', PEOPLE[who].name + ': '), text));
  }
  narr(text: string) {
    this.push(el('p', '', text));
  }
  /** Шкала изменилась: какая, на сколько и почему. */
  stat(name: string, d: number, tone: string, why = '') {
    const b = el('b', '', `${name} ${d > 0 ? '+' : '−'}${Math.abs(Math.round(d))}`),
      p = el('p', 'delta', b, why ? ' ' + why : '');
    b.style.setProperty('--tone', tone);
    this.push(p);
  }
  private push(n: Node) {
    this.lines.push(n);
    if (this.lines.length > 5) this.lines.shift();
  }
  /** Итог последнего действия одним блоком; пусто — ничего не было. */
  get block() {
    return this.lines.length ? el('div', 'result', ...this.lines) : null;
  }
}
export const readTime = (t: string) => Math.min(5.5, 1.1 + t.length * 0.042);
