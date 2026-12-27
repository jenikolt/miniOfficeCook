import * as THREE from 'three';
import type { Ctx, PersonId, UI } from '../core/types';
import type { Stage } from '../core/stage';
import type { Rig } from '../core/rig';
import { $, el, html } from './dom';
import { ICON } from './icons';
import { createGuide, type Hint, type Trail } from './guide';
import './guide.css';
export interface PanelSpec {
  /** Мелкая строка над заголовком: где мы. */
  kicker?: string;
  title: string;
  body?: (Node | null | false | undefined)[];
  foot?: (HTMLElement | null | false | undefined)[];
  /** Стикер вместо листа: ситуация, требующая решения. */
  ask?: boolean;
}
export interface ModalSpec {
  title: string;
  body: Node[];
  wide?: boolean;
  /** Нельзя закрыть мимо: только своей кнопкой. */
  firm?: boolean;
  onClose?(): void;
}
export interface Hud {
  /** Табло: 13:07 или «утро». */
  clock: string;
  gauges: { icon: string; label: string; v: number; tone: string; /** Число рядом с подписью. */ text?: string }[];
}
export interface UIRoot extends UI {
  started: boolean;
  /** Что умеет игра: заполняет src/game. */
  hooks: { back(): void; key(code: string): void; home(): void; mute(): void; menu(): void };
  loading(k: number): void;
  ready(): void;
  start(): void;
  /** Вернуться на заставку. */
  title(starts: HTMLElement[], lead: string): void;
  tip(text: string | null, x?: number, y?: number): void;
  update(dt: number): void;
  panel(p: PanelSpec | null): void;
  /** Свернуть панель на телефоне: видно сцену. */
  fold(on: boolean): void;
  busy(on: boolean): void;
  hud(h: Hud | null): void;
  /** Вспышка изменения у шкалы. */
  bump(icon: string, d: number): void;
  tools(list: { id: string; label: string; badge?: string; on: boolean; pick(): void }[] | null): void;
  /** Дорожка шагов в шапке листа. */
  trail(t: Trail | null): void;
  /** Рука над делом: одна на экране. */
  hint(h: Hint | null): void;
  sees(p: THREE.Vector3, pad?: number): boolean;
  hush(): void;
  openModal(m: ModalSpec): HTMLElement;
  closeModal(): void;
  muted(on: boolean): void;
  layout(): void;
}
/** Заголовок из магнитных букв: каждая чуть повёрнута и своего цвета. */
export function magnets(text: string) {
  const f = document.createDocumentFragment();
  let i = 0;
  for (const word of text.split(' ')) {
    const w = el('span', 'word');
    for (const c of word) {
      const b = el('b', 'm' + ((i * 7 + (i >> 1)) % 5), c);
      b.style.rotate = ((((i * 37) % 13) - 6) * 1.1).toFixed(1) + 'deg';
      b.style.translate = `0 ${((i * 23) % 7) - 3}px`;
      w.append(b);
      i++;
    }
    f.append(w, ' ');
  }
  return f;
}
export function createUI(ctx: Ctx, stage: Stage): UIRoot {
  const nop = () => {},
    panel = $('panel'),
    body = $('body'),
    foot = $('foot'),
    bubble = $('bubble'),
    tipEl = $('tip'),
    toast = $('toast'),
    hud = $('hud'),
    tools = $('tools');
  const hooks: UIRoot['hooks'] = { back: nop, key: nop, home: nop, mute: nop, menu: nop };
  const nav = $('nav'),
    navBtn: Record<string, HTMLButtonElement> = {};
  for (const [id, label, key] of [
    ['home', 'Вся кухня', 'H'],
    ['mute', 'Звук', 'M'],
    ['menu', 'Меню', ''],
  ] as const) {
    const b = html('button', '', ICON[id]) as HTMLButtonElement;
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.title = label + (key ? ` (${key})` : '');
    b.onclick = () => {
      ctx.audio.unlock();
      hooks[id]();
    };
    navBtn[id] = b;
    nav.append(b);
  }
  $('logo').append(magnets('Кто съел мой сырок?'));
  $('grip').onclick = () => ui.fold(!panel.classList.contains('min'));
  let bubT = 0,
    bubWho: PersonId | undefined,
    toastT = 0,
    gauges: { icon: string; row: HTMLElement; bar: HTMLElement; name: HTMLElement }[] = [],
    gaugeKey = '',
    clock: HTMLElement | null = null,
    modal: { root: HTMLDialogElement; onClose?(): void } | null = null;
  const v = new THREE.Vector3(),
    guide = createGuide(() => ctx.camera, () => stage.free);
  const ui: UIRoot = {
    trail(t) {
      guide.trail(t);
      ui.layout();
    },
    hint: guide.hint,
    sees: guide.sees,
    started: false,
    hooks,
    get modal() {
      return !!modal;
    },
    loading(k) {
      ($('loadbar').firstElementChild as HTMLElement).style.transform = `scaleX(${k})`;
    },
    ready() {
      $('load').hidden = true;
      $('starts').hidden = false;
      document.body.classList.add('ready');
      ui.layout();
    },
    start() {
      this.started = true;
      document.body.classList.add('started');
      ui.layout();
    },
    title(starts, lead) {
      this.started = false;
      document.body.classList.remove('started');
      $('lead').textContent = lead;
      $('starts').replaceChildren(...starts);
      panel.hidden = true;
      ui.layout();
    },
    tip(text, x = 0, y = 0) {
      tipEl.classList.toggle('show', !!text);
      if (!text) return;
      tipEl.textContent = text;
      tipEl.style.transform = `translate(${Math.min(x + 14, innerWidth - tipEl.offsetWidth - 8)}px,${y + 16}px)`;
    },
    toast(text, ms = Math.max(2600, text.length * 60)) {
      toast.textContent = text;
      toast.classList.add('show');
      toastT = ms / 1000;
    },
    say(text, sec = Math.max(2.6, text.length * 0.062), who) {
      bubble.textContent = text;
      bubble.classList.add('show');
      bubT = sec;
      bubWho = who;
    },
    hush() {
      bubT = Math.min(bubT, 0.25);
    },
    fade(on, ms = 400) {
      const f = $('fade');
      f.style.transitionDuration = ctx.qa ? '0s' : ms + 'ms';
      f.classList.toggle('on', on);
      return new Promise(ok => (ctx.qa ? ok() : setTimeout(ok, ms)));
    },
    update(dt) {
      guide.update();
      if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('show');
      if (bubT <= 0) return;
      if ((bubT -= dt) <= 0) return bubble.classList.remove('show');
      v.copy(ctx.entities.people.head(bubWho ?? 'you')).project(ctx.camera);
      const f = stage.free,
        w = bubble.offsetWidth / 2 + 8,
        h = bubble.offsetHeight,
        sx = (v.x * 0.5 + 0.5) * innerWidth,
        sy = (0.5 - v.y * 0.5) * innerHeight,
        // говорящий за кадром: реплика внизу посередине
        out = v.z > 1 || sx < f.x - 40 || sx > f.x + f.w + 40 || sy < f.y - 60 || sy > f.y + f.h + 60,
        x = out ? f.x + f.w / 2 : sx,
        y = out ? f.y + f.h - 20 : sy;
      bubble.classList.toggle('off', out);
      bubble.style.transform = `translate(${Math.min(f.x + f.w - w, Math.max(f.x + w, x)).toFixed(1)}px,${Math.min(f.y + f.h - 8, Math.max(f.y + h + 12, y)).toFixed(1)}px) translate(-50%,-100%)`;
    },
    panel(p) {
      panel.hidden = !p;
      if (p) {
        panel.classList.toggle('ask', !!p.ask);
        body.replaceChildren(...([p.kicker && el('p', 'kicker', p.kicker), el('h2', '', p.title), ...(p.body ?? [])].filter(Boolean) as Node[]));
        foot.replaceChildren(...(p.foot ?? []).filter((q): q is HTMLElement => !!q));
        body.scrollTop = 0;
      }
      ui.layout();
    },
    fold(on) {
      panel.classList.toggle('min', on);
      ui.layout();
    },
    busy(on) {
      document.body.classList.toggle('busy', on);
      panel.toggleAttribute('inert', on);
    },
    hud(h) {
      hud.hidden = !h;
      if (!h) return;
      const key = h.gauges.map(g => g.icon).join();
      if (!clock || key !== gaugeKey) {
        gaugeKey = key;
        clock = el('span', 'clock');
        gauges = h.gauges.map(g => {
          const bar = el('i'),
            name = el('b', ''),
            row = html('div', 'gauge', ICON[g.icon]);
          row.append(el('span', '', name, el('u', '', bar)));
          row.title = g.label;
          row.style.setProperty('--tone', g.tone);
          return { icon: g.icon, row, bar, name };
        });
        hud.replaceChildren(clock, ...(gauges.length ? [el('div', 'gauges', ...gauges.map(g => g.row))] : []));
        ui.layout();
      }
      clock.textContent = h.clock;
      h.gauges.forEach((g, i) => {
        const name = g.text ? `${g.label} ${g.text}` : g.label;
        if (gauges[i].name.textContent !== name) gauges[i].name.textContent = name;
        gauges[i].bar.style.transform = `scaleX(${Math.max(0, Math.min(1, g.v)).toFixed(3)})`;
        gauges[i].row.setAttribute('aria-label', `${g.label}: ${Math.round(g.v * 100)} из 100`);
      });
    },
    bump(icon, d) {
      const g = gauges.find(q => q.icon === icon);
      if (!g || !d) return;
      const n = el('em', d > 0 ? 'up' : 'down', (d > 0 ? '+' : '−') + Math.abs(Math.round(d)));
      g.row.append(n);
      setTimeout(() => n.remove(), 1600);
    },
    tools(list) {
      tools.hidden = !list;
      if (list)
        tools.replaceChildren(
          ...list.map(t => {
            const b = html('button', t.on ? 'on' : '', ICON[t.id]) as HTMLButtonElement;
            b.type = 'button';
            b.dataset.tool = t.id;
            b.append(el('span', '', t.label));
            if (t.badge) b.append(el('em', '', t.badge));
            b.setAttribute('aria-pressed', String(t.on));
            b.onclick = () => t.pick();
            return b;
          }),
        );
      ui.layout();
    },
    openModal(m) {
      ui.closeModal();
      const root = document.createElement('dialog'),
        inner = el('div', 'inner', el('h2', '', m.title), ...m.body);
      root.className = m.wide ? 'wide' : '';
      root.setAttribute('aria-label', m.title);
      root.append(inner);
      if (!m.firm) {
        const x = html('button', 'x', ICON.close) as HTMLButtonElement;
        x.type = 'button';
        x.setAttribute('aria-label', 'Закрыть');
        x.onclick = () => ui.closeModal();
        root.prepend(x);
      }
      root.addEventListener('cancel', e => {
        e.preventDefault();
        if (!m.firm) ui.closeModal();
      });
      root.addEventListener('pointerdown', e => {
        if (e.target === root && !m.firm) ui.closeModal();
      });
      $('modals').append(root);
      modal = { root, onClose: m.onClose };
      root.tabIndex = -1;
      root.showModal();
      // фокус на окне, а не на кнопке: длинный итог открывается с начала
      root.focus();
      root.scrollTop = 0;
      ctx.audio.play('open');
      ctx.events.emit('ui', { kind: 'open' });
      return inner;
    },
    closeModal() {
      if (!modal) return;
      const m = modal;
      modal = null;
      m.root.close();
      m.root.remove();
      ctx.audio.play('back');
      ctx.events.emit('ui', { kind: 'close' });
      m.onClose?.();
    },
    muted(on) {
      navBtn.mute.classList.toggle('offed', on);
      navBtn.mute.setAttribute('aria-pressed', String(on));
    },
    layout() {
      if (document.body.classList.contains('bare')) return;
      const w = innerWidth,
        h = innerHeight,
        r = panel.getBoundingClientRect(),
        low = tools.hidden ? 0 : tools.offsetHeight + 14,
        top = Math.max(54, Math.round((hud.querySelector('.gauges')?.getBoundingClientRect().bottom ?? 0) + 4));
      const f = !ui.started
        ? introFree(w, h)
        : panel.hidden
          ? { x: 0, y: top, w, h: h - top - low }
          : r.width < w * 0.7
            ? { x: 0, y: top, w: r.left, h: h - top - low }
            : { x: 0, y: top, w, h: Math.max(140, r.top - top - low) };
      document.documentElement.style.setProperty('--panelh', !panel.hidden && r.width >= w * 0.7 ? `${Math.round(h - r.top)}px` : '0px');
      Object.assign(stage.free, f);
      (ctx.rig as Rig | undefined)?.reframe();
    },
  };
  // заставка: карточка слева (или снизу на телефоне), макет — в свободной части
  const introFree = (w: number, h: number) => {
    const c = $('card').getBoundingClientRect();
    return c.width < w * 0.6 ? { x: c.right * 0.85, y: 0, w: w - c.right * 0.85, h } : { x: 0, y: 0, w, h: Math.max(160, c.top) };
  };
  addEventListener('resize', () => ui.layout());
  new ResizeObserver(() => ui.layout()).observe(panel);
  requestAnimationFrame(() => ui.layout());
  return ui;
}
