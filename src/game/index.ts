// Режимы: заставка → обед → общее фото → (вечер) → уборка → рассказ о вечере.
import * as THREE from 'three';
import { POSES } from '../core/layout';
import { PEOPLE } from './content/people';
import type { Ctx, Part } from '../core/types';
import type { UIRoot } from '../ui';
import { btn, el } from '../ui/dom';
import { createKit, nameOf } from './kit';
import { LunchFlow } from './lunch/flow';
import { CHORE, CleanFlow } from './clean/flow';
import { recap } from './clean/recap';
import { canInstall, isTouch, openAlbum, openHelp, openInstall } from './help';
import { codeOf, makeParty, seedOf, usedIn } from './rules/party';
import { usedInLunch } from './rules/lunch';
import type { Award, LunchResult, PersonId, SpotId } from './schema';
const LEAD = 'Офис, 30 декабря 2016 года. До удалёнки ещё три года, до праздника один обед.';
export function createGame(ctx: Ctx): Part {
  const ui = ctx.ui as UIRoot,
    kit = createKit(ctx, ui),
    { save } = ctx,
    newSeed = () => (ctx.qa ? Number(new URLSearchParams(location.search).get('seed') ?? 20161230) : Math.floor(Math.random() * 1e9));
  let lunch: LunchFlow | null = null,
    clean: CleanFlow | null = null,
    /** Номер партии: показ, начатый в прошлой, себя узнаёт и умолкает. */
    run = 0,
    mode: 'title' | 'lunch' | 'clean' = 'title';
  const memory = (k: string) => save.get<string[]>('game-' + k, []),
    remember = (k: string, ids: string[]) => save.set('game-' + k, [...memory(k), ...ids].slice(-24));
  function drop() {
    run++;
    kit.skip();
    lunch?.dispose();
    clean?.dispose();
    lunch = clean = null;
    for (const l of ['party', 'office'] as const) ctx.audio.loop(l, 0);
  }
  const start = (name: string, sub: string, go: () => void, cls?: string) => {
    const b = btn(name, () => first(go), cls);
    b.append(el('small', '', sub));
    return b;
  };
  function title() {
    drop();
    ctx.env.moodTo = 0;
    ctx.env.dawnTo = 0;
    mode = 'title';
    ctx.events.emit('mode', { mode });
    ctx.audio.music('lunch');
    ctx.audio.loop('office', 0.5);
    ctx.entities.people.party(false);
    ctx.entities.people.cast([
      { id: 'buh', at: 'desk0' },
      { id: 'admin', at: 'desk1' },
      { id: 'design', at: 'desk2' },
      { id: 'sales', at: 'coffee' },
      { id: 'intern', at: 'fridgeR' },
      { id: 'hr', at: 'seat0' },
    ]);
    void ctx.rig.go('title');
    ui.title(
      [
        start('Обед', 'Набери еды, согрей и съешь до 14:00', () => startLunch()),
        start('Уборка', 'Утро после корпоратива, без таймера', () => startClean(newSeed(), []), 'ghost'),
        el('div', 'links', btn('Управление', () => openHelp(kit), 'link'), btn('Вечер по коду', () => askCode(), 'link')),
      ],
      LEAD,
    );
  }
  function first(go: () => void) {
    ctx.audio.unlock();
    ui.start();
    go();
  }
  function startLunch() {
    drop();
    const seed = newSeed(),
      hist = memory('lunch');
    mode = 'lunch';
    ctx.events.emit('mode', { mode });
    lunch = new LunchFlow(kit, seed, hist, r => {
      remember('lunch', usedInLunch(lunch!.rules));
      kit.later(photo(r));
    });
    kit.later(lunch.begin());
  }
  async function photo(r: LunchResult) {
    const me = run,
      { people } = ctx.entities;
    ui.panel(null);
    ctx.audio.play('camera');
    await ui.fade(true, 400);
    // из меню уже ушли в другую игру
    if (me !== run) return;
    lunch?.dispose();
    lunch = null;
    ui.start();
    people.party(true);
    const spots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ('photo' + i) as SpotId),
      crowd = r.photo.slice(0, 8);
    people.cast(crowd.map((p, i) => ({ id: p.who, at: spots[i] })));
    for (const p of crowd) {
      people.mood(p.who, p.mood);
      people.act(p.who, p.mood === 'sick' ? 'faint' : p.mood === 'angry' ? 'angry' : p.mood === 'happy' ? 'wave' : 'idle');
      if (p.look) people.hold(p.who, ctx.items.make(p.look));
    }
    void ctx.rig.go('photo', { instant: true });
    await ui.fade(false, 300);
    ui.toast('14:00. Общее фото у ёлки', 2200);
    await kit.pause(2);
    if (me !== run) return;
    ctx.audio.play('camera');
    ctx.fx.burst('confetti', [-1.75, 2.1, 1.2], 60);
    const f = document.getElementById('fade')!;
    f.style.background = '#fff';
    await ui.fade(true, 60);
    if (me === run) await ui.fade(false, 500);
    f.style.background = '';
    for (const p of crowd) {
      if (me !== run) return;
      ui.say(`${nameOf(p.who)}: ${p.text}`, 2.6, p.who as PersonId);
      await kit.pause(2.3);
    }
    if (me !== run) return;
    ui.hush();
    const album = save.get<Award[]>('album', []);
    const fresh = !album.some(a => a.id === r.award.id);
    if (fresh) save.set('album', [...album, r.award]);
    save.set('game-traces', r.traces);
    ctx.audio.play('stamp');
    ui.openModal({
      title: `Обед: «${r.dish}»`,
      firm: true,
      body: [
        el('p', '', r.review),
        el('div', 'award big r' + r.award.rare, el('small', '', fresh ? 'Грамота, новая в альбоме' : 'Грамота'), el('b', '', r.award.title), el('p', '', r.award.text)),
        el('h3', '', 'Хроника обеда'),
        el('div', 'log', ...r.log.map(l => el('p', '', el('b', '', l.time), l.text))),
        el('p', 'hand', 'Вечером был корпоратив. Утром придёт Зина.'),
        el(
          'div',
          'acts',
          btn('Наутро: уборка', () => (ui.closeModal(), kit.later(dusk(r.traces)))),
          btn('Ещё один обед', () => (ui.closeModal(), startLunch()), 'ghost'),
          btn('На заставку', () => (ui.closeModal(), title()), 'link'),
        ),
      ],
    });
  }
  /** Переход обед → утро. */
  async function dusk(traces: string[]) {
    await ui.fade(true, 700);
    startClean(newSeed(), traces);
    await kit.pause(0.8);
    await ui.fade(false, 900);
  }
  function startClean(seed: number, traces: string[], code = false) {
    drop();
    mode = 'clean';
    ctx.events.emit('mode', { mode });
    clean = new CleanFlow(kit, seed, traces, code ? [] : memory('party'), f => kit.later(cleaned(f)));
    remember('party', usedIn(clean.party));
    kit.later(clean.begin());
  }
  async function cleaned(f: CleanFlow) {
    const me = run,
      p = f.party,
      finds = f.mess.bits.filter(b => b.m.k === 'find').length,
      facts = [`Вынесено пакетов: ${f.bagsOut + (f.bag ? 1 : 0)}. Находок вернулось к хозяевам: ${f.returned} из ${finds}.`];
    await recap(kit, p, () => me === run);
    if (me !== run) return;
    f.dispose();
    clean = null;
    ui.start();
    ctx.audio.play('tada');
    const share = async () => {
      const text = `Кто съел мой сырок? ${p.title}, код ${p.code}`;
      try {
        if (navigator.share && isTouch()) await navigator.share({ text, url: location.href.split(/[?#]/)[0] });
        else {
          await navigator.clipboard.writeText(text + ' ' + location.href.split(/[?#]/)[0]);
          ui.toast('Код скопирован');
        }
      } catch {
        ui.toast(`Код вечера: ${p.code}`);
      }
    };
    ui.openModal({
      title: 'Чисто. С наступающим!',
      firm: true,
      body: [
        el('p', '', `${p.title}. Восстановлено по следам, до последней крошки.`),
        el('p', 'dim', facts[0]),
        el('p', 'code', p.code),
        el('p', 'dim', 'По этому коду друзья получат точно такой же беспорядок.'),
        el('div', 'acts', btn('Другой вечер', () => (ui.closeModal(), startClean(newSeed(), []))), btn('Поделиться кодом', () => void share(), 'ghost'), btn('На заставку', () => (ui.closeModal(), title()), 'link')),
      ],
    });
  }
  function askCode() {
    const i = document.createElement('input');
    i.maxLength = 6;
    i.autocapitalize = 'characters';
    i.autocomplete = 'off';
    i.spellcheck = false;
    i.setAttribute('aria-label', 'Код вечера');
    i.className = 'codein';
    const go = () => {
      const s = seedOf(i.value.trim().toUpperCase());
      if (s === null) return ui.toast('Такого кода нет. В нём шесть букв и цифр');
      ui.closeModal();
      first(() => startClean(s, [], true));
    };
    i.onkeydown = e => e.key === 'Enter' && go();
    ui.openModal({ title: 'Код вечера', body: [el('p', '', 'Введи код, который показали после уборки.'), i, el('div', 'acts', btn('Открыть', go))] });
    i.focus();
  }
  /** Сменить игру из меню: через затемнение, чтобы сцена не перестраивалась на глазах. */
  async function swap(go: () => void) {
    drop();
    const me = run;
    ui.hush();
    ctx.audio.unlock();
    await ui.fade(true, 350);
    if (me !== run) return;
    if (!ui.started) ui.start();
    go();
    await ui.fade(false, 500);
  }
  /** Есть ли что терять, если уйти сейчас. */
  const begun = () => (lunch ? lunch.rules.state.time > 0 : clean ? clean.progress() > 0 : false);
  function leave(name: string, go: () => void) {
    if (!begun()) return void (ui.closeModal(), go());
    ui.openModal({
      title: name,
      body: [
        el('p', '', lunch ? 'Этот обед не сохранится.' : 'Эта уборка не сохранится.'),
        el('div', 'acts', btn('Да, бросить', () => (ui.closeModal(), go())), btn('Остаться', () => ui.closeModal(), 'ghost')),
      ],
    });
  }
  function modes() {
    const item = (id: 'lunch' | 'clean', name: string, sub: string, go: () => void) => {
      const here = mode === id,
        b = btn(name, () => leave(here ? `${name}: начать заново?` : `Перейти: ${name.toLowerCase()}?`, () => kit.later(swap(go))), here ? undefined : 'ghost');
      b.append(el('small', '', here ? 'Начать заново' : sub));
      if (here) b.setAttribute('aria-current', 'true');
      return b;
    };
    return el('div', 'acts modes', item('lunch', 'Обед', 'Перейти', startLunch), item('clean', 'Уборка', 'Перейти', () => startClean(newSeed(), [])));
  }
  function menu() {
    const acts: (HTMLElement | null)[] = [
      btn('Управление', () => openHelp(kit), 'ghost'),
      btn('Грамоты', () => openAlbum(kit), 'ghost'),
      canInstall() ? btn('Поставить на экран', () => openInstall(kit), 'ghost') : null,
      ui.started ? btn('На заставку', () => leave('Выйти на заставку?', title), 'ghost') : null,
    ];
    const range = (label: string, kind: 'all' | 'music') => {
      const r = document.createElement('input');
      r.type = 'range';
      r.min = '0';
      r.max = '100';
      r.value = String(save.get('vol-' + kind, kind === 'all' ? 80 : 70));
      r.oninput = () => {
        save.set('vol-' + kind, +r.value);
        ctx.audio.volume(kind, +r.value / 100);
      };
      return el('label', 'slider', label, r);
    };
    const q = document.createElement('select');
    for (const [v, t] of [['', 'сама решит'], ['0', 'простая'], ['1', 'средняя'], ['2', 'полная']]) q.append(new Option(t, v));
    q.value = String(save.get('quality', ''));
    q.onchange = () => {
      save.set('quality', q.value === '' ? '' : +q.value);
      ui.toast('Графика изменится после перезапуска');
    };
    ui.openModal({ title: 'Меню', body: [modes(), el('div', 'acts', ...(acts.filter(Boolean) as HTMLElement[])), range('Громкость', 'all'), range('Музыка', 'music'), el('label', 'slider', 'Графика', q)] });
  }
  let muted = save.get('muted', false);
  const mute = () => {
    muted = !muted;
    save.set('muted', muted);
    ctx.audio.mute(muted);
    ui.muted(muted);
  };
  ui.hooks.menu = menu;
  ui.hooks.mute = mute;
  ui.hooks.back = () => (lunch ? lunch.back() : clean ? clean.back() : undefined);
  ui.hooks.home = () => {
    if (lunch) lunch.station === 'kitchen' ? void ctx.rig.go(ctx.rig.pose === 'home' ? 'kitchen' : 'home') : void lunch.goto('kitchen');
    else if (clean) clean.goto(ctx.rig.pose === 'kitchen' ? 'home' : 'kitchen');
  };
  ui.hooks.key = c => {
    if (c === 'KeyH') ui.hooks.home();
    if (c === 'KeyM') mute();
    if (c === 'Space' || c === 'Enter') kit.skip();
  };
  ctx.audio.mute(muted);
  ui.muted(muted);
  ctx.audio.volume('all', save.get('vol-all', 80) / 100);
  ctx.audio.volume('music', save.get('vol-music', 70) / 100);
  /** На крупном плане прячем тех, кто встал между камерой и делом. */
  const CLOSE = new Set<string>(['fridgeL', 'fridgeR', 'fridges', 'freezer', 'micro', 'sink', 'coffee', 'board', 'counter']),
    FOLK = Object.keys(PEOPLE) as PersonId[];
  function clearView() {
    const close = CLOSE.has(ctx.rig.pose),
      far = ctx.camera.position.distanceTo(aim.set(...POSES[ctx.rig.pose].t)),
      { people } = ctx.entities;
    for (const id of FOLK) {
      if (!people.where(id)) continue;
      people.body(id).parent!.visible = !(close && people.head(id).distanceTo(ctx.camera.position) < far + 0.15);
    }
  }
  const aim = new THREE.Vector3();
  let booted = false;
  const api = {
    lunch: () => lunch,
    clean: () => clean,
    startLunch,
    startClean,
    title,
    codeOf,
    pieceOf: (s: number) => makeParty(s, [], []).piece.id,
    choreAt: (id: keyof typeof CHORE) => CHORE[id].at,
    kit,
  };
  (window as unknown as { __game: typeof api }).__game = api;
  return {
    update(dt) {
      if (!booted) {
        booted = true;
        title();
      }
      clean?.update(dt);
      clearView();
    },
  };
}
