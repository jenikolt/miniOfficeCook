// Ведущие элементы интерфейса: дорожка шагов в шапке листа и рука-подсказка в сцене. Рука касания не перехватывает.
import * as THREE from 'three';
import { $, el, html } from './dom';
export interface Trail {
  /** Чего добиваемся и сколько осталось: одна строка. */
  goal: string;
  /** Без name — просто деления полоски. */
  steps: { name?: string; state: 'done' | 'now' | 'todo' | 'skip' }[];
}
export type HintKind = 'tap' | 'rub' | 'pump' | 'here';
export interface Hint {
  /** Точка в мире; считается каждый кадр, поэтому вектор можно отдавать один и тот же. */
  at(): THREE.Vector3;
  kind: HintKind;
  text?: string;
}
export const HAND = '<path d="M20 44c-4-5-7-9-9-12-1.500-2.500 1.500-4.500 3.500-2.500L18 33V15a2.700 2.700 0 0 1 5.400 0v11l9 2c3 .700 4 2.500 3.600 5L34.500 44z"/>';
export function createGuide(camera: () => THREE.Camera, free: () => { x: number; y: number; w: number; h: number }) {
  const trail = el('div', ''),
    hint = html('div', '', `<i></i><svg viewBox="0 0 48 48" aria-hidden="true">${HAND}</svg><span></span>`),
    text = hint.lastElementChild as HTMLElement,
    v = new THREE.Vector3();
  let now: Hint | null = null;
  trail.id = 'trail';
  trail.hidden = true;
  hint.id = 'hint';
  hint.hidden = true;
  $('panel').insertBefore(trail, $('body'));
  $('spots').after(hint);
  return {
    trail(t: Trail | null) {
      trail.hidden = !t;
      if (!t) return;
      const ol = el(
        'ol',
        t.steps.some(s => s.name) ? 'named' : '',
        ...t.steps.map(s => {
          const li = el('li', s.state, s.name);
          if (s.state === 'now') li.setAttribute('aria-current', 'step');
          return li;
        }),
      );
      trail.replaceChildren(el('p', '', t.goal), ol);
    },
    hint(h: Hint | null) {
      now = h;
      if (!h) return void (hint.hidden = true);
      hint.dataset.kind = h.kind;
      text.textContent = h.text ?? '';
      text.hidden = !h.text;
    },
    /** Видна ли точка в свободной части экрана, с запасом в пикселях. */
    sees(p: THREE.Vector3, pad = 30) {
      v.copy(p).project(camera());
      const f = free(),
        x = (v.x * 0.5 + 0.5) * innerWidth,
        y = (0.5 - v.y * 0.5) * innerHeight;
      return v.z < 1 && x > f.x + pad && x < f.x + f.w - pad && y > f.y + pad && y < f.y + f.h - pad;
    },
    update() {
      if (!now) return;
      v.copy(now.at()).project(camera());
      const f = free(),
        x = (v.x * 0.5 + 0.5) * innerWidth,
        y = (0.5 - v.y * 0.5) * innerHeight,
        off = v.z > 1 || x < f.x + 6 || x > f.x + f.w - 6 || y < f.y + 6 || y > f.y + f.h - 6;
      if (hint.hidden !== off) hint.hidden = off;
      if (off) return;
      hint.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      hint.classList.toggle('left', x > f.x + f.w * 0.62);
      hint.classList.toggle('up', y > f.y + f.h - 70);
    },
  };
}
