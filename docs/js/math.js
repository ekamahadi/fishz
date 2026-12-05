// Math question templates (PLAN.md §3). The code computes every answer key, so keys are correct by
// construction; tools/math.test.mjs re-checks each template with an independent calculation.
// MVP scope: Bilangan (all 6 sub-topics) + Pengukuran conversions, levels 1–2 only.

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
const add = (id, topic, level, gen) => T.push({ id, subject: 'matematika', element: topic.startsWith('konversi') ? 'geometri_pengukuran' : 'bilangan', topic, level, gen });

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
};
