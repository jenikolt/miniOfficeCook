// Правила без браузера: 500 обедов ботами, 500 вечеров, длина и целостность текстов. Несколько секунд.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const mods = { lunch: 'game/rules/lunch', party: 'game/rules/party', scatter: 'game/rules/scatter', rnd: 'game/rules/rnd', world: 'game/rules/world', people: 'game/content/people', food: 'game/content/food', dishes: 'game/content/dishes', awards: 'game/content/awards', nights: 'game/content/nights', pieces: 'game/content/masterpieces', finds: 'game/content/finds', left: 'game/content/leftovers', lines: 'game/content/lines', zina: 'game/content/zina', layout: 'core/layout', looks: 'core/looks' };
const out = await build({
  stdin: { contents: Object.entries(mods).map(([k, p]) => `export * as ${k} from './${p}';`).join('\n'), resolveDir: src },
  bundle: true, write: false, format: 'esm', logLevel: 'error', metafile: true,
});
const G = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const { createLunch, usedInLunch, SITUATIONS } = G.lunch;
const { makeParty, codeOf, seedOf, usedIn } = G.party;
const { FOOD, TRASH, DISHES, FINDS, STAINS, PIECES, TOOLS } = G.looks;
const { ZONES, SPOTS } = G.layout;
const STAFF = G.world.STAFF;
const GAMES = 500;

/* ---------- боты ---------- */
const inFridge = t => typeof t.at === 'object';
const okOf = (l, list) => list.filter(a => l.can(a).ok);
const every = (l, a) => l.state.things.filter(inFridge).map(t => ({ a, uid: t.uid }));
const tray = l => l.state.things.filter(t => t.at === 'tray');
const heats = (l, m = [1, 3, 6]) => tray(l).flatMap(t => m.map(min => ({ a: 'heat', uid: t.uid, min })));
const swaps = l => {
  const b = l.state.things.filter(t => t.swappable && inFridge(t));
  return b.flatMap(x => b.filter(y => y.uid > x.uid && y.look === x.look).map(y => ({ a: 'swap', uid: x.uid, with: y.uid })));
};
const REFILL = ['beans', 'milk', 'cups', 'tray'].map(what => ({ a: 'refill', what }));
const free = l => every(l, 'take').filter(a => { const t = l.state.things.find(x => x.uid === a.uid); return ['all', 'nobody', 'you', 'serega'].includes(t.owner); });
const foreign = l => every(l, 'take').filter(a => STAFF.includes(l.state.things.find(x => x.uid === a.uid).owner));
const pickMeal = (l, r, n = 3) => (tray(l).length < n ? okOf(l, free(l)) : []);
const STYLES = {
  random: (l, r) => {
    const all = okOf(l, [...every(l, 'sniff'), ...every(l, 'take'), ...every(l, 'aside'), ...heats(l), ...swaps(l), { a: 'tidy' }, { a: 'coffee', drink: 'black' }, { a: 'coffee', drink: 'latte' }, ...REFILL, { a: 'plunge' }, { a: 'washmug' }, { a: 'wait' }, ...tray(l).flatMap(t => [{ a: 'put', uid: t.uid }, { a: 'pour', uid: t.uid }]), ...['polite', 'blame', 'confess'].map(id => ({ a: 'write', id }))]);
    const kinds = [...new Set(all.map(a => a.a))];
    const k = r.pick(kinds);
    return r.chance(0.03) ? { a: 'eat' } : r.pick(all.filter(a => a.a === k));
  },
  honest: (l, r) => r.pick(pickMeal(l, r)) ?? (r.chance(0.5) && r.pick(okOf(l, heats(l, [1, 3])))) ?? null,
  thief: (l, r) => (tray(l).length < 4 && r.pick(okOf(l, foreign(l)))) || r.pick(okOf(l, heats(l, [3]))) || null,
  fish: (l, r) => {
    const f = l.state.things.filter(t => t.tags.includes('fish'));
    return r.pick(okOf(l, f.flatMap(t => [{ a: 'heat', uid: t.uid, min: 6 }, { a: 'heat', uid: t.uid, min: 3 }]))) || r.pick(okOf(l, f.map(t => ({ a: 'take', uid: t.uid })))) || r.pick(okOf(l, [{ a: 'wait' }]));
  },
  swapper: (l, r) => (l.state.time < 30 && (!l.state.noise && r.chance(0.6) ? okOf(l, [{ a: 'coffee', drink: 'black' }])[0] : r.pick(okOf(l, swaps(l))))) || r.pick(pickMeal(l, r)) || okOf(l, [{ a: 'wait' }])[0],
  barista: (l, r) => r.pick(okOf(l, REFILL)) || r.pick(okOf(l, [{ a: 'coffee', drink: 'latte' }, { a: 'coffee', drink: 'black' }])) || r.pick(pickMeal(l, r)) || null,
  plumber: (l, r) => r.pick(okOf(l, [{ a: 'plunge' }, { a: 'washmug' }])) || r.pick(pickMeal(l, r)) || null,
  digger: (l, r) => digSerega(l) || r.pick(pickMeal(l, r)) || null,
  sniffer: (l, r) => (l.state.time < 40 && r.pick(okOf(l, every(l, 'sniff').filter(a => l.state.things.find(t => t.uid === a.uid).at.fridge === 'right')))) || r.pick(pickMeal(l, r)) || null,
  ancient: (l, r) => (tray(l).length < 2 && r.pick(okOf(l, every(l, 'take').filter(a => l.state.things.find(t => t.uid === a.uid).fresh < 15)))) || null,
  museum: (l, r) => (l.state.traces.includes('serega') ? r.pick(pickMeal(l, r)) || null : lookSerega(l)),
  quick: (l, r) => r.pick(pickMeal(l, r, 2)) || null,
  fasting: (l, r) => (r.chance(0.6) ? okOf(l, [{ a: 'wait' }])[0] : r.pick(okOf(l, every(l, 'sniff')))) || okOf(l, [{ a: 'wait' }])[0],
  writer: (l, r) => r.pick(okOf(l, ['polite', 'confess', 'blame'].map(id => ({ a: 'write', id })))) || r.pick(pickMeal(l, r)) || null,
  watcher: (l, r) => (l.state.time < 45 && okOf(l, [{ a: 'wait' }])[0]) || r.pick(pickMeal(l, r)) || null,
};
/** Путь к контейнеру Серёги: отодвигать то, что перед ним. */
function digSerega(l) {
  const s = l.state.things.find(t => t.look === 'seregaBox');
  if (!inFridge(s)) return null;
  if (l.can({ a: 'take', uid: s.uid }).ok) return { a: 'take', uid: s.uid };
  return okOf(l, l.state.things.filter(t => inFridge(t) && t.at.fridge === 'right' && t.at.shelf === s.at.shelf && t.at.depth < s.at.depth && t.at.col <= s.at.col && t.at.col + t.at.wide > s.at.col).map(t => ({ a: 'aside', uid: t.uid })))[0];
}
/** Понюхать и оставить как есть. */
function lookSerega(l) {
  const a = digSerega(l);
  return a?.a === 'take' ? { a: 'sniff', uid: a.uid } : a;
}
const reads = b => b.filter(x => ['say', 'narr', 'note', 'ask'].includes(x.k));

function play(seed, style, history = [], spy = () => {}) {
  const l = createLunch(seed, history),
    r = G.rnd.makeRnd(seed * 31 + 7),
    asked = [],
    beats = [l.open()];
  let steps = 0;
  const uids = new Set(l.state.things.map(t => t.uid));
  assert.ok(beats[0].length <= 6, 'открытие длинное');
  while (!l.state.over) {
    assert.ok(++steps < 200, `зациклился: ${style} ${seed}`);
    const before = l.state.time;
    let a;
    if (l.state.asking) {
      const c = l.state.asking.choices.filter(x => !x.off);
      assert.ok(c.length >= 2 && c.length <= 3, `${l.state.asking.id}: вариантов ${c.length}`);
      a = { a: 'choose', id: r.pick(c).id };
    } else a = STYLES[style](l, r) || { a: 'eat' };
    const can = l.can(a);
    assert.ok(can.ok, `${style} ${seed}: ${JSON.stringify(a)} — ${can.why}`);
    const b = l.do(a);
    assert.ok(b.length, `нет отклика на ${JSON.stringify(a)}`);
    if (a.a === 'choose') assert.ok(reads(b).length, `выбор без ответа: ${asked.at(-1)}/${a.id}`);
    beats.push(b);
    spy(l, a, b);
    for (const x of b) {
      if (x.k === 'ask') asked.push(x.s.id);
      if (x.k === 'come') assert.ok(SPOTS[x.to], x.to);
      if (x.k === 'move') assert.ok(l.state.things.some(t => t.uid === x.uid));
      if (x.k === 'say') assert.ok(x.text.length <= 90, `${x.text.length}: ${x.text}`);
    }
    const s = l.state;
    assert.ok(s.time >= before && s.time <= 60);
    for (const v of Object.values(s.stats)) assert.ok(v >= 0 && v <= 100 && Number.isFinite(v));
    for (const v of [...Object.values(s.coffee), s.sink.clog]) assert.ok(v >= 0 && v <= 1);
    assert.equal(new Set(s.here.map(h => h.at)).size, s.here.length, 'двое на одном месте');
    assert.equal(new Set(s.here.map(h => h.who)).size, s.here.length);
    assert.ok(tray(l).length <= 4);
    assert.ok(!(s.asking && s.over));
  }
  return { l, res: l.result(), asked, beats, steps, uids };
}

/* ---------- обед ---------- */
const styles = Object.keys(STYLES);
const games = Array.from({ length: GAMES }, (_, i) => ({ style: styles[i % styles.length], ...play(1000 + i * 7919, styles[i % styles.length]) }));

test('обед: 500 партий без тупиков, 4–6 ситуаций, полный итог', () => {
  for (const g of games) {
    assert.ok(g.asked.length >= 4 && g.asked.length <= 6, `${g.style}: ситуаций ${g.asked.length}`);
    assert.equal(new Set(g.asked).size, g.asked.length, 'повтор ситуации');
    const r = g.res;
    assert.ok(r.dish && r.review && r.award.title && r.log.length >= 1);
    assert.equal(r.photo.length, 8);
    assert.equal(new Set(r.photo.map(p => p.who)).size, 8);
    assert.ok(r.photo.every(p => p.text && (!p.look || [...FOOD, ...TRASH, ...DISHES, ...FINDS].includes(p.look))));
    assert.deepEqual(r.log.map(x => x.time), r.log.map(x => x.time).sort());
  }
});
test('обед: чтения немного — на действие в среднем до 3 реплик, без завалов', () => {
  const all = games.flatMap(g => g.beats.slice(1, -1).map(b => reads(b).length));
  const avg = all.reduce((a, b) => a + b, 0) / all.length;
  assert.ok(avg < 3, `в среднем ${avg}`);
  const big = all.filter(n => n > 5).length / all.length;
  assert.ok(big < 0.02, `завалов ${(big * 100).toFixed(1)} %`);
});
test('обед: исходы разные', t => {
  const n = {}, d = {}, s = {};
  for (const g of games) {
    n[g.res.award.id] = (n[g.res.award.id] ?? 0) + 1;
    d[g.res.dish] = (d[g.res.dish] ?? 0) + 1;
    g.asked.forEach(a => (s[a] = (s[a] ?? 0) + 1));
  }
  t.diagnostic('грамоты: ' + Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  t.diagnostic(`названий обеда: ${Object.keys(d).length}; ситуаций встретилось: ${Object.keys(s).length} из ${SITUATIONS.length}`);
  t.diagnostic('редкие: ' + Object.entries(s).sort((a, b) => a[1] - b[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', '));
  for (const [k, v] of Object.entries(n)) assert.ok(v / GAMES <= 0.25, `${k}: ${v}`);
  assert.equal(Object.keys(n).length, G.awards.AWARDS.length, 'недостижимы: ' + G.awards.AWARDS.filter(a => !n[a.id]).map(a => a.id));
  assert.ok(Object.keys(d).length >= 24);
  assert.equal(Object.keys(s).length, SITUATIONS.length, 'не выпали: ' + SITUATIONS.filter(x => !s[x.id]).map(x => x.id));
});
test('обед: каждый стиль приходит к разным грамотам', t => {
  for (const st of styles) t.diagnostic(st + ': ' + Object.entries(games.filter(g => g.style === st).reduce((o, g) => ((o[g.res.award.id] = (o[g.res.award.id] ?? 0) + 1), o), {})).map(e => e.join(' ')).join(', '));
  // Плов и голодовка — выбор однозначный, остальным есть куда свернуть.
  for (const st of styles.filter(s => !['digger', 'fasting'].includes(s))) {
    const a = new Set(games.filter(g => g.style === st).map(g => g.res.award.id));
    assert.ok(a.size >= 2, `${st}: ${[...a]}`);
  }
});
test('обед: записка Серёги достижима всегда', () => {
  let found = 0, eaten = 0;
  for (let i = 0; i < 100; i++) {
    const g = play(i * 101 + 5, 'digger');
    const s = createLunch(i * 101 + 5, []).state.things.find(t => t.look === 'seregaBox');
    assert.equal(s.at.fridge, 'right');
    assert.equal(s.at.depth, 2);
    assert.match(s.note, /14\.03\.2011/);
    if (g.res.traces.includes('serega')) found++;
    if (g.res.award.id === 'serega') eaten++;
  }
  assert.equal(found, 100);
  assert.ok(eaten >= 95, `${eaten}`);
});
test('обед: холодильник — вещи не пересекаются, есть что менять и что есть', () => {
  for (let i = 0; i < 300; i++) {
    const { things, board } = createLunch(i, []).state, cell = new Set();
    for (const t of things) {
      assert.ok(FOOD.includes(t.look));
      const wide = G.looks.WIDE[t.look] ?? 1;
      assert.equal(t.at.wide, wide);
      assert.ok(t.at.col + wide <= 3);
      for (let c = 0; c < wide; c++) for (const d of wide > 1 ? [0, 1, 2] : [t.at.depth]) {
        const k = [t.at.fridge, t.at.shelf, t.at.col + c, d].join();
        assert.ok(!cell.has(k), `${i}: ${k}`);
        cell.add(k);
      }
      if (t.label) assert.ok(t.label.length <= 14, t.label);
    }
    const box = things.filter(t => t.swappable);
    assert.ok(box.some(a => box.some(b => a !== b && a.look === b.look)), 'нет пары для этикеток');
    assert.ok(things.length >= 26 && things.length <= 34, `${things.length}`);
    assert.ok(things.filter(t => ['all', 'nobody'].includes(t.owner)).length >= 6);
    assert.equal(board.length, 4);
  }
});
test('обед: отказ всегда с причиной, соседи по действию не ломаются', () => {
  const l = createLunch(77, []);
  l.open();
  const uid = l.state.things[0].uid;
  const acts = [{ a: 'heat', uid, min: 3 }, { a: 'swap', uid, with: uid }, { a: 'write', id: 'x' }, { a: 'choose', id: 'x' }, { a: 'put', uid }, { a: 'pour', uid }, { a: 'tidy' }, { a: 'sniff', uid: 999 }];
  for (const a of acts) {
    const c = l.can(a);
    assert.equal(c.ok, false, a.a);
    assert.ok(c.why && c.why.length <= 45, c.why);
    assert.deepEqual(l.do(a), []);
  }
});
test('обед: шалость видят, если не шумит кофемашина', () => {
  let seen = 0, quiet = 0;
  for (let i = 0; i < 200; i++)
    play(i * 17 + 3, 'random', [], l => {
      const s = l.state, sw = swaps(l).find(a => l.can(a).ok);
      if (!sw || s.asking || s.over) return;
      const c = l.can(sw);
      assert.equal(!!c.seen, s.here.length > 0 && s.noise <= 0);
      c.seen ? seen++ : quiet++;
    });
  assert.ok(seen > 20 && quiet > 20);
});
test('обед: отложенная реакция на подмену — веган и холодец, директор и пюре', () => {
  const pair = { design: 'Оно дрожит', boss: '…' }, hit = { design: 0, boss: 0 };
  for (let i = 0; i < 400 && !(hit.design && hit.boss); i++)
    for (const [who, x, y] of [['design', 'МИРА', 'Т.И. ХОЛОДЕЦ'], ['boss', 'В.П. ДИЕТА', 'ДЕТСКОЕ']]) {
      const l = createLunch(i, []), get = n => l.state.things.find(t => t.label === n);
      l.open();
      const a = get(x), b = get(y);
      if (!a || !b || !l.can({ a: 'swap', uid: a.uid, with: b.uid }).ok) continue;
      const said = [...l.do({ a: 'swap', uid: a.uid, with: b.uid })];
      for (let k = 0; k < 40 && !l.state.over; k++) said.push(...(l.state.asking ? l.do({ a: 'choose', id: l.state.asking.choices[0].id }) : l.do(l.can({ a: 'wait' }).ok && l.state.time < 55 ? { a: 'wait' } : { a: 'eat' })));
      if (said.some(s => s.k === 'say' && s.who === who && s.text.startsWith(pair[who]))) hit[who]++;
    }
  assert.ok(hit.design && hit.boss, JSON.stringify(hit));
});
test('обед: рыба — вонь, письмо через минуту, след для уборки', () => {
  let n = 0;
  for (const g of games.filter(g => g.style === 'fish' && g.res.traces.includes('fish'))) {
    n++;
    assert.ok(g.beats.some(b => b.some((x, i) => x.k === 'micro' && b.slice(i).some(y => y.k === 'narr'))), 'micro раньше реакции');
    assert.ok(g.asked.includes('reply') || g.asked.includes('evac') || g.beats.flat().some(x => x.k === 'note' && /рыб/i.test(x.note.text)), g.asked.join());
  }
  assert.ok(n > 10, `${n}`);
});
test('обед: одно зерно — та же партия; история убирает повторы', () => {
  for (const st of styles) assert.deepEqual(play(4242, st).beats, play(4242, st).beats);
  let same = 0, plain = 0, all = 0;
  for (let i = 0; i < 120; i++) {
    const a = play(i, 'quick'), h = usedInLunch(a.l), b = play(i + 5000, 'quick', h), c = play(i + 5000, 'quick');
    same += b.asked.filter(x => h.includes(x)).length;
    plain += c.asked.filter(x => h.includes(x)).length;
    all += b.asked.length;
  }
  assert.ok(same < plain * 0.6, `с историей ${same}, без ${plain} из ${all}`);
});

/* ---------- вечер ---------- */
const size = z => ZONES[z].size;
const parties = Array.from({ length: GAMES }, (_, i) => {
  const traces = i % 2 ? games[i].res.traces : [];
  return { traces, p: makeParty(i * 104729 + 13, traces, []) };
});
test('вечер: 500 раз — количество, зоны, края, расстояния', t => {
  const range = { trash: [22, 32], stain: [14, 22], dish: [5, 8], find: [3, 4] }, sum = {};
  for (const { p } of parties) {
    for (const [k, [a, b]] of Object.entries(range)) {
      const n = p.mess.filter(m => m.k === k).length;
      sum[k] = (sum[k] ?? 0) + n;
      assert.ok(n >= a && n <= b, `${p.code}: ${k} ${n}`);
    }
    assert.ok(p.chores.length >= 2 && p.chores.length <= 3);
    assert.equal(new Set(p.chores.map(c => c.id)).size, p.chores.length);
    assert.ok(p.guests.length >= 5 && p.guests.length <= 7);
    assert.ok(p.events.length >= 4 && p.events.length <= 6);
    assert.equal(new Set(p.mess.map(m => m.uid)).size, p.mess.length);
    const block = G.pieces.MASTERPIECES.find(m => m.id === p.piece.id);
    assert.ok(!p.chores.some(c => c.id === block.noChore));
    const items = {}, stains = {};
    for (const m of p.mess) {
      const [W, H] = size(m.zone), x = m.u * W, y = m.v * H;
      assert.ok(m.u >= 0 && m.u <= 1 && m.v >= 0 && m.v <= 1);
      assert.ok(!block.block.includes(m.zone), `${p.piece.id}: занято ${m.zone}`);
      assert.ok(p.events[m.ev], 'ссылка на событие');
      if (m.k === 'stain') {
        assert.ok(STAINS.includes(m.stain));
        assert.ok(x - m.w / 2 > -1e-9 && x + m.w / 2 < W + 1e-9 && y - m.h / 2 > -1e-9 && y + m.h / 2 < H + 1e-9, `пятно за краем: ${m.stain}@${m.zone}`);
        for (const o of (stains[m.zone] ??= [])) assert.ok(Math.abs(o.x - x) >= (o.w + m.w) / 2 || Math.abs(o.y - y) >= (o.h + m.h) / 2, 'пятно на пятне');
        stains[m.zone].push({ x, y, w: m.w, h: m.h });
        if (m.stain === 'marker') assert.ok(m.text);
      } else {
        const r = G.scatter.RADIUS[m.look];
        assert.ok(r, m.look);
        assert.ok(!G.scatter.vertical(m.zone), `${m.look} на стене`);
        assert.ok(x >= Math.min(r, W / 2) - 1e-9 && x <= W - Math.min(r, W / 2) + 1e-9);
        for (const o of (items[m.zone] ??= [])) assert.ok(Math.hypot(o.x - x, o.y - y) >= o.r + r, `${m.look} лежит на ${o.look} (${m.zone})`);
        items[m.zone].push({ x, y, r, look: m.look });
      }
    }
  }
  t.diagnostic('в среднем: ' + Object.entries(sum).map(([k, v]) => `${k} ${(v / GAMES).toFixed(1)}`).join(', '));
});
test('вечер: причины раньше следствий, у каждого события есть улики', t => {
  const defs = [...G.nights.NIGHTS, ...G.pieces.MASTERPIECES.map(m => m.event)], met = {};
  let bare = 0, all = 0, links = 0;
  for (const { p, traces } of parties) {
    const ids = usedIn(p), known = new Set(), shift = p.events.length - ids.length;
    assert.ok(shift === 0 || (shift === 1 && traces.length));
    assert.equal(new Set(ids).size, ids.length);
    ids.forEach((id, i) => {
      const d = defs.find(x => x.id === id), e = p.events[i + shift];
      met[id] = (met[id] ?? 0) + 1;
      if (d.needs) { assert.ok(known.has(d.needs), `${id} без причины`); links++; }
      if (d.gives) known.add(d.gives);
      assert.equal(e.title, d.title);
      assert.ok(e.who.every(w => p.guests.includes(w)) && new Set(e.who).size === e.who.length);
      assert.equal(e.at.length, e.who.length);
      assert.equal(new Set(e.at).size, e.at.length);
      assert.ok(e.at.every(s => SPOTS[s]) && !/undefined/.test(e.text));
      all++;
      if (p.mess.filter(m => m.ev === i + shift).length < 2) bare++;
    });
    const night = p.events.map(e => { const [h, m] = e.time.split(':').map(Number); return (h < 12 ? h + 24 : h) * 60 + m; });
    assert.deepEqual(night, [...night].sort((a, b) => a - b));
  }
  t.diagnostic('редкие события: ' + defs.map(d => [d.id, met[d.id] ?? 0]).sort((a, b) => a[1] - b[1]).slice(0, 8).join(' '));
  t.diagnostic(`причинных связей на вечер ${(links / GAMES).toFixed(1)}; событий встретилось ${Object.keys(met).length} из ${defs.length}`);
  assert.ok(links / GAMES >= 2);
  assert.ok(bare / all < 0.02, `без улик ${bare} из ${all}`);
  assert.equal(Object.keys(met).length, defs.length, 'не выпали: ' + defs.filter(d => !met[d.id]).map(d => d.id));
});
test('вечер: шедевр, находки, Зина', () => {
  const pieces = {};
  for (const { p, traces } of parties) {
    pieces[p.piece.id] = (pieces[p.piece.id] ?? 0) + 1;
    assert.equal(p.piece.steps.length, PIECES[p.piece.id] - 1);
    assert.ok(p.piece.steps.every(s => ['hand', 'sponge', 'scraper'].includes(s.tool) && s.text && s.done));
    assert.ok(p.events[p.piece.ev]);
    for (const c of p.chores) assert.ok(p.events[c.ev] && c.text && c.done);
    const f = p.mess.filter(m => m.k === 'find');
    assert.equal(new Set(f.map(m => m.look)).size, f.length);
    for (const m of f) {
      assert.equal(m.choices.length, 3);
      assert.equal(new Set(m.choices).size, 3);
      assert.ok(m.choices.includes(m.owner) && m.choices.every(c => p.guests.includes(c)));
    }
    assert.ok(p.zina.idle.length >= 6 && p.zina.start && p.zina.half && p.zina.last && p.zina.end);
    assert.equal(p.serega, !traces.includes('serega'));
  }
  assert.equal(Object.keys(pieces).length, Object.keys(PIECES).length);
});
test('вечер: код, зерно и следы обеда', () => {
  for (let i = 0; i < 500; i++) {
    const s = (i * 2654435761) % 1e9, p = makeParty(s, [], i % 3 ? ['p:tree', 'cups', 'karaoke'] : []);
    assert.match(p.code, /^[34679A-Y]{6}$/);
    assert.equal(seedOf(p.code), p.seed);
    assert.equal(codeOf(p.seed), p.code);
    assert.deepEqual(makeParty(seedOf(p.code), [], []), p);
  }
  for (const bad of ['', 'ABC', '000000', 'ППППППП', 'OOOOOO', 'абвгде']) assert.equal(seedOf(bad), null, bad);
  const c = codeOf(12345), abc = '34679ACDEFGHJKMNPQRTVWXY';
  for (let i = 0; i < 6; i++) for (const x of abc) if (x !== c[i]) assert.notEqual(seedOf(c.slice(0, i) + x + c.slice(i + 1)), 12345);
  const all = [...new Set(G.left.LEFTOVERS.flatMap(l => l.trace))];
  for (const tr of all) {
    const a = makeParty(99, [], []), b = makeParty(99, [tr], []);
    assert.equal(b.events.length, a.events.length + 1, tr);
    assert.deepEqual(b.events.slice(1), a.events);
    assert.deepEqual(b.mess.slice(0, a.mess.length).map(m => ({ ...m, ev: m.ev - 1 })), a.mess);
    assert.ok(b.mess.length > a.mess.length || b.chores.length > a.chores.length, `след не виден: ${tr}`);
  }
  // Всё, что обед может оставить, вечер понимает.
  for (const g of games) for (const x of g.res.traces) assert.ok(all.includes(x), `след без продолжения: ${x}`);
});
test('вечер: история убирает повторы', () => {
  let rep = 0;
  for (let i = 0; i < 100; i++) {
    let h = [];
    for (let k = 0; k < 4; k++) {
      const p = makeParty(i * 1000 + k, [], h), ids = usedIn(p);
      if (ids.some(x => x.startsWith('p:') && h.includes(x))) rep++;
      h = [...h, ...ids].slice(-24);
    }
  }
  assert.ok(rep < 12, `повторов шедевра ${rep} из 300`);
});

/* ---------- тексты ---------- */
const strings = o => (typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(strings) : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);
test('каталоги: объём, ссылки, длина', () => {
  const { FOODS } = G.food;
  assert.ok(FOODS.length >= 60 && G.dishes.DISHES_BOOK.length >= 24 && G.awards.AWARDS.length >= 16 && SITUATIONS.length >= 34);
  assert.ok(G.nights.NIGHTS.length + 12 >= 32);
  for (const [n, l] of Object.entries({ FOODS, s: SITUATIONS, a: G.awards.AWARDS, d: G.dishes.DISHES_BOOK, n: G.nights.NIGHTS, f: G.finds.FIND_BOOK })) assert.equal(new Set(l.map(x => x.id)).size, l.length, n);
  for (const s of SITUATIONS) {
    assert.ok(s.options.length >= 2 && s.options.length <= 3, s.id);
    for (const o of s.options) {
      assert.ok(o.text.length <= 48, `${s.id}/${o.id}: ${o.text.length}`);
      assert.ok((o.hint ?? '').length <= 40, `${s.id}/${o.id}: ${o.hint}`);
    }
  }
  for (const g of games) for (const b of g.beats.flat()) if (b.k === 'ask') assert.ok(b.s.text.length <= 220 && !/undefined/.test(b.s.text), `${b.s.id}: ${b.s.text.length}`);
  const looks = [...TRASH, ...DISHES];
  for (const line of [...G.nights.NIGHTS, ...G.pieces.MASTERPIECES.map(m => m.event), ...G.left.LEFTOVERS].flatMap(e => e.mess)) {
    const m = /^(~?)(\w+)@(\w+)(?:\*(\d))?(?::(.+))?$/.exec(line);
    assert.ok(m, line);
    assert.ok((m[1] ? STAINS : looks).includes(m[2]), line);
    assert.ok(ZONES[m[3]], line);
  }
  const finds = new Set(G.finds.FIND_BOOK.map(f => f.id));
  for (const e of [...G.nights.NIGHTS, ...G.pieces.MASTERPIECES.map(m => m.event)]) for (const f of e.finds ?? []) assert.ok(finds.has(f), `${e.id}: ${f}`);
  for (const f of G.finds.FIND_BOOK) assert.ok(FINDS.includes(f.look) && f.zones.every(z => ZONES[z]));
  assert.ok(TOOLS.length);
});
test('тексты: без сдвоенных восклицаний, лишних пробелов и канцелярита', () => {
  const all = [G.food.FOODS, G.dishes.DISHES_BOOK, G.awards.AWARDS, G.finds.FIND_BOOK, G.pieces.MASTERPIECES, G.left.LEFTOVERS, G.lines, G.zina, G.people].flatMap(strings).concat(games.flatMap(g => g.beats.flat().flatMap(strings)), parties.flatMap(({ p }) => strings(p.events)));
  for (const s of new Set(all)) {
    if (/!{2}/.test(s) || / {2}| [,.;!?]| :(?!\))/.test(s) || /данн(ый|ая|ое) |осуществ|является/i.test(s)) assert.fail(s);
  }
});
test('правила не знают про браузер, дату и Math.random', () => {
  const code = out.outputFiles[0].text;
  for (const bad of ['Math.random', 'Date.now', 'new Date', 'document.', 'window.', 'setTimeout']) assert.ok(!code.includes(bad), bad);
  assert.ok(!Object.keys(out.metafile.inputs).some(f => /node_modules/.test(f)));
});
