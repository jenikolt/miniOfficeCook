// Прослушка без ушей: рендер всех звуков через OfflineAudioContext в Chrome, полный тракт игры.
// node qa/audio-render.mjs [--only=boom,voice] → qa/tmp/sound/*.wav, table.json, sheet-*.png (спектрограммы: 0..16 кГц, 90 дБ)
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../tools/bundle.mjs';
import { slot } from '../tools/page.mjs';
const OUT = path.join(ROOT, 'qa/tmp/sound'),
  only = process.argv
    .find(a => a.startsWith('--only='))
    ?.slice(7)
    .split(',');
mkdirSync(OUT, { recursive: true });
const types = readFileSync(path.join(ROOT, 'src/core/types.ts'), 'utf8'),
  names = m => [...m[1].matchAll(/'(\w+)'/g)].map(m => m[1]),
  SOUNDS = names(types.match(/SOUNDS = \[([\s\S]*?)\]/)),
  LOOPS = names(types.match(/type LoopName =([\s\S]*?);/));
const js = (
  await build({
    stdin: {
      contents: `import { PerspectiveCamera, Vector3 } from 'three';
import { Sound } from './audio/sound';
import { BOOK } from './audio/bank';
import { Emitter } from './core/events';
import { POSES } from './core/layout';
import { rng } from './core/anim';
Object.assign(window, { PerspectiveCamera, Vector3, Sound, BOOK, Emitter, POSES, rng });`,
      resolveDir: path.join(ROOT, 'src'),
    },
    bundle: true,
    write: false,
    format: 'iife',
    logLevel: 'error',
  })
).outputFiles[0].text;
// ——— сцены: что звучит. s — звук, t — время, i — номер кадра, env — окружение
const SAY = {
    boss: 'Коллеги, минуточку внимания. Кто съел мой сырок?',
    buh: 'Стаканчики по смете закончились ещё в ноябре.',
    admin: 'А вы пробовали выключить и включить…',
    hr: 'Ребята, давайте скинемся на подарок!',
    sales: 'Слушай, есть отличное предложение, только сегодня!',
    design: 'Мне кажется, тут мало воздуха…',
    law: 'Прошу зафиксировать, что контейнер был подписан.',
    intern: 'Ой, а это разве не общее печенье?',
    you: 'Я просто за кофе зашёл. Честно.',
    zina: 'Ох, голубчики, что же вы тут творили…',
    serega: 'Там плов, свежий, угощайтесь!',
  },
  MOODS = ['ok', 'happy', 'angry', 'sick', 'shock', 'sad', 'love'],
  jobs = [
    ...SOUNDS.map(n => ({ n, sec: 0, code: `if(i==10)s.play('${n}')` })),
    ...LOOPS.map(n => ({ n: 'loop-' + n, sec: 4, code: `s.loop('${n}',t<3?1:0)` })),
    ...Object.entries(SAY).map(([w, x]) => ({ n: 'voice-' + w, sec: 4.5, code: `if(i==5)s.voice('${w}','${x}')` })),
    ...MOODS.map(m => ({ n: 'mood-' + m, sec: 4.5, code: `if(i==5)s.voice('you','Кто съел мой сырок? Он был подписан.','${m}')` })),
    { n: 'music-lunch', sec: 42, code: `if(!i)s.music('lunch')` },
    ...[0, 0.3, 0.6, 1].map(d => ({ n: 'music-clean-' + d * 100, sec: 22, dawn: d, code: `if(!i)s.music('clean')` })),
    { n: 'music-party', sec: 14, code: `if(!i)s.music('party');s.loop('party',1)` },
    { n: 'mix-lunch', sec: 12, code: `if(!i)s.music('lunch');s.loop('office',1);s.loop('fridge',1);if(i==200)s.voice('buh','${SAY.buh}')` },
    {
      n: 'mix-coffee',
      sec: 9,
      code: `if(!i)s.music('lunch');s.loop('office',1);s.loop('fridge',1);s.loop('coffee',t>3?1:0);if(i==130)s.play('fridgeOpen',{pos:{x:-2.9,y:1.2,z:-1.7}});if(i==170)s.play('peel');if(i==210)s.voice('boss','${SAY.boss}')`,
    },
    {
      n: 'mix-clean',
      sec: 14,
      dawn: 0.6,
      code: `if(!i)s.music('clean');s.loop('silence',1);s.loop('scrub',t%4>1&&t%4<2.6?0.8:0);if(i%120==80)s.play('squeak');if(i%120==88)s.play('sparkle')`,
    },
    {
      n: 'mix-storm',
      sec: 4,
      code: `for(const l of ${JSON.stringify(LOOPS)})s.loop(l,1);const L=${JSON.stringify(SOUNDS)};s.play(L[(i*7)%L.length],{pos:{x:0,y:1,z:-2}});if(i==20)s.voice('boss','НЕМЕДЛЕННО ПРЕКРАТИТЬ!','angry')`,
    },
  ].filter(j => !only || only.some(o => j.n.includes(o)));
const free = await slot(),
  table = [];
let b;
try {
  b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('ОШИБКА', e.stack?.slice(0, 600)));
  await p.setContent('<!doctype html>');
  await p.addScriptTag({ content: js });
  for (const j of jobs) {
    const r = await p.evaluate(async j => {
      Math.random = rng(5);
      const cam = new PerspectiveCamera(26, 16 / 9, 0.5, 200),
        P = POSES[j.pose ?? 'kitchen'],
        t2 = 2 * Math.tan((26 * Math.PI) / 360),
        d = Math.max(P.h / t2, P.w / t2 / (16 / 9)),
        tgt = new Vector3(...P.t);
      cam.position
        .set(Math.sin(P.az) * Math.cos(P.el), Math.sin(P.el), Math.cos(P.az) * Math.cos(P.el))
        .multiplyScalar(d)
        .add(tgt);
      cam.lookAt(tgt);
      cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      const env = { mood: 0, moodTo: 0, dawn: j.dawn ?? 0, dawnTo: 0 },
        ctx = { camera: cam, env, events: new Emitter(), quality: { mobile: false }, qa: true },
        s = new Sound(ctx),
        def = BOOK[j.n],
        sec = j.sec || def.sec + 1.1,
        ac = new OfflineAudioContext(2, Math.round(sec * 48000), 48000),
        step = new Function('s', 't', 'i', 'env', j.code);
      while (s.bank.left && /^(loop|mix|music)/.test(j.n)) s.bank.work(50);
      s.attach(ac);
      let i = 0,
        most = 0,
        notes = 0,
        err = '';
      const tick = () => {
        try {
          step(s, i / 30, i, env);
          s.update(1 / 30);
        } catch (e) {
          err ||= e.stack;
        }
        most = Math.max(most, s.engine.count + s.engine.held);
        notes = Math.max(notes, s.score.playing);
        i++;
      };
      tick();
      for (let k = 1; k < sec * 30 - 1; k++)
        ac.suspend(k / 30).then(() => {
          tick();
          ac.resume();
        });
      const buf = await ac.startRendering(),
        pack = c => {
          const u = new Uint8Array(buf.getChannelData(c).buffer);
          let o = '';
          for (let q = 0; q < u.length; q += 32768) o += String.fromCharCode(...u.subarray(q, q + 32768));
          return btoa(o);
        };
      return { l: pack(0), r: pack(1), most, notes, err };
    }, j);
    if (r.err) console.log('СБОЙ', j.n, r.err.slice(0, 400));
    const ch = [r.l, r.r].map(x => {
      const u = Buffer.from(x, 'base64');
      return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length));
    });
    writeFileSync(path.join(OUT, j.n + '.wav'), wav(ch, 48000));
    table.push({ ...measure(j.n, ch, 48000), voices: r.most, notes: r.notes, ch });
  }
} finally {
  await b?.close();
  free();
}
for (const { ch, ...q } of table)
  console.log(
    `${q.n.padEnd(16)} пик ${q.peak.toFixed(1).padStart(6)}  RMS ${q.rms.toFixed(1).padStart(6)}  громк. ${q.loud.toFixed(1).padStart(6)}  ${q.sec.toFixed(2)} с  центр ${String(Math.round(q.hz)).padStart(5)} Гц  ровн. ${q.flat.toFixed(2)}  края ${q.edge.toFixed(4)}  скачок ${q.jump.toFixed(2)}  L/R ${q.lr.toFixed(1)}  голосов ${q.voices}+${q.notes}${q.nan ? '  NaN!' : ''}`,
  );
writeFileSync(
  path.join(OUT, 'table.json'),
  JSON.stringify(
    table.map(({ ch, ...q }) => q),
    null,
    1,
  ),
);
for (let i = 0; i < table.length; i += 15) {
  const f = path.join(OUT, `sheet-${i / 15 + 1}.png`);
  await sheet(table.slice(i, i + 15), f);
  console.log(f);
}
function wav(ch, sr) {
  const n = ch[0].length,
    b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++)
    for (const c of [0, 1]) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(ch[c][i] * 32767))), 44 + i * 4 + c * 2);
  return b;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) (([re[i], re[j]] = [re[j], re[i]]), ([im[i], im[j]] = [im[j], im[i]]));
  }
  for (let l = 2; l <= n; l <<= 1) {
    const a = (-2 * Math.PI) / l;
    for (let k = 0; k < l / 2; k++) {
      const c = Math.cos(a * k),
        s = Math.sin(a * k);
      for (let i = k; i < n; i += l) {
        const j = i + l / 2,
          x = re[j] * c - im[j] * s,
          y = re[j] * s + im[j] * c;
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
}
function spectrum(m, at, N) {
  const re = new Float64Array(N),
    im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = (m[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  fft(re, im);
  return Float64Array.from({ length: N / 2 }, (_, i) => (re[i] ** 2 + im[i] ** 2) / (N * N * 0.0625 * 2));
}
/** Громкость — самое громкое окно 0,4 с после частотной поправки (упрощённая K-кривая). */
function measure(n, ch, sr) {
  const len = ch[0].length,
    m = new Float32Array(len);
  let peak = 0,
    e = 0,
    nan = 0,
    jump = 0,
    el = 1e-12,
    er = 1e-12,
    end = 0;
  for (let i = 0; i < len; i++) {
    m[i] = (ch[0][i] + ch[1][i]) / 2;
    if (!Number.isFinite(m[i])) nan++;
    const a = Math.max(Math.abs(ch[0][i]), Math.abs(ch[1][i]));
    if (a > peak) peak = a;
    e += (ch[0][i] ** 2 + ch[1][i] ** 2) / 2;
    el += ch[0][i] ** 2;
    er += ch[1][i] ** 2;
  }
  for (let i = 0; i < len; i++) if (Math.abs(m[i]) > peak * 0.004) end = i;
  // скачок на краю: первый отсчёт и последний живой
  const edge = Math.max(Math.abs(m[0]), Math.abs(m[len - 1])) / (peak || 1);
  for (let i = 1; i < 40; i++) jump = Math.max(jump, Math.abs(m[i] - m[i - 1]) / (peak || 1));
  const N = 4096,
    w = Math.round(sr * 0.4);
  let loud = 0;
  const avg = new Float64Array(N / 2);
  const k = Float64Array.from({ length: N / 2 }, (_, i) => {
    const f = (i * sr) / N;
    return (f ** 4 / (f * f + 60 * 60) ** 2) * (f > 1500 ? 2.5 : 1 + (1.5 * f) / 1500);
  });
  const pow = [];
  for (let at = 0; at + N <= len || at === 0; at += N / 2) {
    const s = spectrum(m, at, N);
    let q = 0;
    for (let i = 1; i < N / 2; i++) {
      q += s[i] * k[i];
      avg[i] += s[i];
    }
    pow.push(q);
  }
  const win = Math.max(1, Math.round(w / (N / 2)));
  for (let i = 0; i < pow.length; i++) {
    let q = 0;
    for (let j = i; j < Math.min(pow.length, i + win); j++) q += pow[j];
    loud = Math.max(loud, q / win);
  }
  let sum = 0,
    hz = 0,
    lg = 0,
    ar = 0,
    c = 0;
  for (let i = 9; i < N / 2; i++) {
    const f = (i * sr) / N;
    sum += avg[i];
    hz += avg[i] * f;
    if (f > 500 && f < 12000) {
      lg += Math.log(avg[i] + 1e-20);
      ar += avg[i];
      c++;
    }
  }
  let start = 0;
  while (start < end && Math.abs(m[start]) < peak * 0.004) start++;
  const D = x => 10 * Math.log10(x + 1e-12);
  return {
    n,
    peak: D(peak ** 2),
    rms: D(e / len),
    loud: D(loud),
    sec: (end - start) / sr,
    hz: hz / sum,
    flat: Math.exp(lg / c) / (ar / c),
    edge,
    jump,
    lr: D(el) - D(er),
    nan,
  };
}
async function sheet(list, file) {
  const W = 380,
    H = 210,
    cols = 5,
    rows = Math.ceil(list.length / cols),
    px = Buffer.alloc(cols * W * rows * (H + 24) * 3, 18),
    N = 2048;
  list.forEach((q, i) => {
    const x0 = (i % cols) * W,
      y0 = ((i / cols) | 0) * (H + 24) + 22,
      m = q.ch[0].map((v, k) => (v + q.ch[1][k]) / 2),
      hop = m.length / (W - 6),
      ref = 0;
    for (let x = 0; x < W - 6; x++) {
      const s = spectrum(m, Math.max(0, Math.round(x * hop - N / 4)), N);
      for (let y = 0; y < H; y++) {
        // шкала частот логарифмическая: 50 Гц … 16 кГц
        const f = 50 * 320 ** (1 - y / H),
          f2 = 50 * 320 ** (1 - (y - 1) / H),
          a = Math.max(1, Math.floor((f * N) / 48000)),
          b = Math.max(a + 1, Math.floor((f2 * N) / 48000));
        let v = 0;
        for (let k = a; k < b; k++) v = Math.max(v, s[k]);
        const k = Math.max(0, Math.min(1, (10 * Math.log10(v + 1e-14) - ref + 110) / 75)),
          o = ((y0 + y) * cols * W + x0 + x) * 3;
        px[o] = 255 * Math.min(1, k * 1.6);
        px[o + 1] = 255 * Math.max(0, k * 1.7 - 0.6);
        px[o + 2] = 255 * (k < 0.5 ? k * 1.1 : Math.min(1, Math.max(0.1, k * 2 - 1)));
      }
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * W}" height="${rows * (H + 24)}">${list
    .map((q, i) => {
      const x = (i % cols) * W,
        y = ((i / cols) | 0) * (H + 24);
      return (
        `<text x="${x + 6}" y="${y + 16}" fill="#fff" font-family="Arial" font-size="14">${q.n} · ${(q.ch[0].length / 48000).toFixed(1)} с · ${q.loud.toFixed(0)} дБ</text>` +
        [100, 1000, 10000]
          .map(f => {
            const yy = y + 22 + H * (1 - Math.log(f / 50) / Math.log(320));
            return `<path d="M${x} ${yy}h8" stroke="#fff"/><text x="${x + 10}" y="${yy + 4}" fill="#9cf" font-family="Arial" font-size="10">${f}</text>`;
          })
          .join('')
      );
    })
    .join('')}</svg>`;
  await sharp(px, { raw: { width: cols * W, height: rows * (H + 24), channels: 3 } })
    .composite([{ input: Buffer.from(svg) }])
    .png()
    .toFile(file);
}
