// Подсказчик без браузера: следующий шаг есть всегда, и если делать только его, обед и уборка заканчиваются.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const src = fileURLToPath(new URL('../src/', import.meta.url)),
  out = await build({
    stdin: { contents: `export * from './game/lunch/guide'; export * from './game/clean/guide'; export { createLunch } from './game/rules/lunch'; export { POSES } from './core/layout';`, resolveDir: src },
    bundle: true, write: false, format: 'esm', logLevel: 'error',
  }),
  G = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

test('обед по подсказке: каждый совет выполним, без кражи и взрывов; мало еды — сказано прямо', () => {
  let heated = 0,
    hungry = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const l = G.createLunch(seed, []);
    l.open();
    let at = 'kitchen',
      n = 0;
    while (!l.state.over) {
      assert.ok(n++ < 60, `зерно ${seed}: не кончается`);
      const s = l.state;
      if (s.asking) {
        const c = s.asking.choices.filter(x => !x.off);
        l.do({ a: 'choose', id: c[n % c.length].id });
        continue;
      }
      const t = G.lunchTip(l, at),
        trail = G.lunchTrail(l, t);
      assert.equal(trail.steps.filter(x => x.state === 'now').length, 1);
      assert.ok(t.title && t.btn);
      if (t.go !== at) {
        at = t.go;
        assert.equal(G.lunchTip(l, at).go, at, `зерно ${seed}: совет не гоняет по кругу`);
        continue;
      }
      const a = t.step === 'take' ? { a: 'take', uid: t.uid } : t.step === 'heat' ? { a: 'heat', uid: t.uid, min: 3 } : { a: 'eat' };
      const c = l.can(a);
      assert.ok(c.ok, `зерно ${seed}: ${t.step} — ${c.why}`);
      assert.ok(!c.seen, 'чужое не советуем');
      if (t.step === 'eat') {
        assert.ok(s.things.some(q => q.at === 'tray'), `зерно ${seed}: к столу с пустым подносом`);
        if (l.dish().food < 40) hungry++, assert.ok(t.note || s.time >= 50 || s.things.filter(q => q.at === 'tray').length > 3, `зерно ${seed}: мало еды, а игра молчит`);
      }
      const beats = l.do(a);
      if (t.step === 'heat') {
        heated++;
        assert.ok(!beats.some(b => b.k === 'micro' && b.boom), `зерно ${seed}: совет взорвал микроволновку`);
      }
    }
  }
  console.log(`  согрето в ${heated} из 400, голодных ${hungry}`);
  assert.ok(heated > 60, 'шаг «согреть» встречается');
});
test('уборка: одно место и одно дело за раз, любое место можно выбрать', () => {
  for (const p of G.PLACES) assert.ok(p.id in G.POSES, p.id);
  const job = (k, place, ref) => ({ k, place, ref }),
    jobs = [job('stain', 'table', 1), job('trash', 'table', 2), job('chore', 'sink', null), job('wash', 'sink', 3), job('dish', 'floor', 4)];
  assert.deepEqual([G.plan(jobs, 'kitchen').place, G.plan(jobs, 'kitchen').job], ['table', null]);
  assert.equal(G.plan(jobs, 'table').job.k, 'trash');
  assert.equal(G.plan(jobs, 'sink').place, 'sink', 'свой выбор места уважаем');
  assert.equal(G.plan(jobs, 'sink').job.k, 'chore', 'сначала прочистить, потом мыть');
  assert.deepEqual([G.plan(jobs, 'office').place, G.plan(jobs, 'office').job], ['table', null], 'в чистом месте зовём дальше');
  assert.equal(G.plan([], 'table').place, null);
  assert.equal(G.plan([job('trash', 'table', 1), job('trash', 'table', 2)], 'table', 2).job.ref, 2, 'рука не скачет между делами');
});
