// Math question templates (PLAN.md §3). The code computes every answer key, so keys are correct by
// construction; tools/math.test.mjs re-checks each template with an independent calculation.
// Scope: every topic of the TKA book's Matematika list: Bilangan, Objek Geometri, Pengukuran, Data.
// A template may add `figure`: an SVG drawing made here, shown under the question.

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a / gcd(a, b)) * b;
export const num = x => x.toLocaleString('id-ID', { maximumFractionDigits: 3 }); // 2500 → "2.500", 0.75 → "0,75"
// Reduced fraction text; improper fractions become mixed numbers ("3/2" → "1 1/2"). The UI stacks them.
export function frac(n, d) {
  const g = gcd(n, d); n /= g; d /= g;
  if (d === 1) return String(n);
  const w = Math.floor(n / d);
  return w ? `${w} ${n % d}/${d}` : `${n}/${d}`;
}
const key = v => (typeof v === 'number' ? v.toFixed(6) : v);

function rand(rng) {
  const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = a => a[Math.floor(rng() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { int, pick, shuffle };
}
const coprimeFrac = (R, maxD = 9) => { for (;;) { const d = R.int(3, maxD), n = R.int(1, d - 1); if (gcd(n, d) === 1) return [n, d]; } };

// Single answer: the first 3 distractors whose value differs from the key and from each other.
// Fewer than 3 → throw, and generate() retries with new numbers.
function pg(correct, distractors) {
  const seen = new Set([key(correct.v)]), out = [];
  for (const d of distractors) {
    if (out.length === 3) break;
    if (d.v === undefined || Number.isNaN(d.v) || (typeof d.v === 'number' && d.v < 0) || seen.has(key(d.v))) continue;
    seen.add(key(d.v)); out.push(d);
  }
  if (out.length < 3) throw new Error('not enough distractors');
  return { format: 'pg', options: [correct, ...out].map((o, i) => ({ id: 'abcd'[i], text: o.text, v: o.v })), answer: ['a'] };
}
// Several answers: options with distinct values; the key is every option whose `ok` is true.
function mcma(opts) {
  const seen = new Set(), out = [];
  for (const o of opts) if (!seen.has(key(o.v))) { seen.add(key(o.v)); out.push(o); }
  const k = out.filter(o => o.ok).length;
  if (out.length < 4 || out.length > 5 || k < 2 || k > 3) throw new Error('bad mcma');
  const options = out.map((o, i) => ({ id: 'abcde'[i], text: o.text, v: o.v }));
  return { format: 'pgk_mcma', options, answer: options.filter((_, i) => out[i].ok).map(o => o.id) };
}
function kategori(labels, statements) {
  if (new Set(statements.map(s => s.answer)).size < 2) throw new Error('all statements same');
  return { format: 'pgk_kategori', labels, statements };
}
const BS = ['Benar', 'Salah'];

const T = []; // template registry
const BILANGAN = ['pecahan_senilai', 'banding_pecahan', 'bentuk_pecahan', 'operasi_cacah', 'operasi_pecahan', 'kpk_fpb'];
const add = (id, topic, level, gen) => T.push({ id, subject: 'matematika', element: BILANGAN.includes(topic) ? 'bilangan' : topic === 'data' ? 'data' : 'geometri_pengukuran', topic, level, gen });

// ── Pecahan senilai ──────────────────────────────────────────────
add('mat-senilai-1', 'pecahan_senilai', 1, R => {
  const [a, b] = coprimeFrac(R), k = R.int(2, 5);
  return {
    params: { a, b, k },
    stem: `Pecahan yang senilai dengan ${a}/${b} adalah ....`,
    ...pg({ text: `${k * a}/${k * b}`, v: a / b }, [
      { text: `${a + k}/${b + k}`, v: (a + k) / (b + k) }, { text: `${k * a}/${b}`, v: (k * a) / b },
      { text: `${a}/${k * b}`, v: a / (k * b) }, { text: `${k * a + 1}/${k * b}`, v: (k * a + 1) / (k * b) }, { text: `${b}/${a}`, v: b / a }]),
    explanation: `Kalikan pembilang dan penyebut dengan bilangan yang sama: ${a}×${k} = ${k * a} dan ${b}×${k} = ${k * b}. Jadi ${a}/${b} = ${k * a}/${k * b}.`,
  };
});
add('mat-senilai-2', 'pecahan_senilai', 1, R => {
  const [a, b] = coprimeFrac(R, 6), ks = R.shuffle([2, 3, 4, 5]).slice(0, R.int(2, 3));
  const right = ks.map(k => ({ text: `${k * a}/${k * b}`, v: a / b, ok: true }));
  // Senilai values are all equal, so give each a distinct key by text; wrong ones must differ in value.
  const wrong = R.shuffle([[a + 1, b + 1], [a * 2, b * 2 + 1], [a + 2, b * 2], [a * 3, b * 3 - 1], [a, b + 2]])
    .filter(([n, d]) => n * b !== d * a && n < d).slice(0, 5 - right.length).map(([n, d]) => ({ text: `${n}/${d}`, v: n / d, ok: false }));
  const opts = R.shuffle([...right, ...wrong]).map(o => ({ ...o, v: o.ok ? o.text : o.v }));
  return {
    params: { a, b },
    stem: `Pilihlah semua pecahan yang senilai dengan ${a}/${b}!`,
    ...mcma(opts),
    explanation: `Pecahan senilai didapat dengan mengalikan pembilang dan penyebut ${a}/${b} dengan bilangan yang sama: ${right.map(o => o.text).join(', ')}.`,
  };
});
add('mat-senilai-3', 'pecahan_senilai', 2, R => {
  const statements = [];
  for (let i = 0; i < 4; i++) {
    const [a, b] = coprimeFrac(R, 8), k = R.int(2, 4), ok = R.int(0, 1) === 1;
    const [n, d] = ok ? [a * k, b * k] : R.pick([[a * k, b * k + k], [a + k, b + k], [a * k, b + k]]);
    statements.push({ text: `${a}/${b} = ${n}/${d}`, answer: n * b === d * a ? 'Benar' : 'Salah', p: { a, b, n, d } });
  }
  return {
    params: {},
    stem: 'Tentukan benar atau salah setiap pernyataan berikut!',
    ...kategori(BS, statements),
    explanation: 'Dua pecahan senilai jika pembilang dan penyebut yang satu adalah hasil kali pembilang dan penyebut yang lain dengan bilangan yang sama. ' +
      statements.map(s => `${s.text}: ${s.answer.toLowerCase()}.`).join(' '),
  };
});

// ── Membandingkan dan mengurutkan pecahan ───────────────────────
const pickFracs = (R, k) => {
  // Denominators are divisors of one friendly number, so the common denominator stays SD-sized (≤ 36).
  const L = R.pick([12, 18, 20, 24, 30, 36]), ds = [...Array(11).keys()].map(i => i + 2).filter(d => L % d === 0);
  const out = [];
  for (let tries = 0; out.length < k && tries < 200; tries++) {
    const d = R.pick(ds), n = R.int(1, d - 1);
    if (gcd(n, d) === 1 && !out.some(f => f[0] * d === f[1] * n)) out.push([n, d]);
  }
  if (out.length < k) throw new Error('not enough fractions');
  return out;
};
const asLcm = fs => { const L = fs.reduce((m, [, d]) => lcm(m, d), 1); return fs.map(([n, d]) => `${n}/${d} = ${(n * L) / d}/${L}`).join(', '); };
add('mat-banding-1', 'banding_pecahan', 1, R => {
  const fs = pickFracs(R, 4), best = fs.reduce((m, f) => (f[0] / f[1] > m[0] / m[1] ? f : m));
  return {
    params: { fs },
    stem: 'Pecahan yang paling besar adalah ....',
    ...pg({ text: `${best[0]}/${best[1]}`, v: best[0] / best[1] }, fs.filter(f => f !== best).map(([n, d]) => ({ text: `${n}/${d}`, v: n / d }))),
    explanation: `Samakan penyebutnya: ${asLcm(fs)}. Pembilang terbesar menunjukkan pecahan terbesar, yaitu ${best[0]}/${best[1]}.`,
  };
});
add('mat-urut-2', 'banding_pecahan', 2, R => {
  const fs = pickFracs(R, 3), names = ['A', 'B', 'C'];
  const order = [0, 1, 2].sort((i, j) => fs[i][0] / fs[i][1] - fs[j][0] / fs[j][1]).map(i => names[i]).join(', ');
  const perms = ['A, B, C', 'A, C, B', 'B, A, C', 'B, C, A', 'C, A, B', 'C, B, A'];
  return {
    params: { fs },
    stem: `Ada tiga ember berisi air. Ember A berisi ${fs[0][0]}/${fs[0][1]} liter, ember B ${fs[1][0]}/${fs[1][1]} liter, dan ember C ${fs[2][0]}/${fs[2][1]} liter. Urutan ember dari yang airnya paling sedikit adalah ....`,
    ...pg({ text: order, v: order }, R.shuffle(perms).map(p => ({ text: p, v: p }))),
    explanation: `Samakan penyebutnya: ${asLcm(fs)}. Urutkan dari pembilang terkecil: ${order}.`,
  };
});

// ── Pecahan, desimal, persen ────────────────────────────────────
add('mat-persen-1', 'bentuk_pecahan', 1, R => {
  const d = R.pick([2, 4, 5, 10, 20, 25]), n = R.int(1, d - 1), p = (n * 100) / d;
  return {
    params: { n, d },
    stem: `Bentuk persen dari ${n}/${d} adalah ....`,
    ...pg({ text: `${p}%`, v: p }, [{ text: `${n}%`, v: n }, { text: `${d}%`, v: d }, { text: `${n * 10}%`, v: n * 10 }, { text: `${p / 10}%`, v: p / 10 }, { text: `${p + 10}%`, v: p + 10 }]),
    explanation: `Ubah penyebutnya menjadi 100: ${n}/${d} = ${n * (100 / d)}/100 = ${p}%.`,
  };
});
add('mat-desimal-1', 'bentuk_pecahan', 1, R => {
  const d = R.pick([2, 4, 5, 10, 20, 25]), n = R.int(1, d - 1), x = n / d;
  return {
    params: { n, d },
    stem: `Bentuk desimal dari ${n}/${d} adalah ....`,
    ...pg({ text: num(x), v: x }, [{ text: `${n},${d}`, v: Number(`${n}.${d}`) }, { text: num(x * 10), v: x * 10 }, { text: num(x / 10), v: x / 10 }, { text: `0,${n}`, v: Number(`0.${n}`) }, { text: num(1 - x), v: 1 - x }]),
    explanation: `${n}/${d} = ${n * (100 / d)}/100 = ${num(x)}.`,
  };
});
add('mat-bentuk-2', 'bentuk_pecahan', 2, R => {
  const statements = [];
  for (let i = 0; i < 4; i++) {
    const d = R.pick([2, 4, 5, 10, 20, 25]), n = R.int(1, d - 1), x = n / d, ok = R.int(0, 1) === 1;
    const asPersen = R.int(0, 1) === 1;
    const shown = ok ? x : R.pick([x * 10, x / 10, (n + 1) / d]);
    const right = asPersen ? `${num(shown * 100)}%` : num(shown);
    statements.push({ text: `${n}/${d} = ${right}`, answer: Math.abs(shown - x) < 1e-9 ? 'Benar' : 'Salah', p: { n, d, shown } });
  }
  return {
    params: {},
    stem: 'Tentukan benar atau salah setiap pernyataan berikut!',
    ...kategori(BS, statements),
    explanation: 'Ubah pecahan menjadi per seratus untuk mendapat desimal atau persen. ' + statements.map(s => `${s.text}: ${s.answer.toLowerCase()}.`).join(' '),
  };
});

// ── Operasi bilangan cacah ──────────────────────────────────────
add('mat-cacah-1', 'operasi_cacah', 1, R => {
  const op = R.pick(['kali', 'bagi', 'campur']);
  if (op === 'kali') {
    const a = R.int(23, 189), b = R.int(12, 48), r = a * b;
    return { params: { op, a, b }, stem: `${num(a)} × ${b} = ....`,
      ...pg({ text: num(r), v: r }, [a * (b - 1), a * (b + 1), r + 10, r - 10, r + 100].map(v => ({ text: num(v), v }))),
      explanation: `${num(a)} × ${b} = ${num(a)} × ${Math.floor(b / 10) * 10} + ${num(a)} × ${b % 10} = ${num(a * Math.floor(b / 10) * 10)} + ${num(a * (b % 10))} = ${num(r)}.` };
  }
  if (op === 'bagi') {
    const b = R.int(4, 25), q = R.int(15, 120), a = b * q;
    return { params: { op, a, b }, stem: `${num(a)} : ${b} = ....`,
      ...pg({ text: num(q), v: q }, [q + 1, q - 1, q + 10, q * 10, q - 10].map(v => ({ text: num(v), v }))),
      explanation: `Cek dengan perkalian: ${q} × ${b} = ${num(a)}. Jadi ${num(a)} : ${b} = ${q}.` };
  }
  const a = R.int(1200, 4800), b = R.int(300, 2500), c = R.int(200, a + b - 100), r = a + b - c;
  return { params: { op, a, b, c }, stem: `${num(a)} + ${num(b)} − ${num(c)} = ....`,
    ...pg({ text: num(r), v: r }, [a + b + c, a - b + c, r + 100, r - 100, r + 10].map(v => ({ text: num(v), v }))),
    explanation: `Kerjakan dari kiri: ${num(a)} + ${num(b)} = ${num(a + b)}, lalu ${num(a + b)} − ${num(c)} = ${num(r)}.` };
});
add('mat-cacah-2', 'operasi_cacah', 2, R => {
  const a = R.int(12, 48), h = R.int(6, 25), s = R.int(20, a * h - 10), r = a * h - s;
  return {
    params: { a, h, s },
    stem: `Seorang nelayan menangkap ${a} ekor ikan setiap hari selama ${h} hari. Ia menjual ${num(s)} ekor ikan ke pasar. Sisa ikan nelayan itu adalah ... ekor.`,
    ...pg({ text: num(r), v: r }, [a * h + s, a * h, a + h - s, r + 10, r - 10, r + 100].map(v => ({ text: num(v), v }))),
    explanation: `Ikan yang ditangkap: ${a} × ${h} = ${num(a * h)} ekor. Sisa: ${num(a * h)} − ${num(s)} = ${num(r)} ekor.`,
  };
});

// ── Operasi pecahan ─────────────────────────────────────────────
add('mat-pecahan-tambah-1', 'operasi_pecahan', 1, R => {
  let [a, b] = coprimeFrac(R, 8), [c, d] = coprimeFrac(R, 8);
  if (b === d) d = d === 8 ? 7 : d + 1;
  const minus = R.int(0, 1) === 1 && a / b !== c / d;
  if (minus && a / b < c / d) [a, b, c, d] = [c, d, a, b];
  const L = lcm(b, d), x = (a * L) / b, y = (c * L) / d, rn = minus ? x - y : x + y, sign = minus ? '−' : '+';
  const wrongN = minus ? a - c : a + c, wrongD = minus ? Math.abs(b - d) || 1 : b + d;
  return {
    params: { a, b, c, d, minus },
    stem: `${a}/${b} ${sign} ${c}/${d} = ....`,
    ...pg({ text: frac(rn, L), v: rn / L }, [
      { text: frac(Math.abs(wrongN), wrongD), v: Math.abs(wrongN) / wrongD }, { text: frac(rn, b * d * 2), v: rn / (b * d * 2) },
      { text: frac(rn + 1, L), v: (rn + 1) / L }, { text: frac(Math.abs(rn - 1) || 1, L), v: (Math.abs(rn - 1) || 1) / L }, { text: frac(Math.abs(wrongN), L), v: Math.abs(wrongN) / L }]),
    explanation: `Samakan penyebut dengan KPK ${b} dan ${d}, yaitu ${L}: ${a}/${b} = ${x}/${L} dan ${c}/${d} = ${y}/${L}. Hasilnya ${x}/${L} ${sign} ${y}/${L} = ${rn}/${L} = ${frac(rn, L)}.`,
  };
});
add('mat-pecahan-cerita-2', 'operasi_pecahan', 2, R => {
  let [a, b] = coprimeFrac(R, 8), [c, d] = coprimeFrac(R, 8);
  if (a / b <= c / d) [a, b, c, d] = [c, d, a, b];
  if (a / b === c / d) throw new Error('equal');
  const L = lcm(b, d), rn = (a * L) / b - (c * L) / d;
  return {
    params: { a, b, c, d },
    stem: `Sebuah ember berisi ${a}/${b} liter air. Sebanyak ${c}/${d} liter dipakai untuk menyiram tanaman. Sisa air di ember adalah ... liter.`,
    ...pg({ text: frac(rn, L), v: rn / L }, [
      { text: frac((a * L) / b + (c * L) / d, L), v: a / b + c / d }, { text: frac(Math.abs(a - c) || 1, Math.abs(b - d) || 1), v: (Math.abs(a - c) || 1) / (Math.abs(b - d) || 1) },
      { text: frac(rn + 1, L), v: (rn + 1) / L }, { text: frac(Math.abs(a - c) || 1, L), v: (Math.abs(a - c) || 1) / L }, { text: frac(rn, L * 2), v: rn / (L * 2) }]),
    explanation: `Sisa air = ${a}/${b} − ${c}/${d}. Samakan penyebut menjadi ${L}: ${(a * L) / b}/${L} − ${(c * L) / d}/${L} = ${rn}/${L} = ${frac(rn, L)} liter.`,
  };
});
add('mat-pecahan-kali-1', 'operasi_pecahan', 1, R => {
  const [a, b] = coprimeFrac(R), n = R.int(2, 9);
  return {
    params: { a, b, n },
    stem: `${n} × ${a}/${b} = ....`,
    ...pg({ text: frac(n * a, b), v: (n * a) / b }, [
      { text: frac(a, n * b), v: a / (n * b) }, { text: frac(n + a, b), v: (n + a) / b }, { text: frac(n * a, n * b), v: a / b }, { text: frac(n * a, b + n), v: (n * a) / (b + n) }]),
    explanation: `Kalikan bilangan asli dengan pembilangnya saja: ${n} × ${a}/${b} = ${n * a}/${b} = ${frac(n * a, b)}.`,
  };
});
add('mat-pecahan-bagi-2', 'operasi_pecahan', 2, R => {
  const [a, b] = coprimeFrac(R, 6), n = R.int(2, 6);
  return {
    params: { a, b, n },
    stem: `Sebanyak ${a}/${b} kg gula dibagi rata ke dalam ${n} kantong. Berat gula di setiap kantong adalah ... kg.`,
    ...pg({ text: frac(a, b * n), v: a / (b * n) }, [
      { text: frac(a * n, b), v: (a * n) / b }, { text: frac(a, b), v: a / b }, { text: frac(a, b + n), v: a / (b + n) }, { text: frac(a + n, b * n), v: (a + n) / (b * n) }]),
    explanation: `Membagi dengan ${n} sama dengan mengalikan penyebut dengan ${n}: ${a}/${b} : ${n} = ${a}/${b * n}${gcd(a, b * n) > 1 ? ` = ${frac(a, b * n)}` : ''} kg.`,
  };
});

// ── Kelipatan, faktor, KPK, FPB ────────────────────────────────
const pairNonTrivial = R => { for (;;) { const a = R.int(4, 15), b = R.int(4, 18); if (a !== b && gcd(a, b) > 1 && a % b && b % a) return [a, b]; } };
add('mat-kpk-1', 'kpk_fpb', 1, R => {
  const [a, b] = pairNonTrivial(R), L = lcm(a, b);
  return {
    params: { a, b },
    stem: `KPK dari ${a} dan ${b} adalah ....`,
    ...pg({ text: String(L), v: L }, [a * b, gcd(a, b), L * 2, L + a, L - b].map(v => ({ text: String(v), v }))),
    explanation: `Kelipatan ${a}: ${[...Array(L / a)].map((_, i) => a * (i + 1)).join(', ')}. Kelipatan ${b}: ${[...Array(L / b)].map((_, i) => b * (i + 1)).join(', ')}. Kelipatan persekutuan terkecilnya ${L}.`,
  };
});
add('mat-fpb-1', 'kpk_fpb', 1, R => {
  const [a, b] = (() => { for (;;) { const g = R.int(2, 9), x = R.int(2, 7), y = R.int(2, 7); if (x !== y && gcd(x, y) === 1) return [g * x, g * y]; } })();
  const G = gcd(a, b), fa = [...Array(a).keys()].map(i => i + 1).filter(i => a % i === 0), fb = [...Array(b).keys()].map(i => i + 1).filter(i => b % i === 0);
  return {
    params: { a, b },
    stem: `FPB dari ${a} dan ${b} adalah ....`,
    ...pg({ text: String(G), v: G }, [lcm(a, b), G * 2, 1, G + 1, Math.min(a, b)].map(v => ({ text: String(v), v }))),
    explanation: `Faktor ${a}: ${fa.join(', ')}. Faktor ${b}: ${fb.join(', ')}. Faktor persekutuan terbesarnya ${G}.`,
  };
});
add('mat-kpk-cerita-2', 'kpk_fpb', 2, R => {
  const [a, b] = pairNonTrivial(R), L = lcm(a, b);
  return {
    params: { a, b },
    stem: `Perahu Pak Amin berlabuh di dermaga setiap ${a} hari sekali. Perahu Pak Budi berlabuh setiap ${b} hari sekali. Hari ini keduanya berlabuh bersama. Keduanya akan berlabuh bersama lagi ... hari kemudian.`,
    ...pg({ text: String(L), v: L }, [a * b, gcd(a, b), a + b, L * 2, L + a].map(v => ({ text: String(v), v }))),
    explanation: `Hari berlabuh bersama adalah kelipatan persekutuan ${a} dan ${b}. Yang pertama adalah KPK-nya, yaitu ${L}.`,
  };
});
add('mat-fpb-cerita-2', 'kpk_fpb', 2, R => {
  const [a, b] = (() => { for (;;) { const g = R.int(3, 12), x = R.int(2, 6), y = R.int(2, 6); if (x !== y && gcd(x, y) === 1) return [g * x, g * y]; } })();
  const G = gcd(a, b);
  return {
    params: { a, b },
    stem: `Ada ${a} ekor ikan kembung dan ${b} ekor ikan tongkol. Semua ikan dimasukkan ke dalam keranjang. Setiap keranjang berisi ikan kembung dan ikan tongkol dengan jumlah yang sama. Paling banyak keranjang yang dapat dibuat adalah ....`,
    ...pg({ text: String(G), v: G }, [lcm(a, b), a + b, G * 2, Math.min(a, b), 1].map(v => ({ text: String(v), v }))),
    explanation: `Jumlah keranjang harus membagi habis ${a} dan ${b}. Yang paling banyak adalah FPB-nya, yaitu ${G}. Setiap keranjang berisi ${a / G} ikan kembung dan ${b / G} ikan tongkol.`,
  };
});
add('mat-faktor-1', 'kpk_fpb', 1, R => {
  const n = R.pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 48]);
  const fs = R.shuffle([...Array(n - 2).keys()].map(i => i + 2).filter(i => n % i === 0 && i < n)).slice(0, R.int(2, 3));
  const non = R.shuffle([...Array(n - 2).keys()].map(i => i + 2).filter(i => n % i)).slice(0, 5 - fs.length);
  const opts = R.shuffle([...fs.map(v => ({ text: String(v), v, ok: true })), ...non.map(v => ({ text: String(v), v, ok: false }))]);
  return {
    params: { n },
    stem: `Pilihlah semua bilangan yang merupakan faktor dari ${n}!`,
    ...mcma(opts),
    explanation: `Faktor ${n} adalah bilangan yang membagi habis ${n}: ${[...Array(n).keys()].map(i => i + 1).filter(i => n % i === 0).join(', ')}.`,
  };
});

// ── Pengukuran: konversi satuan ─────────────────────────────────
// Units are listed small → big; each step up the "tangga satuan" is ×10.
function konversi(R, units) {
  const small = R.int(0, units.length - 2), big = R.int(small + 1, Math.min(units.length - 1, small + 3));
  const f = 10 ** (big - small), toSmall = R.int(0, 1) === 1;
  const nice = R.pick([R.int(2, 9), R.int(2, 9) + 0.5, R.int(11, 40)]); // the number in the bigger unit
  const [x, r, from, to] = toSmall ? [nice, nice * f, units[big], units[small]] : [nice * f, nice, units[small], units[big]];
  const clean = v => Math.round(v * 1000) === v * 1000; // num() shows 3 decimals at most
  return {
    params: { x, from, to },
    stem: `${num(x)} ${from} = ... ${to}`,
    ...pg({ text: num(r), v: r }, [r * 10, r / 10, toSmall ? x / f : x * f, r * 100, r / 100].filter(clean).map(v => ({ text: num(v), v }))),
    explanation: `Dari ${from} ke ${to} ${toSmall ? 'turun' : 'naik'} ${big - small} tangga, jadi ${toSmall ? 'dikali' : 'dibagi'} ${num(f)}: ${num(x)} ${toSmall ? '×' : ':'} ${num(f)} = ${num(r)} ${to}.`,
  };
}
const PANJANG = ['mm', 'cm', 'dm', 'm', 'dam', 'hm', 'km'], BERAT = ['mg', 'cg', 'dg', 'g', 'dag', 'hg', 'kg'];
add('mat-panjang-1', 'konversi_panjang', 1, R => konversi(R, PANJANG));
add('mat-berat-1', 'konversi_berat', 1, R => konversi(R, BERAT));
add('mat-waktu-2', 'konversi_waktu', 2, R => {
  const h0 = R.int(6, 14), m0 = R.pick([10, 15, 20, 25, 30, 35, 40, 45, 50]), h = R.int(1, 3), m = R.int(15, 55);
  const total = h0 * 60 + m0 + h * 60 + m, t = mins => `${String(Math.floor(mins / 60)).padStart(2, '0')}.${String(mins % 60).padStart(2, '0')}`;
  return {
    params: { h0, m0, h, m },
    stem: `Perahu berangkat pukul ${t(h0 * 60 + m0)}. Perjalanan memakan waktu ${h} jam ${m} menit. Perahu tiba pukul ....`,
    ...pg({ text: t(total), v: total }, [total - 60, total + 60, total - 40, total + 40, total - m].map(v => ({ text: t(v), v }))),
    explanation: `${t(h0 * 60 + m0)} + ${h} jam = ${t(h0 * 60 + m0 + h * 60)}. Lalu tambah ${m} menit: ${t(total)}. Ingat, 60 menit = 1 jam.`,
  };
});
add('mat-satuan-2', 'konversi_waktu', 2, R => {
  const pool = [
    () => { const j = R.int(2, 5); return [`${j} jam`, j * 60, 'menit']; },
    () => { const m = R.int(2, 9); return [`${m} menit`, m * 60, 'detik']; },
    () => { const h = R.int(2, 6); return [`${h} minggu`, h * 7, 'hari']; },
    () => { const t = R.int(2, 4); return [`${t} tahun`, t * 12, 'bulan']; },
    () => { const h = R.int(2, 5); return [`${h} hari`, h * 24, 'jam']; },
    () => { const a = R.int(2, 4); return [`${a} abad`, a * 100, 'tahun']; },
  ];
  const statements = R.shuffle(pool).slice(0, 4).map(f => {
    const [lhs, val, unit] = f(), ok = R.int(0, 1) === 1, shown = ok ? val : R.pick([val + 10, val * 10, val * 2, val + 1]);
    return { text: `${lhs} = ${num(shown)} ${unit}`, answer: shown === val ? 'Benar' : 'Salah', p: { lhs, val, shown } };
  });
  return {
    params: {},
    stem: 'Tentukan benar atau salah setiap pernyataan berikut!',
    ...kategori(BS, statements),
    explanation: 'Ingat: 1 jam = 60 menit, 1 menit = 60 detik, 1 hari = 24 jam, 1 minggu = 7 hari, 1 tahun = 12 bulan, 1 abad = 100 tahun. ' +
      statements.map(s => `${s.text}: ${s.answer.toLowerCase()}.`).join(' '),
  };
});

// ── Figures: small SVG drawings made from the same numbers as the question ──
const svg = (w, h, label, inner) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}" font-family="system-ui, sans-serif" font-size="14" fill="#1d2329" stroke-linejoin="round">${inner}</svg>`;
const poly = (pts, fill = '#dbeefc') => `<polygon points="${pts.map(p => p.map(v => Math.round(v * 10) / 10).join(',')).join(' ')}" fill="${fill}" stroke="#1d2329" stroke-width="2"/>`;
const seg = (x1, y1, x2, y2, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1d2329" stroke-width="2" ${extra}/>`;
const txt = (x, y, t, anchor = 'middle') => `<text x="${Math.round(x)}" y="${Math.round(y)}" text-anchor="${anchor}">${t}</text>`;
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
// Bars for `data` ([[day, value]…]); a null value is drawn as a torn-off "?" bar.
function bars(data, step) {
  const top = Math.max(...data.map(d => d[1] ?? 0)) + step, H = 150, y = v => 170 - (v / top) * H, out = [];
  for (let v = 0; v <= top; v += step) out.push(`<line x1="44" y1="${y(v)}" x2="340" y2="${y(v)}" stroke="#c9ced6"/>`, txt(38, y(v) + 5, v, 'end'));
  data.forEach(([d, v], i) => {
    const x = 58 + i * 56;
    out.push(v === null ? txt(x + 18, 160, '?') : `<rect x="${x}" y="${y(v)}" width="36" height="${170 - y(v)}" fill="#3f9ec4"/>`, txt(x + 18, 188, d));
  });
  return svg(350, 198, 'Diagram batang hasil tangkapan ikan', out.join('') + seg(44, 170, 340, 170) + seg(44, 170, 44, 14));
}

// ── Bangun datar ────────────────────────────────────────────────
const DATAR = {
  persegi: '4 sisi yang sama panjang dan 4 sudut siku-siku',
  'persegi panjang': '4 sudut siku-siku, tetapi panjang dan lebarnya berbeda',
  'segitiga sama sisi': '3 sisi yang sama panjang',
  'belah ketupat': '4 sisi yang sama panjang, tetapi tidak memiliki sudut siku-siku',
  trapesium: '4 sisi, dan hanya satu pasang sisinya yang sejajar',
  'layang-layang': '2 pasang sisi berdekatan yang sama panjang, tetapi tidak memiliki sisi yang sejajar',
  lingkaran: 'satu sisi lengkung dan tidak memiliki titik sudut',
};
add('mat-datar-1', 'bangun_datar', 1, R => {
  const name = R.pick(Object.keys(DATAR));
  return {
    params: { name }, stem: `Bangun datar yang memiliki ${DATAR[name]} adalah ....`,
    ...pg({ text: name, v: name }, R.shuffle(Object.keys(DATAR)).map(n => ({ text: n, v: n }))),
    explanation: `Ciri ${name}: memiliki ${DATAR[name]}.`,
  };
});
// [simetri lipat, pasang sisi sejajar]
const SIFAT = { persegi: [4, 2], 'persegi panjang': [2, 2], 'segitiga sama sisi': [3, 0], 'segitiga sama kaki': [1, 0], 'belah ketupat': [2, 2], jajargenjang: [0, 2], 'layang-layang': [1, 0] };
add('mat-datar-2', 'bangun_datar', 2, R => {
  const statements = R.shuffle(Object.keys(SIFAT)).slice(0, 4).map(name => {
    const k = R.int(0, 1), val = SIFAT[name][k], shown = R.int(0, 1) ? val : R.pick([0, 1, 2, 3, 4].filter(v => v !== val));
    return { text: k ? `Banyak pasangan sisi sejajar pada ${name} adalah ${shown}.` : `Banyak simetri lipat ${name} adalah ${shown}.`, answer: shown === val ? 'Benar' : 'Salah', fix: `${name} memiliki ${val} ${k ? 'pasang sisi sejajar' : 'simetri lipat'}` };
  });
  return { params: {}, stem: 'Tentukan benar atau salah setiap pernyataan tentang bangun datar berikut!', ...kategori(BS, statements), explanation: `${statements.map(s => s.fix).join('; ')}.` };
});

// ── Bangun ruang ────────────────────────────────────────────────
const RUANG = { kubus: [6, 12, 8], balok: [6, 12, 8], 'prisma segitiga': [5, 9, 6], 'prisma segi lima': [7, 15, 10], 'limas segitiga': [4, 6, 4], 'limas segi empat': [5, 8, 5], 'limas segi lima': [6, 10, 6] };
add('mat-ruang-1', 'bangun_ruang', 1, R => {
  const name = R.pick(Object.keys(RUANG)), k = R.int(0, 2), [f, e, v] = RUANG[name], val = RUANG[name][k], part = ['sisi', 'rusuk', 'titik sudut'][k];
  return {
    params: { name, part }, stem: `Banyak ${part} pada ${name} adalah ....`,
    ...pg({ text: String(val), v: val }, R.shuffle([f, e, v, val + 1, val - 1, val + 2]).map(n => ({ text: String(n), v: n }))),
    explanation: `${name[0].toUpperCase()}${name.slice(1)} memiliki ${f} sisi, ${e} rusuk, dan ${v} titik sudut.`,
  };
});
// The 11 nets of a cube, as [x, y] cells.
const row4 = [[0, 1], [1, 1], [2, 1], [3, 1]], two3 = [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]];
const NETS = [...[[0, 0], [0, 1], [0, 2], [0, 3], [1, 1], [1, 2]].map(([a, b]) => [...row4, [a, 0], [b, 2]]),
  ...[1, 2, 3].map(k => [...two3, [k, 2]]), [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]]];
// Fold the net: walk from cell to cell, turning the face's normal (n), right (r) and down (d) directions.
function opposites(cells) {
  const neg = a => a.map(v => -v), at = new Map([[0, { n: [0, 0, 1], r: [1, 0, 0], d: [0, 1, 0] }]]), queue = [0];
  while (queue.length) {
    const i = queue.pop(), { n, r, d } = at.get(i);
    cells.forEach(([x, y], j) => {
      const dx = x - cells[i][0], dy = y - cells[i][1];
      if (at.has(j) || Math.abs(dx) + Math.abs(dy) !== 1) return;
      at.set(j, dx === 1 ? { n: r, r: neg(n), d } : dx === -1 ? { n: neg(r), r: n, d } : dy === 1 ? { n: d, d: neg(n), r } : { n: neg(d), d: n, r });
      queue.push(j);
    });
  }
  const same = (a, b) => a.every((v, i) => v === b[i]);
  return cells.map((_, i) => cells.findIndex((_, j) => same(at.get(j).n, neg(at.get(i).n))));
}
add('mat-jaring-3', 'bangun_ruang', 3, R => {
  let cells = R.pick(NETS);
  if (R.int(0, 1)) cells = cells.map(([x, y]) => [y, x]);
  if (R.int(0, 1)) cells = cells.map(([x, y]) => [-x, y]);
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  cells = R.shuffle(cells.map(([x, y]) => [x - mx, y - my])); // cell i carries the number i + 1
  const a = R.int(0, 5), b = opposites(cells)[a], S = 40;
  return {
    params: { cells, a: a + 1 },
    figure: svg((Math.max(...cells.map(c => c[0])) + 1) * S + 4, (Math.max(...cells.map(c => c[1])) + 1) * S + 4, 'Jaring-jaring kubus dengan kotak bernomor 1 sampai 6',
      cells.map(([x, y], i) => `<rect x="${x * S + 2}" y="${y * S + 2}" width="${S}" height="${S}" fill="#fdf0c4" stroke="#1d2329" stroke-width="2"/>${txt(x * S + S / 2 + 2, y * S + S / 2 + 7, i + 1)}`).join('')),
    stem: `Perhatikan jaring-jaring kubus berikut! Jika kotak nomor ${a + 1} menjadi alas, kotak yang menjadi tutup adalah nomor ....`,
    ...pg({ text: String(b + 1), v: b + 1 }, R.shuffle([1, 2, 3, 4, 5, 6].filter(n => n !== a + 1)).map(n => ({ text: String(n), v: n }))),
    explanation: `Bayangkan jaring-jaring itu dilipat. Tutup selalu berhadapan dengan alas dan tidak pernah bersentuhan rusuk dengannya. Kotak yang berhadapan dengan nomor ${a + 1} adalah nomor ${b + 1}.`,
  };
});

// ── Pengukuran: penggaris, volume, berat ────────────────────────
add('mat-penggaris-1', 'konversi_panjang', 1, R => {
  const s = R.int(1, 4), len = R.int(3, 8), e = s + len, X = c => 14 + c * 25, ticks = [...Array(14).keys()];
  return {
    params: { s, e },
    figure: svg(354, 92, `Pensil di atas penggaris`, `<rect x="4" y="44" width="346" height="42" fill="#fdf0c4" stroke="#1d2329" stroke-width="2"/>` +
      ticks.map(c => seg(X(c), 44, X(c), 58) + txt(X(c), 76, c)).join('') + poly([[X(s), 18], [X(e) - 16, 18], [X(e), 27], [X(e) - 16, 36], [X(s), 36]], '#f2a65a') +
      [s, e].map(c => seg(X(c), 12, X(c), 44, 'stroke-dasharray="3 3" stroke-width="1"')).join('')),
    stem: 'Perhatikan gambar berikut! Angka pada penggaris menunjukkan sentimeter. Panjang pensil itu adalah ... cm.',
    ...pg({ text: String(len), v: len }, [e, len + 1, len - 1, s, len + 2].map(v => ({ text: String(v), v }))),
    explanation: `Pensil dimulai dari angka ${s}, bukan dari 0. Panjangnya ${e} − ${s} = ${len} cm.`,
  };
});
const ML = { mL: 1, 'cm³': 1, liter: 1000, 'dm³': 1000, 'm³': 1e6 };
add('mat-volume-satuan-1', 'konversi_volume', 1, R => {
  const [big, small] = R.pick([['liter', 'mL'], ['dm³', 'cm³'], ['m³', 'liter'], ['m³', 'dm³'], ['liter', 'cm³']]), f = ML[big] / ML[small];
  const x = R.pick([R.int(2, 9), R.int(1, 9) + 0.5]), down = R.int(0, 1) === 1;
  const [from, to, a, r] = down ? [big, small, x, x * f] : [small, big, x * f, x];
  return {
    params: { x: a, from, to }, stem: `${num(a)} ${from} = ... ${to}`,
    ...pg({ text: num(r), v: r }, [r * 10, r / 10, r * 100, r / 100].map(v => ({ text: num(v), v }))),
    explanation: `1 ${big} = ${num(f)} ${small}. Jadi ${num(a)} ${from} ${down ? '×' : ':'} ${num(f)} = ${num(r)} ${to}.`,
  };
});
add('mat-volume-cerita-2', 'konversi_volume', 2, R => {
  const b = R.pick([200, 250, 500]), l = R.int(2, 8), r = (l * 1000) / b;
  return {
    params: { b, l }, stem: `Ibu membuat ${l} liter sirup. Sirup itu dituang ke dalam botol berukuran ${b} mL sampai penuh. Banyak botol yang dapat diisi adalah ... botol.`,
    ...pg({ text: String(r), v: r }, [r / 2, r * 2, r + l, r - 2, r * 10].map(v => ({ text: num(v), v }))),
    explanation: `${l} liter = ${num(l * 1000)} mL. Banyak botol: ${num(l * 1000)} : ${b} = ${r}.`,
  };
});
add('mat-berat-cerita-2', 'konversi_berat', 2, R => {
  const a = R.int(1, 5) + R.pick([0, 0.5, 0.25]), b = R.int(2, 18) * 50, r = a * 1000 + b;
  return {
    params: { a, b }, stem: `Paman membeli ${num(a)} kg ikan tongkol dan ${num(b)} g ikan teri. Berat seluruh belanjaan Paman adalah ... g.`,
    ...pg({ text: num(r), v: r }, [a * 100 + b, a * 1000 - b, a + b, r + 1000, r - 100].map(v => ({ text: num(v), v }))),
    explanation: `${num(a)} kg = ${num(a * 1000)} g. Jumlahnya ${num(a * 1000)} + ${num(b)} = ${num(r)} g.`,
  };
});

// ── Kecepatan ───────────────────────────────────────────────────
const jam = mins => `${String(Math.floor(mins / 60)).padStart(2, '0')}.${String(mins % 60).padStart(2, '0')}`;
add('mat-kecepatan-1', 'kecepatan', 1, R => {
  const v = R.int(4, 16) * 5, t = R.int(2, 5), s = v * t, ask = R.pick(['v', 's', 't']);
  const r = { v, s, t }[ask], near = ask === 't' ? [t + 1, t - 1, t + 2, t * 2] : [r + 10, r - 10, r + 5, r * 2];
  return {
    params: { ask, v, s, t },
    stem: { v: `Sebuah kapal menempuh jarak ${s} km dalam waktu ${t} jam. Kecepatan rata-rata kapal itu adalah ... km/jam.`,
      s: `Sebuah kapal berlayar selama ${t} jam dengan kecepatan rata-rata ${v} km/jam. Jarak yang ditempuh adalah ... km.`,
      t: `Sebuah kapal menempuh jarak ${s} km dengan kecepatan rata-rata ${v} km/jam. Waktu yang diperlukan adalah ... jam.` }[ask],
    ...pg({ text: String(r), v: r }, (ask === 'v' ? [s - t, ...near] : ask === 's' ? [v + t, ...near] : near).map(x => ({ text: String(x), v: x }))),
    explanation: { v: `Kecepatan = jarak : waktu = ${s} : ${t} = ${v} km/jam.`, s: `Jarak = kecepatan × waktu = ${v} × ${t} = ${s} km.`, t: `Waktu = jarak : kecepatan = ${s} : ${v} = ${t} jam.` }[ask],
  };
});
add('mat-kecepatan-2', 'kecepatan', 2, R => {
  const v = R.pick([20, 40, 60]), m = R.pick([75, 90, 105, 135, 150, 165]), s = (v * m) / 60, start = R.int(6, 11) * 60 + R.pick([0, 15, 30]), end = start + m;
  return {
    params: { v, s, start }, stem: `Perahu Pak Amin berangkat pukul ${jam(start)} dengan kecepatan rata-rata ${v} km/jam. Jarak ke pulau tujuan ${s} km. Perahu akan tiba pukul ....`,
    ...pg({ text: jam(end), v: end }, [end + 30, end - 30, end + 60, end - 15, end + 15].map(x => ({ text: jam(x), v: x }))),
    explanation: `Waktu = jarak : kecepatan = ${s} : ${v} = ${num(m / 60)} jam, yaitu ${Math.floor(m / 60)} jam ${m % 60} menit. Perahu tiba pukul ${jam(end)}.`,
  };
});
add('mat-kecepatan-3', 'kecepatan', 3, R => {
  const a = R.int(3, 8) * 5, b = R.int(3, 8) * 5, t = R.int(2, 4), s = (a + b) * t, h = R.int(6, 9), end = (h + t) * 60;
  if (a === b) throw new Error('same speed');
  return {
    params: { a, b, s, h }, stem: `Jarak Pulau Timur dan Pulau Barat ${s} km. Pada pukul ${jam(h * 60)}, kapal A berangkat dari Pulau Timur ke Pulau Barat dengan kecepatan ${a} km/jam. Pada saat yang sama, kapal B berangkat dari Pulau Barat ke Pulau Timur dengan kecepatan ${b} km/jam. Keduanya akan berpapasan pukul ....`,
    ...pg({ text: jam(end), v: end }, R.shuffle([end + 60, end - 60, end + 30, end - 30, end + 120]).map(x => ({ text: jam(x), v: x }))),
    explanation: `Karena berlawanan arah, setiap jam jarak keduanya berkurang ${a} + ${b} = ${a + b} km. Waktu sampai berpapasan: ${s} : ${a + b} = ${t} jam. Jadi, keduanya berpapasan pukul ${jam(end)}.`,
  };
});

// ── Keliling dan luas ───────────────────────────────────────────
add('mat-luas-1', 'keliling_luas', 1, R => {
  const p = R.int(8, 20), l = R.int(4, p - 2), kel = R.int(0, 1) === 1, K = 2 * (p + l), A = p * l, r = kel ? K : A;
  const w = p * 9, h = l * 9;
  return {
    params: { p, l, kel }, figure: svg(w + 70, h + 40, 'Persegi panjang dengan ukuran', poly([[8, 8], [w + 8, 8], [w + 8, h + 8], [8, h + 8]]) + txt(w / 2 + 8, h + 28, `${p} cm`) + txt(w + 16, h / 2 + 12, `${l} cm`, 'start')),
    stem: `Perhatikan persegi panjang berikut! ${kel ? 'Keliling' : 'Luas'} bangun itu adalah ... ${kel ? 'cm' : 'cm²'}.`,
    ...pg({ text: num(r), v: r }, [kel ? A : K, p + l, r + 2, r - 2, r * 2].map(v => ({ text: num(v), v }))),
    explanation: kel ? `Keliling = 2 × (${p} + ${l}) = 2 × ${p + l} = ${K} cm.` : `Luas = ${p} × ${l} = ${A} cm².`,
  };
});
add('mat-luas-2', 'keliling_luas', 2, R => {
  const kind = R.pick(['segitiga', 'jajargenjang', 'trapesium']), a = R.int(8, 18), t = R.int(3, 7) * 2, b = kind === 'trapesium' ? R.int(4, a - 2) : 0;
  const r = { segitiga: (a * t) / 2, jajargenjang: a * t, trapesium: ((a + b) * t) / 2 }[kind], S = 10, W = a * S, H = t * S, top = 10, base = top + H;
  const shape = { segitiga: [[10, base], [10 + W, base], [10 + W * 0.35, top]], jajargenjang: [[10, base], [10 + W, base], [50 + W, top], [50, top]], trapesium: [[10, base], [10 + W, base], [10 + W * 0.3 + b * S * 0.7, top], [10 + W * 0.3 - b * S * 0.3, top]] }[kind];
  const hx = kind === 'segitiga' ? 10 + W * 0.35 : kind === 'jajargenjang' ? 50 : 10 + W * 0.3;
  return {
    params: { kind, a, b, t },
    figure: svg(W + 70, base + 26, `Bangun ${kind} dengan ukuran`, poly(shape) + seg(hx, top, hx, base, 'stroke-dasharray="5 4"') + txt(hx + 6, (top + base) / 2 + 5, `${t} cm`, 'start') + txt(10 + W / 2, base + 19, `${a} cm`) + (b ? txt(10 + W * 0.3 + b * S * 0.35 + 8, top + 16, `${b} cm`) : '')),
    stem: `Perhatikan ${kind} berikut! Luas bangun itu adalah ... cm².`,
    ...pg({ text: num(r), v: r }, [kind === 'jajargenjang' ? r / 2 : r * 2, a + b + t, 2 * (a + t), r + t, r - t].map(v => ({ text: num(v), v }))),
    explanation: { segitiga: `Luas segitiga = alas × tinggi : 2 = ${a} × ${t} : 2 = ${num(r)} cm².`, jajargenjang: `Luas jajargenjang = alas × tinggi = ${a} × ${t} = ${num(r)} cm².`,
      trapesium: `Luas trapesium = jumlah sisi sejajar × tinggi : 2 = (${a} + ${b}) × ${t} : 2 = ${num(r)} cm².` }[kind],
  };
});
add('mat-luas-3', 'keliling_luas', 3, R => {
  const a = R.int(10, 18), b = R.int(8, 14), c = R.int(3, a - 4), d = R.int(3, b - 3), r = a * b - c * d, S = 11, x = v => 34 + v * S, y = v => 10 + v * S;
  return {
    params: { a, b, c, d },
    figure: svg(a * S + 80, b * S + 38, 'Denah kebun berbentuk gabungan dua persegi panjang', poly([[x(0), y(0)], [x(a - c), y(0)], [x(a - c), y(d)], [x(a), y(d)], [x(a), y(b)], [x(0), y(b)]], '#dff0d0') +
      txt(x(a / 2), y(b) + 19, `${a} m`) + txt(x(0) - 5, y(b / 2) + 5, `${b} m`, 'end') + txt(x(a - c / 2), y(d) - 6, `${c} m`) + txt(x(a - c) + 5, y(d / 2), `${d} m`, 'start')),
    stem: 'Perhatikan denah kebun berikut! Semua sudutnya siku-siku. Luas kebun itu adalah ... m².',
    ...pg({ text: num(r), v: r }, [a * b, a * b + c * d, (a - c) * b, (a - c) * (b - d), 2 * (a + b), r + c].map(v => ({ text: num(v), v }))),
    explanation: `Anggap kebun itu persegi panjang ${a} m × ${b} m yang satu sudutnya dipotong ${c} m × ${d} m. Luasnya ${a} × ${b} − ${c} × ${d} = ${a * b} − ${c * d} = ${r} m².`,
  };
});

// ── Volume bangun ruang ─────────────────────────────────────────
function kotak(p, l, t, unit) { // a box in three-quarter view with its sizes
  const S = 130 / Math.max(p, t, l), w = p * S, h = t * S, d = l * S * 0.45, x0 = 46, y0 = 12 + d, X = x0 + w, Y = y0 + h;
  return svg(w + d + 110, h + d + 40, 'Balok dengan ukuran', poly([[x0, y0], [X, y0], [X, Y], [x0, Y]]) + poly([[x0, y0], [x0 + d, y0 - d], [X + d, y0 - d], [X, y0]], '#eef7fe') + poly([[X, y0], [X + d, y0 - d], [X + d, Y - d], [X, Y]], '#b9dcf3') +
    txt(x0 + w / 2, Y + 20, `${p} ${unit}`) + txt(X + d / 2 + 10, Y - d / 2 + 12, `${l} ${unit}`, 'start') + txt(x0 - 5, y0 + h / 2 + 5, `${t} ${unit}`, 'end'));
}
add('mat-volume-1', 'volume_ruang', 1, R => {
  const cube = R.int(0, 2) === 0, p = R.int(4, 12), l = cube ? p : R.int(3, 9), t = cube ? p : R.int(3, 10), r = p * l * t;
  return {
    params: { p, l, t }, figure: kotak(p, l, t, 'cm'), stem: `Perhatikan ${cube ? 'kubus' : 'balok'} berikut! Volumenya adalah ... cm³.`,
    ...pg({ text: num(r), v: r }, [p * l, p + l + t, 2 * (p * l + p * t + l * t), r + p * l, r - p].map(v => ({ text: num(v), v }))),
    explanation: `Volume = panjang × lebar × tinggi = ${p} × ${l} × ${t} = ${num(r)} cm³.`,
  };
});
add('mat-volume-2', 'volume_ruang', 2, R => {
  const p = R.int(4, 8) * 10, l = R.int(2, 4) * 10, t = R.int(4, 9) * 5, r = (p * l * t) / 1000;
  return {
    params: { p, l, t }, stem: `Sebuah akuarium berbentuk balok. Panjangnya ${p} cm dan lebarnya ${l} cm. Akuarium itu diisi air setinggi ${t} cm. Volume air di dalamnya adalah ... liter.`,
    ...pg({ text: num(r), v: r }, [r * 10, r / 10, r * 1000, r + 10, r + 5].map(v => ({ text: num(v), v }))),
    explanation: `Volume air = ${p} × ${l} × ${t} = ${num(p * l * t)} cm³. Karena 1 liter = 1.000 cm³, volumenya ${num(r)} liter.`,
  };
});
add('mat-volume-3', 'volume_ruang', 3, R => {
  const p = R.int(4, 8) * 10, l = R.int(2, 4) * 10, t = R.int(3, 8) * 5, v = (p * l * t) / 1000;
  return {
    params: { p, l, v }, stem: `Sebuah bak berbentuk balok memiliki panjang ${p} cm dan lebar ${l} cm. Ke dalam bak yang kosong itu dituangkan ${num(v)} liter air. Tinggi air di dalam bak adalah ... cm.`,
    ...pg({ text: String(t), v: t }, [t * 10, t + 5, t - 5, t * 2, t + 10].map(x => ({ text: String(x), v: x }))),
    explanation: `${num(v)} liter = ${num(v * 1000)} cm³. Luas alas bak = ${p} × ${l} = ${num(p * l)} cm². Tinggi air = ${num(v * 1000)} : ${num(p * l)} = ${t} cm.`,
  };
});

// ── Sudut ───────────────────────────────────────────────────────
add('mat-sudut-1', 'sudut', 1, R => {
  const g = R.pick([R.int(3, 16) * 5, R.int(3, 16) * 5, 90, R.int(20, 34) * 5, R.int(20, 34) * 5, 180]);
  const name = g < 90 ? 'lancip' : g === 90 ? 'siku-siku' : g < 180 ? 'tumpul' : 'lurus', a = (g * Math.PI) / 180, r = v => Math.round(v * 10) / 10;
  return {
    params: { g }, figure: svg(230, 124, `Sudut ${g} derajat`, seg(115, 105, 220, 105) + seg(115, 105, r(115 + 95 * Math.cos(a)), r(105 - 95 * Math.sin(a))) +
      `<path d="M 141 105 A 26 26 0 0 0 ${r(115 + 26 * Math.cos(a))} ${r(105 - 26 * Math.sin(a))}" fill="none" stroke="#1d4ed8" stroke-width="2"/>` + txt(115 + 48 * Math.cos(a / 2), 109 - 46 * Math.sin(a / 2), `${g}°`)),
    stem: `Sudut yang besarnya ${g}° termasuk sudut ....`,
    ...pg({ text: name, v: name }, ['lancip', 'siku-siku', 'tumpul', 'lurus'].map(n => ({ text: n, v: n }))),
    explanation: `Sudut lancip kurang dari 90°, siku-siku tepat 90°, tumpul antara 90° dan 180°, dan lurus tepat 180°. Jadi ${g}° termasuk sudut ${name}.`,
  };
});
add('mat-sudut-2', 'sudut', 2, R => {
  const h = R.int(1, 11), r = Math.min(h * 30, 360 - h * 30), hand = (deg, len, w) => `<line x1="75" y1="75" x2="${Math.round(75 + len * Math.sin((deg * Math.PI) / 180))}" y2="${Math.round(75 - len * Math.cos((deg * Math.PI) / 180))}" stroke="#1d2329" stroke-width="${w}" stroke-linecap="round"/>`;
  return {
    params: { h }, figure: svg(150, 150, `Jam dinding`, `<circle cx="75" cy="75" r="70" fill="#fffdf7" stroke="#1d2329" stroke-width="3"/>` + [...Array(12).keys()].map(i => txt(75 + 57 * Math.sin(((i + 1) * Math.PI) / 6), 80 - 57 * Math.cos(((i + 1) * Math.PI) / 6), i + 1)).join('') + hand(h * 30, 30, 6) + hand(0, 44, 3)),
    stem: `Jam menunjukkan pukul ${String(h).padStart(2, '0')}.00. Besar sudut terkecil yang dibentuk kedua jarumnya adalah ....`,
    ...pg({ text: `${r}°`, v: r }, [360 - r, r + 30, r - 30, r / 2, r + 15].filter(v => v > 0 && v < 360).map(v => ({ text: `${num(v)}°`, v }))),
    explanation: `Jarak antarangka pada jam adalah 360° : 12 = 30°. Antara kedua jarum ada ${r / 30} jarak, jadi sudutnya ${r / 30} × 30° = ${r}°.`,
  };
});
add('mat-sudut-segitiga-2', 'sudut', 2, R => {
  const a = R.int(8, 16) * 5, b = R.int(7, 15) * 5, c = 180 - a - b; if (c < 30) throw new Error('too flat');
  const ta = Math.tan((a * Math.PI) / 180), tb = Math.tan((b * Math.PI) / 180), W = 190, x = (W * tb) / (ta + tb), h = x * ta, k = Math.min(1, 150 / h), P = [[14, 12 + h * k], [14 + W * k, 12 + h * k], [14 + x * k, 12]];
  return {
    params: { a, b }, figure: svg(Math.round(W * k + 30), Math.round(h * k + 24), 'Segitiga dengan dua sudut diketahui', poly(P) + txt(P[0][0] + 30, P[0][1] - 6, `${a}°`) + txt(P[1][0] - 30, P[1][1] - 6, `${b}°`) + txt(P[2][0], P[2][1] + 34, '?')),
    stem: 'Perhatikan segitiga berikut! Besar sudut yang bertanda ? adalah ....',
    ...pg({ text: `${c}°`, v: c }, [a + b, c + 10, c - 10, 90 - Math.min(a, b), c + 5].map(v => ({ text: `${v}°`, v }))),
    explanation: `Jumlah ketiga sudut segitiga adalah 180°. Jadi sudut itu 180° − ${a}° − ${b}° = ${c}°.`,
  };
});

// ── Penaksiran ukuran ───────────────────────────────────────────
add('mat-taksir-1', 'penaksiran', 1, R => {
  const to = R.pick([10, 100]), n = R.int(to === 10 ? 121 : 1210, to === 10 ? 989 : 8890), down = Math.floor(n / to) * to, rest = n - down, r = rest > to / 2 ? down + to : down;
  if (rest === 0 || Math.abs(rest - to / 2) < to / 10) throw new Error('too close to the middle');
  return {
    params: { n, to }, stem: `Panjang jalan di tepi pantai ${num(n)} m. Jika dibulatkan ke ${to === 10 ? 'puluhan' : 'ratusan'} terdekat, panjangnya kira-kira ... m.`,
    ...pg({ text: num(r), v: r }, [r === down ? down + to : down, r + 2 * to, r - 2 * to, r - 3 * to].map(v => ({ text: num(v), v }))),
    explanation: `${num(n)} terletak di antara ${num(down)} dan ${num(down + to)}. Bilangan yang paling dekat adalah ${num(r)}.`,
  };
});
add('mat-taksir-2', 'penaksiran', 2, R => {
  const near = () => R.int(2, 8) * 10 + R.pick([-3, -2, -1, 1, 2, 3]), a = near(), b = near(), ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10, r = ra * rb;
  return {
    params: { a, b }, stem: `Satu keranjang berisi ${a} ekor ikan. Ada ${b} keranjang. Dengan membulatkan setiap bilangan ke puluhan terdekat, taksiran banyak ikan seluruhnya adalah ... ekor.`,
    ...pg({ text: num(r), v: r }, [r / 10, ra * (rb + 10), ra * (rb - 10), (ra + 10) * rb, ra + rb].map(v => ({ text: num(v), v }))),
    explanation: `${a} dibulatkan menjadi ${ra} dan ${b} dibulatkan menjadi ${rb}. Taksirannya ${ra} × ${rb} = ${num(r)} ekor.`,
  };
});
// [benda, ukuran masuk akal, ukuran tidak masuk akal]
const TAKSIR = [
  ['Tinggi pintu rumah', '2 m', '20 m'], ['Berat sebutir telur ayam', '60 g', '6 kg'], ['Panjang sebuah pensil baru', '18 cm', '18 m'], ['Isi segelas air minum', '250 mL', '25 liter'],
  ['Tinggi badan siswa kelas 6', '145 cm', '45 cm'], ['Berat sekarung beras', '25 kg', '25 g'], ['Panjang sebuah bus', '12 m', '12 cm'], ['Isi satu ember air', '10 liter', '10 mL'], ['Berat seekor kucing dewasa', '4 kg', '40 kg'], ['Tebal sebuah buku tulis', '5 mm', '5 dm'],
];
add('mat-taksir-ukuran-1', 'penaksiran', 1, R => {
  const picked = R.shuffle(TAKSIR).slice(0, 4), statements = picked.map(([what, yes, no]) => { const ok = R.int(0, 1) === 1; return { text: `${what} kira-kira ${ok ? yes : no}.`, answer: ok ? 'Masuk akal' : 'Tidak masuk akal' }; });
  return { params: {}, stem: 'Tentukan apakah taksiran ukuran berikut masuk akal!', ...kategori(['Masuk akal', 'Tidak masuk akal'], statements), explanation: `Ukuran yang masuk akal: ${picked.map(([w, yes]) => `${w.toLowerCase()} kira-kira ${yes}`).join('; ')}.` };
});

// ── Penyajian dan membaca data ──────────────────────────────────
const hasil = (R, step, lo, hi) => { const v = R.shuffle([...Array(hi - lo + 1).keys()].map(i => i + lo)).slice(0, 5); return HARI.map((d, i) => [d, v[i] * step]); }; // five different values
add('mat-data-1', 'data', 1, R => {
  const step = R.pick([2, 5, 10]), data = hasil(R, step, 1, 8), ask = R.pick(['nilai', 'terbanyak', 'tersedikit']), [day, val] = R.pick(data);
  const sorted = [...data].sort((x, y) => x[1] - y[1]), best = ask === 'terbanyak' ? sorted[4] : sorted[0];
  return {
    params: { data, ask, day }, figure: bars(data, step),
    stem: ask === 'nilai' ? `Diagram berikut menunjukkan banyak ikan (ekor) yang ditangkap Pak Budi. Banyak ikan pada hari ${day} adalah ... ekor.` : `Diagram berikut menunjukkan banyak ikan (ekor) yang ditangkap Pak Budi. Ikan ${ask} ditangkap pada hari ....`,
    ...(ask === 'nilai' ? pg({ text: num(val), v: val }, R.shuffle(data).map(([, v]) => ({ text: num(v), v }))) : pg({ text: best[0], v: best[0] }, R.shuffle(data).map(([d]) => ({ text: d, v: d })))),
    explanation: ask === 'nilai' ? `Puncak batang hari ${day} sejajar dengan angka ${val}. Jadi banyaknya ${val} ekor.` : `Batang yang paling ${ask === 'terbanyak' ? 'tinggi' : 'rendah'} adalah hari ${best[0]}, yaitu ${best[1]} ekor.`,
  };
});
add('mat-data-2', 'data', 2, R => {
  const k = R.pick([2, 4, 5, 10]), data = hasil(R, k, 1, 7).slice(0, 4), fish = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" fill="#f2a65a" stroke="#1d2329"/><path d="M${x + 9} ${y} l8 -6 v12 z" fill="#f2a65a" stroke="#1d2329"/>`;
  const off = (v, ok) => (ok ? v : v + R.pick([-k, k])), statements = [];
  const [a, b, c, d] = R.shuffle(data), ok = R.shuffle([true, true, false, false]);
  const say = (text, right) => statements.push({ text, answer: right ? 'Benar' : 'Salah' });
  say(`Pada hari ${a[0]} ditangkap ${num(off(a[1], ok[0]))} ekor ikan.`, ok[0]);
  say(`Jumlah ikan pada hari ${a[0]} dan ${b[0]} adalah ${num(off(a[1] + b[1], ok[1]))} ekor.`, ok[1]);
  const [hi, lo] = c[1] > d[1] ? [c, d] : [d, c];
  say(`Selisih ikan pada hari ${hi[0]} dan ${lo[0]} adalah ${num(off(hi[1] - lo[1], ok[2]))} ekor.`, ok[2]);
  const total = data.reduce((s, x) => s + x[1], 0);
  say(`Jumlah ikan selama empat hari adalah ${num(off(total, ok[3]))} ekor.`, ok[3]);
  return {
    params: { data }, figure: svg(300, 142, `Piktogram hasil tangkapan ikan, satu gambar mewakili ${k} ekor`, data.map(([day, v], i) => txt(8, 24 + i * 28, day, 'start') + [...Array(v / k).keys()].map(j => fish(84 + j * 31, 19 + i * 28)).join('') + `<line x1="4" y1="${33 + i * 28}" x2="296" y2="${33 + i * 28}" stroke="#c9ced6"/>`).join('') + fish(20, 130) + txt(44, 135, `= ${k} ekor ikan`, 'start')),
    stem: 'Perhatikan piktogram hasil tangkapan ikan berikut! Tentukan benar atau salah setiap pernyataan!', ...kategori(BS, statements),
    explanation: `Satu gambar mewakili ${k} ekor. ${data.map(([day, v]) => `${day}: ${v / k} × ${k} = ${v}`).join('; ')}. Jumlahnya ${total} ekor.`,
  };
});
add('mat-data-3', 'data', 3, R => {
  const step = R.pick([2, 5, 10]), data = hasil(R, step, 2, 8), total = data.reduce((s, x) => s + x[1], 0), i = R.int(0, 4), [day, x] = data[i], [day2, y] = R.pick(data.filter((_, j) => j !== i)), r = Math.abs(x - y), rest = total - x;
  return {
    params: { shown: data.map((d, j) => (j === i ? [d[0], null] : d)), total, day2 }, figure: bars(data.map((d, j) => (j === i ? [d[0], null] : d)), step),
    stem: `Jumlah ikan yang ditangkap selama lima hari adalah ${num(total)} ekor. Batang hari ${day} pada diagram berikut belum digambar. Selisih banyak ikan pada hari ${day} dan hari ${day2} adalah ... ekor.`,
    ...pg({ text: num(r), v: r }, [x, y, x + y, r + step, r + 2 * step].map(v => ({ text: num(v), v }))),
    explanation: `Jumlah empat hari yang terlihat: ${rest} ekor. Hari ${day}: ${num(total)} − ${rest} = ${x} ekor. Selisihnya dengan hari ${day2} (${y} ekor) adalah ${r} ekor.`,
  };
});

export const TEMPLATES = T.map(({ gen, ...meta }) => ({ ...meta, topicKey: `matematika/${meta.topic}` }));

// One fresh question from a template. Retries when the random numbers can't make a clean question.
export function generate(tplId, rng = Math.random) {
  const t = T.find(x => x.id === tplId);
  for (let i = 0; i < 50; i++) {
    try { return { id: t.id, subject: t.subject, element: t.element, topic: t.topic, level: t.level, ...t.gen(rand(rng)) }; }
    catch { /* try new numbers */ }
  }
  throw new Error(`template ${tplId} could not generate a question`);
}

export const TOPIC_NAMES = {
  pecahan_senilai: 'Pecahan senilai', banding_pecahan: 'Membandingkan pecahan', bentuk_pecahan: 'Pecahan, desimal, persen',
  operasi_cacah: 'Operasi bilangan cacah', operasi_pecahan: 'Operasi pecahan', kpk_fpb: 'Kelipatan, faktor, KPK, FPB',
  konversi_panjang: 'Satuan panjang', konversi_berat: 'Satuan berat', konversi_waktu: 'Satuan waktu',
  konversi_volume: 'Satuan volume', bangun_datar: 'Bangun datar', bangun_ruang: 'Bangun ruang', kecepatan: 'Kecepatan', keliling_luas: 'Keliling dan luas',
  volume_ruang: 'Volume bangun ruang', sudut: 'Sudut', penaksiran: 'Penaksiran ukuran', data: 'Penyajian dan membaca data',
};
