// Re-checks every math template from the TEXT the child sees, with an independent brute-force calculation.
// Run: node --test tools/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, generate } from '../docs/js/math.js';

const seeded = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const near = (a, b) => Math.abs(a - b) < 1e-9;
const fracOf = t => { let m = t.match(/^(\d+) (\d+)\/(\d+)$/); if (m) return +m[1] + m[2] / m[3]; m = t.match(/^(\d+)\/(\d+)$/); if (m) return m[1] / m[2]; return idNum(t); };
const idNum = t => Number(t.replace(/\./g, '').replace(',', '.'));
const pct = t => Number(t.replace('%', '').replace(',', '.'));
const clock = t => { const [h, m] = t.split('.').map(Number); return h * 60 + m; };
const bruteLcm = (a, b) => { for (let m = 1; ; m++) if (m % a === 0 && m % b === 0) return m; };
const bruteGcd = (a, b) => { for (let g = Math.min(a, b); ; g--) if (a % g === 0 && b % g === 0) return g; };
const ladder = { mm: 0, cm: 1, dm: 2, m: 3, dam: 4, hm: 5, km: 6, mg: 0, cg: 1, dg: 2, g: 3, dag: 4, hg: 5, kg: 6 };
const TIME = { jam: ['menit', 60], menit: ['detik', 60], minggu: ['hari', 7], tahun: ['bulan', 12], hari: ['jam', 24], abad: ['tahun', 100] };
const sideVal = t => (t.endsWith('%') ? pct(t) / 100 : fracOf(t));

// Single-answer templates: [expected value from params, how to read an option's text].
const SINGLE = {
  'mat-senilai-1': [p => p.a / p.b, fracOf],
  'mat-banding-1': [p => Math.max(...p.fs.map(([n, d]) => n / d)), fracOf],
  'mat-urut-2': [p => ['A', 'B', 'C'].map((x, i) => [x, p.fs[i][0] / p.fs[i][1]]).sort((a, b) => a[1] - b[1]).map(x => x[0]).join(', '), t => t],
  'mat-persen-1': [p => (p.n / p.d) * 100, pct],
  'mat-desimal-1': [p => p.n / p.d, idNum],
  'mat-cacah-1': [p => ({ kali: p.a * p.b, bagi: p.a / p.b, campur: p.a + p.b - p.c })[p.op], idNum],
  'mat-cacah-2': [p => p.a * p.h - p.s, idNum],
  'mat-pecahan-tambah-1': [p => (p.minus ? p.a / p.b - p.c / p.d : p.a / p.b + p.c / p.d), fracOf],
  'mat-pecahan-cerita-2': [p => p.a / p.b - p.c / p.d, fracOf],
  'mat-pecahan-kali-1': [p => (p.n * p.a) / p.b, fracOf],
  'mat-pecahan-bagi-2': [p => p.a / p.b / p.n, fracOf],
  'mat-kpk-1': [p => bruteLcm(p.a, p.b), Number],
  'mat-kpk-cerita-2': [p => bruteLcm(p.a, p.b), Number],
  'mat-fpb-1': [p => bruteGcd(p.a, p.b), Number],
  'mat-fpb-cerita-2': [p => bruteGcd(p.a, p.b), Number],
  'mat-panjang-1': [p => p.x * 10 ** (ladder[p.from] - ladder[p.to]), idNum],
  'mat-berat-1': [p => p.x * 10 ** (ladder[p.from] - ladder[p.to]), idNum],
  'mat-waktu-2': [p => p.h0 * 60 + p.m0 + p.h * 60 + p.m, clock],
};
// Several-answer templates: which options are right, judged from their text.
const MULTI = {
  'mat-senilai-2': p => t => near(fracOf(t), p.a / p.b),
  'mat-faktor-1': p => t => p.n % Number(t) === 0,
};
// Benar/Salah templates: is the statement text true?
const KATEGORI = {
  'mat-senilai-3': t => { const [l, r] = t.split(' = '); return near(fracOf(l), fracOf(r)); },
  'mat-bentuk-2': t => { const [l, r] = t.split(' = '); return near(fracOf(l), sideVal(r)); },
  'mat-satuan-2': t => { const m = t.match(/^(\d+) (\w+) = ([\d.,]+) (\w+)$/); const [unit, f] = TIME[m[2]]; return unit === m[4] && near(Number(m[1]) * f, idNum(m[3])); },
};

test('every template has an independent check', () => {
  for (const t of TEMPLATES) assert.ok(SINGLE[t.id] || MULTI[t.id] || KATEGORI[t.id], `no check for ${t.id}`);
  assert.ok(TEMPLATES.length >= 20, `only ${TEMPLATES.length} templates`);
});

test('300 fresh questions per template: well-formed and the key is the only right answer', () => {
  const rng = seeded(42);
  for (const t of TEMPLATES) for (let i = 0; i < 300; i++) {
    const q = generate(t.id, rng), where = `${t.id} #${i}: ${q.stem}`;
    assert.ok(q.stem && q.explanation, where);
    assert.doesNotMatch(q.explanation, /\b(Pilihan|Kalimat|Opsi|Jawaban) [A-E]\b/, where);
    assert.doesNotMatch(q.stem + q.explanation, /NaN|undefined|Infinity/, where);
    if (q.format === 'pg') {
      const [expected, read] = SINGLE[t.id];
      assert.equal(q.options.length, 4, where);
      assert.equal(new Set(q.options.map(o => o.text)).size, 4, `duplicate option text — ${where}`);
      const right = q.options.filter(o => (typeof expected(q.params) === 'string' ? read(o.text) === expected(q.params) : near(read(o.text), expected(q.params))));
      assert.deepEqual(right.map(o => o.id), q.answer, `key ${q.answer} but right: ${right.map(o => o.text)} — ${where}`);
    } else if (q.format === 'pgk_mcma') {
      const ok = MULTI[t.id](q.params);
      assert.ok(q.options.length >= 4 && q.options.length <= 5, where);
      assert.equal(new Set(q.options.map(o => o.text)).size, q.options.length, where);
      assert.deepEqual(q.options.filter(o => ok(o.text)).map(o => o.id), q.answer, where);
      assert.ok(q.answer.length >= 2 && q.answer.length <= 3, where);
    } else {
      assert.equal(q.format, 'pgk_kategori', where);
      assert.ok(q.statements.length >= 3 && q.statements.length <= 5, where);
      for (const s of q.statements) assert.equal(s.answer, KATEGORI[t.id](s.text) ? 'Benar' : 'Salah', `${s.text} — ${where}`);
      assert.equal(new Set(q.statements.map(s => s.answer)).size, 2, where);
    }
  }
});
