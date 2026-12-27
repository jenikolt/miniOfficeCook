// Звук без браузера: рецепты, края и громкость записей, характер ключевых звуков, голоса, партитуры, поведение тракта на поддельном Web Audio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const root = fileURLToPath(new URL('..', import.meta.url)),
  out = await build({
    stdin: {
      contents: `export * from './audio/bank';export * from './audio/dsp';export * from './audio/tunes';export * from './audio/instruments';export * from './audio/speech';export * from './audio/loops';
export { BEDS } from './audio/beds';export { Sound } from './audio/sound';export { Emitter } from './core/events';`,
      resolveDir: root + 'src',
    },
    bundle: true,
    write: false,
    format: 'esm',
    logLevel: 'error',
  }),
  A = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64')),
  types = readFileSync(root + 'src/core/types.ts', 'utf8'),
  names = m => [...m[1].matchAll(/'(\w+)'/g)].map(m => m[1]),
  SOUNDS = names(types.match(/SOUNDS = \[([\s\S]*?)\]/)),
  LOOPS = names(types.match(/type LoopName =([\s\S]*?);/)),
  PEOPLE = names(readFileSync(root + 'src/game/schema.ts', 'utf8').match(/type PersonId =([^;]*);/));
const run = g => {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
};
const takes = new Map();
const cook = (n, i = 0) => {
  const k = n + i;
  if (!takes.has(k)) takes.set(k, run(A.cook(A.BOOK[n], A.seedOf(n), i)));
  return takes.get(k);
};
const peak = d => d.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
/** Сила на частоте f (алгоритм Гёрцеля) с окном Ханна. */
function power(d, sr, f, at = 0, n = 8192) {
  const c = 2 * Math.cos((2 * Math.PI * f) / sr);
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    const y = (d[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)) + c * a - b;
    b = a;
    a = y;
  }
  return a * a + b * b - c * a * b;
}
/** Доля энергии в полосе по окнам всей записи. */
function share({ d, sr }, lo, hi) {
  let a = 0,
    b = 0;
  for (let f = 40; f < Math.min(12000, sr * 0.45); f *= 1.06) {
    let e = 0;
    for (let at = 0; at + 4096 < d.length; at += Math.max(4096, d.length >> 4)) e += power(d, sr, f, at, 4096);
    e *= f; // шаг сетки растёт вместе с частотой
    b += e;
    if (f >= lo && f < hi) a += e;
  }
  return a / b;
}
/** Высота голоса, Гц: максимум автокорреляции в окне. */
function pitch({ d, sr }, at, lo = 60, hi = 640) {
  const n = 900;
  let best = 0,
    e0 = 1e-12,
    lag = 0;
  for (let i = 0; i < n; i++) e0 += (d[at + i] ?? 0) ** 2;
  const r = [];
  for (let l = Math.floor(sr / hi); l < sr / lo; l++) {
    let s = 0,
      e = 1e-12;
    for (let i = 0; i < n; i++) {
      s += (d[at + i] ?? 0) * (d[at + i + l] ?? 0);
      e += (d[at + i + l] ?? 0) ** 2;
    }
    r[l] = s / Math.sqrt(e * e0);
    if (r[l] > best) best = r[l];
  }
  for (let l = Math.floor(sr / hi) + 1; l < r.length - 1 && !lag; l++)
    if (r[l] > best * 0.9 && r[l] >= r[l - 1] && r[l] >= r[l + 1]) lag = l;
  return best > 0.55 && lag ? sr / lag : 0;
}
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
test('у каждого имени контракта есть звук', () => {
  assert.ok(SOUNDS.length > 40);
  for (const n of SOUNDS) assert.ok(A.SHOTS[n], `нет звука ${n}`);
  for (const n of LOOPS) for (const b of A.LOOPS[n]?.beds ?? assert.fail(`нет петли ${n}`)) assert.ok(A.BEDS[b], b);
});
test('записи: без NaN, без щелчка на краях, громкость как задумана', () => {
  for (const [n, o] of Object.entries(A.SHOTS))
    for (let i = 0; i < (o.n ?? 1); i++) {
      const { d, sr } = cook(n, i),
        p = peak(d);
      assert.ok(d.every(Number.isFinite), `${n}: NaN`);
      assert.ok(p > 0.005 && p < 0.95, `${n}: пик ${p}`);
      assert.ok(Math.abs(d[0]) < p * 0.02 && Math.abs(d.at(-1)) < p * 0.002, `${n}: край ${d[0]} ${d.at(-1)}`);
      assert.ok(peak(d.subarray(-Math.round(sr * 0.01))) < p * 0.09, `${n}: хвост оборван`);
      assert.ok(Math.abs(A.loud(d, sr) - o.lv) < 2.5, `${n}: громкость ${A.loud(d, sr)}`);
    }
});
test('варианты одного звука различаются', () => {
  for (const [n, o] of Object.entries(A.SHOTS)) {
    if ((o.n ?? 1) < 2) continue;
    const a = cook(n, 0).d,
      b = cook(n, 1).d;
    let e = 0,
      q = 0;
    for (let i = 0; i < a.length; i++) {
      e += (a[i] - (b[i] ?? 0)) ** 2;
      q += a[i] ** 2;
    }
    assert.ok(e > q * 0.02, n);
  }
});
test('петли бесшовны и ровные', () => {
  for (const n of Object.keys(A.BEDS)) {
    const { d, sr } = cook(n),
      p = peak(d);
    assert.ok(d.every(Number.isFinite), n);
    // стык не заметнее обычного хода сигнала
    let step = 0;
    for (let i = 1; i < d.length; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1]));
    assert.ok(Math.abs(d[0] - d.at(-1)) <= step, `${n}: шов`);
    assert.ok(p < 0.95, `${n}: пик ${p}`);
    const half = d.length >> 1,
      k = A.loud(d.subarray(0, half), sr, true) - A.loud(d.subarray(half), sr, true);
    assert.ok(Math.abs(k) < 2.5, `${n}: перекос ${k}`);
  }
});
test('имена петель и ударов не совпадают', () => {
  for (const n of Object.keys(A.BEDS)) assert.ok(!A.SHOTS[n], n);
});
test('громкость ударов: важное слышно, фоновое не лезет, разброс в пределах', () => {
  const l = n => A.SHOTS[n].lv;
  assert.ok(l('boom') > Math.max(...SOUNDS.filter(n => n !== 'boom').map(l)), 'взрыв громче всех');
  assert.ok(Math.max(...SOUNDS.map(l)) - Math.min(...SOUNDS.map(l)) <= 21);
  for (const n of ['click', 'step', 'clock', 'whoosh']) assert.ok(l(n) < l('good') - 5, n);
});
test('кофемашина громкая, но не режет', () => {
  const lv = n => A.BEDS[n].lv;
  for (const n of Object.keys(A.BEDS)) if (n !== 'coffee') assert.ok(lv('coffee') > lv(n) + 9, n);
  const c = cook('coffee');
  assert.ok(share(c, 40, 1600) > 0.8, `низ ${share(c, 40, 1600)}`);
  assert.ok(share(c, 3000, 12000) < 0.05, `верх ${share(c, 3000, 12000)}`);
});
test('дзынь звенит долго и на одной ноте, взрыв начинается с низкого удара', () => {
  const { d, sr } = cook('microDing'),
    e = (a, b) => peak(d.subarray(a * sr, b * sr));
  assert.ok(e(1, 1.1) > e(0, 0.1) * 0.015 && e(1, 1.1) < e(0, 0.1) * 0.4);
  assert.ok(share(cook('microDing'), 2150, 2290) > 0.5);
  const b = cook('boom');
  assert.ok(share({ d: b.d.subarray(0, b.sr * 0.4), sr: b.sr }, 40, 400) > 0.6);
});
test('победа над засором: бульканье поднимается и ускоряется', () => {
  const { d, sr } = cook('unclog'),
    cut = (a, b) => ({ d: d.subarray(a * sr, b * sr), sr }),
    mid = x => share(x, 40, 230) / share(x, 230, 700);
  assert.ok(mid(cut(0.15, 0.8)) > mid(cut(1.4, 2.05)) * 1.2, `${mid(cut(0.15, 0.8))} ${mid(cut(1.4, 2.05))}`);
});
// ——— голоса
const speak = (who, text, mood = 'ok') => A.parse(text).map((w, i) => ({ w, ...A.utter(who, w, mood, 40 + i) })),
  heights = list =>
    list.flatMap(({ s }) => {
      const o = [];
      for (let at = 300; at + 1400 < s.d.length; at += 330) {
        const f = pitch(s, at);
        if (f) o.push(f);
      }
      return o;
    });
const TEXT = 'Коллеги, минуточку внимания, кто-то опять занял всю полку.';
test('слова: без NaN, края тихие, длина по тексту и не бесконечная', () => {
  assert.equal(PEOPLE.length, 11);
  const sec = t => speak('you', t).reduce((n, x) => n + x.s.d.length / x.s.sr + x.pause, 0);
  for (const who of PEOPLE)
    for (const m of Object.keys({ ok: 1, happy: 1, angry: 1, sick: 1, shock: 1, sad: 1, love: 1 }))
      for (const { s } of speak(who, 'Ух ты! КТО съел мой сырок?', m)) {
        assert.ok(s.d.every(Number.isFinite), who);
        const p = peak(s.d);
        assert.ok(p > 0.01 && p < 0.9, `${who} ${m}: пик ${p}`);
        assert.ok(Math.abs(s.d[0]) < 1e-6 && Math.abs(s.d.at(-1)) < p * 0.01, who);
      }
  assert.ok(sec('Ага.') < 0.9 && sec('Ага.') < sec(TEXT));
  assert.ok(sec(TEXT.repeat(20)) < 5, `длинная реплика ${sec(TEXT.repeat(20))}`);
  for (const t of ['…', '?!', '14.03.2011', 'OK', 'ъ', '🙂']) assert.ok(speak('you', t).length, t);
});
test('одиннадцать голосов вровень по громкости и различимы', () => {
  const v = PEOPLE.map(who => {
    const l = speak(who, TEXT);
    const e = l.reduce((n, x) => n + 10 ** (A.loud(x.s.d, x.s.sr) / 10), 0) / l.length;
    const t = A.TIMBRES[who];
    return { who, f: median(heights(l)), lv: 10 * Math.log10(e), t };
  });
  for (const x of v) assert.ok(Math.abs(x.lv + 29) < 3.5, `${x.who}: ${x.lv}`);
  for (const a of v)
    for (const b of v) {
      if (a.who >= b.who) continue;
      // расстояние в «едва заметных» шагах: высота, голова, темп, придыхание, нос, яркость, размах
      const d = Math.hypot(
        (12 * Math.log2(a.f / b.f)) / 1.5,
        (a.t.size - b.t.size) / 0.05,
        (a.t.rate - b.t.rate) / 0.7,
        (a.t.breath - b.t.breath) / 0.1,
        (a.t.nasal - b.t.nasal) / 0.25,
        Math.log2(a.t.tilt / b.t.tilt) / 0.4,
        (a.t.range - b.t.range) / 2.5,
      );
      assert.ok(d > 2, `${a.who} и ${b.who} похожи: ${d.toFixed(2)}`);
    }
});
test('интонация: вопрос вверх, точка вниз; злость выше и громче, грусть ниже и медленнее', () => {
  for (const who of ['boss', 'buh', 'you', 'hr', 'law']) {
    const end = t => {
        const h = heights(speak(who, t).slice(-1));
        return median(h.slice(-4)) / median(h.slice(0, 4));
      },
      q = end('Это вы взяли контейнер?'),
      p = end('Это вы взяли контейнер.');
    assert.ok(q > p * 1.08, `${who}: ${q} ${p}`);
  }
  const m = mood => {
    const l = speak('you', TEXT, mood);
    return {
      f: median(heights(l)),
      n: l.reduce((x, q) => x + q.s.d.length, 0),
      e: l.reduce((x, q) => x + A.loud(q.s.d, q.s.sr), 0) / l.length,
    };
  };
  const ok = m('ok'),
    bad = m('angry'),
    sad = m('sad');
  assert.ok(bad.f > ok.f * 1.05 && bad.e > ok.e + 1 && bad.n < ok.n, JSON.stringify([ok, bad]));
  assert.ok(sad.f < ok.f * 0.97 && sad.e < ok.e && sad.n > ok.n, JSON.stringify([ok, sad]));
});
// ——— партитуры
test('темы: такты полные, сильная доля без грязи', () => {
  for (const [name, s, beats] of [
    ['обед А', A.LUNCH.A, 4],
    ['обед Б', A.LUNCH.B, 4],
    ['вальс', A.WALTZ, 3],
    ['диско', A.DISCO, 4],
  ]) {
    assert.equal(s.ch.length, s.tune.length, name);
    s.tune.forEach((bar, i) => {
      for (const q of bar) {
        assert.ok(q.at + q.len <= beats + 1e-6, `${name}, такт ${i + 1}`);
        assert.ok(q.n >= 62 && q.n <= 84, `${name}, такт ${i + 1}: нота ${q.n}`);
      }
    });
  }
});
test('ноты: инструмент записан, строй верный, сдвиг скорости невелик', () => {
  let r = 1;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const n of Object.keys(A.SONGS)) {
    const song = A.SONGS[n]();
    for (let b = 0; b < 160; b++)
      for (const h of song.bar(b, rnd, 1).hits) {
        assert.ok(h.at >= 0 && h.at < song.beats && h.g > 0 && h.g <= 1, `${n} ${b} ${h.i} ${h.at}`);
        if (!A.DRUMS.has(h.i)) assert.ok(Math.abs(A.nearest(h.i, h.n) - h.n) <= 6, `${n}: ${h.i} ${h.n}`);
      }
  }
  // запись ноты звучит на своей высоте, до 15 центов
  for (const [k, i] of Object.entries(A.INST)) {
    if (A.DRUMS.has(k)) continue;
    for (const n of i.notes) {
      const { d, sr } = cook(A.keyOf(k, n)),
        f = A.hz(n);
      let best = 0,
        top = 0;
      for (let c = -60; c <= 60; c += 5) {
        const p = power(d, sr, f * 2 ** (c / 1200), 2000, 16384);
        if (p > top) ((top = p), (best = c));
      }
      assert.ok(Math.abs(best) <= 15, `${k} ${n}: ${best} центов`);
    }
  }
});
test('вальс собирается по мере чистоты', () => {
  const set = d => {
    const song = A.SONGS.clean(),
      s = new Set();
    for (let b = 0; b < 36; b++) for (const h of song.bar(b, () => 0.5, d).hits) s.add(h.i);
    return s;
  };
  const n = [0, 0.3, 0.5, 0.7, 1].map(d => set(d).size);
  assert.deepEqual([...set(0)], ['box']);
  for (let i = 1; i < n.length; i++) assert.ok(n[i] > n[i - 1], n.join());
});

// ——— тракт на поддельном Web Audio
function fake() {
  const live = new Set();
  let sources = [];
  class Param {
    value = 0;
    setValueAtTime(v) {
      assert.ok(Number.isFinite(v));
      this.value = v;
    }
    cancelScheduledValues() {}
    setTargetAtTime(v, t, k) {
      assert.ok(Number.isFinite(v) && Number.isFinite(t) && k > 0);
      this.value = v;
    }
  }
  class Node {
    constructor(ac) {
      this.ac = ac;
      for (const p of ['gain', 'frequency', 'Q', 'pan', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release'])
        this[p] = new Param();
    }
    connect(n) {
      live.add(this);
      return n;
    }
    disconnect() {
      live.delete(this);
    }
    start(t = 0) {
      this.from = Math.max(t, this.ac.currentTime);
      sources.push(this);
    }
    stop(t = 0) {
      assert.ok(this.from !== undefined, 'stop раньше start');
      this.till = t;
    }
  }
  class AC {
    currentTime = 0;
    sampleRate = 48000;
    state = 'suspended';
    destination = new Node(this);
    calls = [];
    createBuffer(c, n, sr) {
      const ch = Array.from({ length: c }, () => new Float32Array(n));
      return { duration: n / sr, length: n, getChannelData: i => ch[i], copyToChannel: (d, i) => ch[i].set(d) };
    }
    async resume() {
      this.state = 'running';
      this.calls.push('resume');
    }
    async suspend() {
      this.state = 'suspended';
      this.calls.push('suspend');
    }
    go(dt) {
      if (this.state !== 'running') return;
      this.currentTime += dt;
      const end = sources.filter(
        s => Math.min(s.till ?? Infinity, s.loop ? Infinity : s.from + s.buffer.duration / s.playbackRate.value) <= this.currentTime,
      );
      sources = sources.filter(s => !end.includes(s));
      for (const s of end) s.onended?.();
    }
    get playing() {
      return sources.length;
    }
  }
  for (const n of ['Gain', 'BiquadFilter', 'StereoPanner', 'BufferSource', 'Convolver', 'WaveShaper', 'DynamicsCompressor'])
    AC.prototype['create' + n] = function () {
      return new Node(this);
    };
  return { AC, live };
}
function scene(qa = false) {
  const { AC, live } = fake(),
    on = {};
  let made = null;
  globalThis.window = {
    AudioContext: class extends AC {
      constructor() {
        super();
        made = this;
      }
    },
  };
  globalThis.document = { hidden: false, addEventListener: (n, f) => (on[n] = f) };
  globalThis.addEventListener = (n, f) => (on[n] = f);
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -9, 1],
    ctx = {
      camera: { matrixWorldInverse: { elements: I }, projectionMatrix: { elements: [2.4, 0, 0, 0, 0, 4.3] } },
      env: { mood: 0, moodTo: 0, dawn: 0, dawnTo: 0 },
      entities: { people: { head: () => ({ x: -1, y: 1.6, z: 0 }) } },
      events: new A.Emitter(),
      quality: { mobile: false },
      qa,
    },
    s = new A.Sound(ctx);
  while (s.bank.left) s.bank.work(100);
  const go = async (sec, f) => {
    for (let i = 0; i < sec * 30; i++) {
      f?.(i);
      s.update(1 / 30);
      made?.go(1 / 30);
      if (i % 30 === 0) await null;
    }
  };
  return { s, ctx, live, on, go, ac: () => made };
}
test('до первого касания контекста нет', async () => {
  const { s, go, ac } = scene();
  s.play('put');
  s.loop('fridge', 1);
  s.voice('boss', 'Где сырок?');
  s.music('lunch');
  await go(1);
  assert.equal(ac(), null);
  s.unlock();
  assert.equal(ac().state, 'running');
});
test('в проверках (qa) звука нет и ничего не печётся', async () => {
  const { AC } = fake();
  let made = 0;
  globalThis.window = {
    AudioContext: class extends AC {
      constructor() {
        super();
        made++;
      }
    },
  };
  const s = new A.Sound({ events: new A.Emitter(), env: { dawn: 0 }, quality: { mobile: false }, qa: true }),
    left = s.bank.left;
  s.unlock();
  s.play('boom');
  s.loop('coffee', 1);
  s.voice('boss', 'Ау?');
  s.music('clean');
  s.volume('all', 0.5);
  s.mute(true);
  for (let i = 0; i < 30; i++) s.update(0.03);
  assert.equal(made, 0);
  assert.equal(s.bank.left, left);
});
test('голосов не больше 24, после тишины узлы отпущены', async () => {
  const { s, live, go, ac } = scene();
  s.unlock();
  await go(0.2);
  const base = live.size;
  let most = 0,
    nodes = 0;
  await go(4, i => {
    for (let q = 0; q < 6; q++) s.play(SOUNDS[(i * 6 + q) % SOUNDS.length], { pos: { x: 1, y: 1, z: 0 } });
    for (const l of LOOPS) s.loop(l, 1);
    if (i % 20 === 5) s.voice(PEOPLE[(i / 20) | 0], TEXT);
    if (i === 5) s.music('lunch');
    if (i === 60) s.music('party');
    most = Math.max(most, s.engine.count + s.engine.held);
    nodes = Math.max(nodes, live.size);
  });
  assert.ok(most <= 25, `голосов ${most}`);
  assert.ok(nodes < 260, `узлов ${nodes}`);
  for (const l of LOOPS) s.loop(l, 0);
  s.music(null);
  await go(14);
  assert.equal(s.engine.count, 0);
  assert.equal(s.engine.held, 0);
  assert.equal(ac().playing, 0, 'лишние источники');
  assert.ok(live.size <= base, `узлы текут: ${base} → ${live.size}`);
});
test('скрытая вкладка и выключенный звук останавливают контекст', async () => {
  const { s, on, go, ac } = scene();
  s.unlock();
  await go(0.2);
  document.hidden = true;
  on.visibilitychange();
  assert.equal(ac().state, 'suspended');
  document.hidden = false;
  on.visibilitychange();
  assert.equal(ac().state, 'running');
  s.mute(true);
  assert.equal(s.engine.master.gain.value, 0);
  assert.equal(ac().state, 'running', 'сначала угасание');
  await go(0.3);
  assert.equal(ac().state, 'suspended');
  s.play('boom');
  s.voice('hr', 'Ребята!');
  assert.equal(s.engine.count, 0);
  s.mute(false);
  assert.equal(ac().state, 'running');
  assert.equal(s.engine.master.gain.value, 1);
});
/** Когда стартуют ноты: по журналу источников. */
function starts(ac) {
  const log = [],
    make = ac.createBufferSource;
  ac.createBufferSource = function () {
    const n = make.call(this),
      go = n.start.bind(n);
    n.start = t => (log.push({ at: t, now: this.currentTime }), go(t));
    return n;
  };
  return log;
}
test('музыка: ровный ритм при редких кадрах, после зависания не вываливается кучей', async () => {
  const { s, ac } = scene();
  s.unlock();
  await null;
  const log = starts(ac());
  s.music('party');
  const frame = dt => (s.update(dt), ac().go(dt));
  for (let i = 0; i < 12 * 20; i++) frame(1 / 12);
  assert.ok(log.length > 150, `нот ${log.length}`);
  assert.ok(
    log.every(q => q.at >= q.now),
    'нота в прошлом',
  );
  const beat = 60 / 118,
    t = [...new Set(log.map(q => q.at.toFixed(4)))].map(Number).sort((a, b) => a - b),
    off = t.slice(1).map((x, i) => (x - t[i]) / beat);
  assert.ok(Math.min(...off) > 0.4, 'сбой ритма');
  const n = log.length;
  ac().go(3); // кадра не было три секунды
  for (let i = 0; i < 3; i++) frame(1 / 30);
  assert.ok(log.length - n < 24, `после паузы сразу ${log.length - n}`);
});
test('дорожки сменяются без разрыва, повтор той же ничего не перезапускает', async () => {
  const { s, go } = scene();
  s.unlock();
  s.music('lunch');
  await go(2);
  const t = s.score.track;
  s.music('lunch');
  await go(0.1);
  assert.equal(s.score.track, t);
  s.music('clean');
  await go(0.2);
  assert.notEqual(s.score.track, t);
  assert.equal(s.score.tails.length, 1);
  await go(3);
  assert.equal(s.score.tails.length, 0);
});
test('чистота подряд звенит всё выше, после паузы — сначала', async () => {
  const { s, go } = scene();
  s.unlock();
  await go(0.1);
  const got = [],
    shot = s.engine.shot.bind(s.engine);
  s.engine.shot = (b, o) => (got.push(o.rate), shot(b, o));
  for (let i = 0; i < 4; i++) {
    s.play('sparkle');
    await go(0.5);
  }
  await go(5);
  s.play('sparkle');
  assert.ok(got[1] > got[0] && got[2] > got[1] && got[3] > got[2], got.join());
  assert.equal(got[4], got[0]);
});
test('переход камеры шелестит, но уступает звуку игры', async () => {
  const { s, ctx, go } = scene(),
    log = [];
  s.unlock();
  const play = s.play.bind(s);
  s.play = (n, o) => (log.push(n), play(n, o));
  ctx.events.emit('pose', { from: 'home', to: 'table' });
  await go(0.3);
  assert.deepEqual(log, ['whoosh']);
  await go(1);
  log.length = 0;
  ctx.events.emit('pose', { from: 'table', to: 'home' });
  s.play('whoosh');
  await go(0.3);
  assert.deepEqual(log, ['whoosh']);
});
