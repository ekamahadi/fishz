// Automatic checks for a draft question batch (PLAN.md §3, pipeline steps 1–5).
// Usage:
//   node tools/validate.mjs content/drafts/<batch>.json          → writes <batch>.report.json, exit 1 on errors
//   node tools/validate.mjs content/drafts/<batch>.json --blind  → writes <batch>.blind.json (no keys) for the re-solve
// If <batch>.resolve.json exists (answers from a fresh Claude pass), every key is compared to it.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Sub-skills from Perkaban BSKAP 047/H/AN/2025, Bahasa Indonesia SD/MI.
export const TOPICS = {
  pemahaman_tekstual: ['kosakata', 'identifikasi_objek', 'ikhtisar', 'informasi_tersurat'],
  pemahaman_inferensial: ['ide_pokok', 'amanat', 'tokoh', 'peristiwa', 'nilai', 'perubahan', 'ungkapan'],
  evaluasi_apresiasi: ['relevansi', 'kesesuaian', 'respons_emosional'],
};
const LEVEL = { pemahaman_tekstual: 1, pemahaman_inferensial: 2, evaluasi_apresiasi: 3 };
// IPAS: chapter → sections. The first four chapters are his kelas VI school book; the rest, and the matching names there,
// follow the IPAS list in his TKA practice book.
export const IPAS_TOPICS = {
  budaya: ['keragaman_budaya', 'kearifan_lokal', 'melestarikan_budaya', 'kearifan_lokal_globalisasi'],
  energi: ['hemat_energi', 'energi_alternatif', 'mitigasi_perubahan_iklim'],
  ekonomi: ['keragaman_ekonomi', 'tahapan_kegiatan_ekonomi', 'ekonomi_kreatif'],
  alam_semesta: ['alam_semesta', 'tata_surya', 'bumi_dan_pergerakannya', 'posisi_bumi_bulan_matahari'],
  tubuh_manusia: ['sistem_organ', 'kesehatan_tubuh'],
  ekosistem: ['biotik_abiotik', 'keseimbangan_ekosistem'],
  gelombang: ['bunyi', 'cahaya'],
  geografi: ['letak_geografis_indonesia', 'membaca_peta'],
  sejarah: ['perjuangan_pahlawan'],
};
const TYPES = ['teks_informasi', 'teks_fiksi', 'puisi', 'kartu_ipas']; // kartu_ipas: a short IPAS reading card
// ponytail: tiny blocklist; the parent's review is the real age-appropriateness gate.
const BLOCK = /\b(bunuh|membunuh|darah|pistol|senjata api|rokok|bir|judi|narkoba|mabuk)\b/i;
const ALL_OF_ABOVE = /semua (jawaban )?(di atas )?benar|semua di atas/i;

const norm = s => s.replace(/\s+/g, ' ').trim().toLowerCase();
export const words = s => s.split(/\s+/).filter(w => /[\p{L}\d]/u.test(w));
const sentences = s => s.split(/(?<=[.!?][”’"]?)\s+/).map(x => x.trim()).filter(Boolean);
const shingles = s => { const w = words(norm(s)); const set = new Set(); for (let i = 0; i + 2 < w.length; i++) set.add(w.slice(i, i + 3).join(' ')); return set; };
const jaccard = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };

export const keyOf = it => it.format === 'pgk_kategori' ? it.statements.map(s => s.answer) : [...it.answer].sort();

export function check(batch, existing = [], resolve = null) {
  const r = { stimuli: {}, items: {}, errors: 0, warnings: 0 };
  const add = (bucket, id, kind, msg) => { (r[bucket][id] ??= { errors: [], warnings: [] })[kind].push(msg); r[kind]++; };
  const stim = new Map();

  for (const s of batch.stimuli) {
    const E = m => add('stimuli', s.id, 'errors', m), W = m => add('stimuli', s.id, 'warnings', m);
    if (stim.has(s.id)) E('duplicate id');
    stim.set(s.id, s);
    if (!TYPES.includes(s.type)) E(`type must be one of ${TYPES.join(', ')}`);
    if (!s.title || !s.body) { E('title and body are required'); continue; }
    if (s.type !== 'puisi') {
      const wc = words(s.body).length, [lo, hi] = s.type === 'kartu_ipas' ? [40, 80] : [150, 200];
      if (wc < lo || wc > hi) E(`${wc} words (must be ${lo}–${hi})`);
      const long = sentences(s.body).filter(x => words(x).length > 7);
      if (long.some(x => words(x).length > 12)) E('a sentence has more than 12 words');
      if (long.length) W(`${long.length} sentence(s) over 7 words, e.g. "${long[0]}"`);
    }
    if (BLOCK.test(s.body)) E('blocked word in passage');
    const sh = shingles(s.body);
    for (const o of [...existing, ...batch.stimuli.filter(x => x !== s)])
      if (o.id !== s.id && jaccard(sh, shingles(o.body)) > 0.5) E(`too similar to ${o.id}`);
  }

  const seen = new Set();
  for (const it of batch.items) {
    const E = m => add('items', it.id, 'errors', m), W = m => add('items', it.id, 'warnings', m);
    if (seen.has(it.id)) E('duplicate id');
    seen.add(it.id);
    const s = stim.get(it.stimulus_id);
    if (!s) E(`unknown stimulus ${it.stimulus_id}`);
    if (it.subject === 'ipas') {
      if (!(it.element in IPAS_TOPICS)) E(`unknown IPAS chapter ${it.element}`);
      else if (!IPAS_TOPICS[it.element].includes(it.topic)) E(`topic ${it.topic} not in ${it.element}`);
      if (![1, 2, 3].includes(it.level)) E('level must be 1–3');
      if (s && s.type !== 'kartu_ipas') E('IPAS items belong to an IPAS card');
    } else if (!(it.element in LEVEL)) E(`unknown element ${it.element}`);
    else {
      if (!TOPICS[it.element].includes(it.topic)) E(`topic ${it.topic} not in ${it.element}`);
      if (it.level !== LEVEL[it.element]) E(`level must be ${LEVEL[it.element]} for ${it.element}`);
    }
    if (![1, 2, 3].includes(it.difficulty)) E('difficulty must be 1–3');
    if (!it.stem || !it.explanation) E('stem and explanation are required');
    // Options are shuffled in the game, so a letter like "Pilihan C" would point at the wrong option.
    if (/\b(Pilihan|Kalimat|Opsi|Jawaban) [A-E]\b/.test(it.explanation ?? '')) E('explanation refers to an option letter; quote the option text instead');

    const texts = [it.stem];
    if (it.format === 'pg' || it.format === 'pgk_mcma') {
      const [min, max, kmin, kmax] = it.format === 'pg' ? [4, 4, 1, 1] : [4, 5, 2, 3];
      const opts = it.options ?? [], ids = opts.map(o => o.id), ans = it.answer ?? [];
      if (opts.length < min || opts.length > max) E(`${it.format} needs ${min}–${max} options`);
      if (ans.length < kmin || ans.length > kmax) E(`${it.format} needs ${kmin}–${kmax} correct answers`);
      if (new Set(ids).size !== ids.length) E('duplicate option ids');
      if (new Set(opts.map(o => norm(o.text))).size !== opts.length) E('two options have the same text');
      if (ans.some(a => !ids.includes(a))) E('answer is not one of the option ids');
      if (opts.some(o => ALL_OF_ABOVE.test(o.text))) E('"semua benar" style option');
      texts.push(...opts.map(o => o.text));
    } else if (it.format === 'pgk_kategori') {
      const st = it.statements ?? [];
      if (it.labels?.length !== 2) E('kategori needs exactly 2 labels');
      if (st.length < 3 || st.length > 5) E('kategori needs 3–5 statements');
      if (st.some(x => !it.labels?.includes(x.answer))) E('statement answer is not one of the labels');
      if (new Set(st.map(x => x.answer)).size < 2) W('all statements have the same answer');
      texts.push(...st.map(x => x.text));
    } else E(`unknown format ${it.format}`);

    // Level-1 reading questions (and level-1 IPAS questions) must be answerable from a quote in the text.
    if ((it.element === 'pemahaman_tekstual' || (it.subject === 'ipas' && it.level === 1)) && !it.evidence) E('level-1 items need an evidence quote');
    if (it.evidence && s && !norm(s.body).includes(norm(it.evidence))) E('evidence quote is not word-for-word in the passage');
    if (texts.some(t => BLOCK.test(t))) E('blocked word in item');

    if (resolve) {
      const got = resolve[it.id];
      if (!got) W('no independent answer for this item');
      else {
        const mine = keyOf(it), theirs = it.format === 'pgk_kategori' ? got : [...got].sort();
        if (mine.join('|') !== theirs.join('|')) E(`independent re-solve disagrees: key ${mine.join(', ')} vs re-solve ${theirs.join(', ')}`);
      }
    }
  }
  return r;
}

export function blind(batch) {
  return {
    stimuli: batch.stimuli.map(({ id, type, title, body }) => ({ id, type, title, body })),
    items: batch.items.map(({ id, stimulus_id, format, stem, options, labels, statements }) =>
      ({ id, stimulus_id, format, stem, options, labels, statements: statements?.map(s => s.text) })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  const batch = JSON.parse(readFileSync(file, 'utf8'));
  const out = ext => file.replace(/\.json$/, `.${ext}.json`);
  if (process.argv.includes('--blind')) {
    writeFileSync(out('blind'), JSON.stringify(blind(batch), null, 1));
    console.log(`wrote ${out('blind')}`);
    process.exit(0);
  }
  const ids = new Set(batch.stimuli.map(s => s.id));
  const dir = 'docs/content/packs';
  const existing = existsSync(dir)
    ? readdirSync(dir).filter(f => f.endsWith('.json')).flatMap(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')).stimuli).filter(s => !ids.has(s.id))
    : [];
  const resolve = existsSync(out('resolve')) ? JSON.parse(readFileSync(out('resolve'), 'utf8')) : null;
  const r = check(batch, existing, resolve);
  writeFileSync(out('report'), JSON.stringify(r, null, 1));
  for (const [bucket, entries] of Object.entries({ stimuli: r.stimuli, items: r.items }))
    for (const [id, { errors, warnings }] of Object.entries(entries)) {
      for (const m of errors) console.log(`ERROR ${bucket} ${id}: ${m}`);
      for (const m of warnings) console.log(`warn  ${bucket} ${id}: ${m}`);
    }
  console.log(`${batch.stimuli.length} passages, ${batch.items.length} items → ${r.errors} errors, ${r.warnings} warnings${resolve ? '' : ' (no re-solve yet)'}`);
  process.exit(r.errors ? 1 : 0);
}
