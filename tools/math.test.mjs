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

const CC = { mL: 1, 'cm³': 1, liter: 1000, 'dm³': 1000, 'm³': 1000000 };
const shoelace = pts => Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y; }, 0)) / 2;
const DATAR_BY_CLUE = [[/4 sisi yang sama panjang dan 4 sudut siku/, 'persegi'], [/panjang dan lebarnya berbeda/, 'persegi panjang'], [/3 sisi yang sama/, 'segitiga sama sisi'], [/4 sisi yang sama panjang, tetapi tidak/, 'belah ketupat'],
  [/hanya satu pasang/, 'trapesium'], [/sisi berdekatan yang sama panjang/, 'layang-layang'], [/lengkung/, 'lingkaran']];
// Roll a die over the net; each cell is stamped by the face that lands on it. Opposite faces add up to 7.
function rollNet(cells, a) {
  const stamp = Array(6).fill(0), todo = [[0, { bottom: 1, top: 6, north: 2, south: 5, east: 3, west: 4 }]];
  while (todo.length) {
    const [i, d] = todo.pop(); if (stamp[i]) continue; stamp[i] = d.bottom;
    const go = { '1,0': { bottom: d.east, east: d.top, top: d.west, west: d.bottom, north: d.north, south: d.south }, '-1,0': { bottom: d.west, west: d.top, top: d.east, east: d.bottom, north: d.north, south: d.south },
      '0,1': { bottom: d.south, south: d.top, top: d.north, north: d.bottom, east: d.east, west: d.west }, '0,-1': { bottom: d.north, north: d.top, top: d.south, south: d.bottom, east: d.east, west: d.west } };
    cells.forEach(([x, y], j) => { const s = go[`${x - cells[i][0]},${y - cells[i][1]}`]; if (s) todo.push([j, s]); });
  }
  assert.equal(new Set(stamp).size, 6, `not a cube net: ${JSON.stringify(cells)}`);
  return stamp.indexOf(7 - stamp[a - 1]) + 1;
}
// Shapes as corner points, so fold lines and parallel sides can be counted instead of looked up.
const H3 = Math.sqrt(3) / 2;
const SHAPES = { persegi: [[0, 0], [2, 0], [2, 2], [0, 2]], 'persegi panjang': [[0, 0], [3, 0], [3, 2], [0, 2]], 'segitiga sama sisi': [[0, 0], [1, 0], [0.5, H3]], 'segitiga sama kaki': [[0, 0], [2, 0], [1, 3]],
  'belah ketupat': [[0, 0], [2, 1], [4, 0], [2, -1]], jajargenjang: [[0, 0], [4, 0], [5, 2], [1, 2]], 'layang-layang': [[0, 0], [1, 1], [4, 0], [1, -1]] };
function folds(pts) {
  const c = [0, 1].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length), has = q => pts.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9), lines = new Set();
  const ends = [...pts, ...pts.map((p, i) => [0, 1].map(k => (p[k] + pts[(i + 1) % pts.length][k]) / 2))];
  for (const e of ends) {
    const a = Math.atan2(e[1] - c[1], e[0] - c[0]), [C, S] = [Math.cos(2 * a), Math.sin(2 * a)];
    if (pts.every(([x, y]) => has([c[0] + C * (x - c[0]) + S * (y - c[1]), c[1] + S * (x - c[0]) - C * (y - c[1])]))) lines.add(((((a * 180) / Math.PI) % 180) + 180 + 1e-6) % 180 | 0);
  }
  return lines.size;
}
function parallels(pts) {
  const v = pts.map((p, i) => [pts[(i + 1) % pts.length][0] - p[0], pts[(i + 1) % pts.length][1] - p[1]]); let n = 0;
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(v[i][0] * v[j][1] - v[i][1] * v[j][0]) < 1e-9) n++;
  return n;
}
const RANGE = [[/^Tinggi pintu/, 1.8, 3], [/telur ayam/, 0.04, 0.09], [/pensil baru/, 0.12, 0.22], [/Isi segelas/, 0.15, 0.5], [/siswa kelas 6/, 1.2, 1.7], [/sekarung beras/, 5, 50], [/sebuah bus/, 6, 15], [/ember air/, 5, 20], [/kucing/, 2, 8], [/buku tulis/, 0.002, 0.02]]; // m, kg, liter
const BASE = { m: 1, cm: 0.01, mm: 0.001, dm: 0.1, kg: 1, g: 0.001, liter: 1, mL: 0.001 };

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
  'mat-datar-1': [(p, q) => DATAR_BY_CLUE.find(([clue]) => clue.test(q.stem))[1], t => t],
  // Euler-style counts: a prism on an n-gon has n+2 faces, 3n edges, 2n corners; a pyramid n+1, 2n, n+1.
  'mat-ruang-1': [p => {
    const n = { segitiga: 3, 'segi empat': 4, 'segi lima': 5 }[p.name.replace(/^(prisma|limas) /, '')] ?? 4, k = ['sisi', 'rusuk', 'titik sudut'].indexOf(p.part);
    return (p.name.startsWith('limas') ? [n + 1, 2 * n, n + 1] : [n + 2, 3 * n, 2 * n])[k];
  }, Number],
  'mat-jaring-3': [p => rollNet(p.cells, p.a), Number],
  'mat-penggaris-1': [p => p.e - p.s, Number],
  'mat-volume-satuan-1': [p => (p.x * CC[p.from]) / CC[p.to], idNum],
  'mat-volume-cerita-2': [p => (p.l * 1000) / p.b, idNum],
  'mat-berat-cerita-2': [p => p.a * 1000 + p.b, idNum],
  'mat-kecepatan-1': [p => ({ v: p.s / p.t, s: p.v * p.t, t: p.s / p.v })[p.ask], Number],
  'mat-kecepatan-2': [p => { let m = p.start, d = 0; while (d < p.s - 1e-9) { d += p.v / 60; m++; } return m; }, clock], // sail minute by minute
  'mat-kecepatan-3': [p => { let m = p.h * 60, gap = p.s; while (gap > 1e-9) { gap -= (p.a + p.b) / 60; m++; } return m; }, clock],
  'mat-luas-1': [p => (p.kel ? p.p + p.l + p.p + p.l : p.p * p.l), idNum],
  'mat-luas-2': [p => ({ segitiga: shoelace([[0, 0], [p.a, 0], [3, p.t]]), jajargenjang: shoelace([[0, 0], [p.a, 0], [p.a + 4, p.t], [4, p.t]]), trapesium: shoelace([[0, 0], [p.a, 0], [2 + p.b, p.t], [2, p.t]]) })[p.kind], idNum],
  'mat-luas-3': [p => shoelace([[0, 0], [p.a, 0], [p.a, p.b - p.d], [p.a - p.c, p.b - p.d], [p.a - p.c, p.b], [0, p.b]]), idNum],
  'mat-volume-1': [p => p.p * p.l * p.t, idNum],
  'mat-volume-2': [p => (p.p / 10) * (p.l / 10) * (p.t / 10), idNum], // in dm, so dm³ = liter
  'mat-volume-3': [p => (p.v / ((p.p / 10) * (p.l / 10))) * 10, Number],
  'mat-sudut-1': [p => (p.g === 180 ? 'lurus' : p.g === 90 ? 'siku-siku' : p.g > 90 ? 'tumpul' : 'lancip'), t => t],
  'mat-sudut-2': [p => { const a = Math.abs(p.h * 30 - 0); return a > 180 ? 360 - a : a; }, t => idNum(t.replace('°', ''))],
  'mat-sudut-segitiga-2': [p => 180 - (p.a + p.b), t => Number(t.replace('°', ''))],
  'mat-taksir-1': [p => Math.round(p.n / p.to) * p.to, idNum],
  'mat-taksir-2': [p => Number((p.a / 10).toFixed(0)) * Number((p.b / 10).toFixed(0)) * 100, idNum],
  'mat-data-1': [p => (p.ask === 'nilai' ? Object.fromEntries(p.data)[p.day] : p.data.find(d => d[1] === Math[p.ask === 'terbanyak' ? 'max' : 'min'](...p.data.map(x => x[1])))[0]), t => (/^\d/.test(t) ? idNum(t) : t)],
  'mat-data-3': [p => Math.abs(p.total - p.shown.reduce((s, d) => s + d[1], 0) - Object.fromEntries(p.shown)[p.day2]), idNum],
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
  'mat-datar-2': t => { const m = t.match(/(simetri lipat|sisi sejajar pada) (.+) adalah (\d)\.$/); return (m[1] === 'simetri lipat' ? folds : parallels)(SHAPES[m[2]]) === Number(m[3]); },
  'mat-taksir-ukuran-1': t => { const m = t.match(/kira-kira (\d+) (\w+)\.$/), [, lo, hi] = RANGE.find(([re]) => re.test(t)), v = m[1] * BASE[m[2]]; return v >= lo && v <= hi; },
  'mat-data-2': (t, p) => {
    const d = Object.fromEntries(p.data), n = idNum(t.match(/([\d.]+) ekor/)[1]), days = Object.keys(d).filter(x => t.includes(x));
    return n === (t.startsWith('Selisih') ? Math.abs(d[days[0]] - d[days[1]]) : (days.length ? days : Object.keys(d)).reduce((s, x) => s + d[x], 0));
  },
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
    assert.doesNotMatch(q.stem + q.explanation + (q.figure ?? ''), /NaN|undefined|Infinity/, where);
    if (q.format === 'pg') {
      const [expect, read] = SINGLE[t.id], expected = p => expect(p, q);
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
      assert.equal(q.labels.length, 2, where);
      for (const s of q.statements) assert.equal(s.answer, q.labels[KATEGORI[t.id](s.text, q.params) ? 0 : 1], `${s.text} — ${where}`);
      assert.equal(new Set(q.statements.map(s => s.answer)).size, 2, where);
    }
  }
});
