// Run: node --test tools/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { check } from './validate.mjs';

const body = Array(40).fill('Ikan kecil berenang cepat.').join(' '); // 160 words, 4-word sentences
const good = () => ({
  stimuli: [{ id: 's1', type: 'teks_informasi', title: 'Ikan', body }],
  items: [
    { id: 'i1', stimulus_id: 's1', element: 'pemahaman_tekstual', topic: 'informasi_tersurat', level: 1, difficulty: 1,
      format: 'pg', stem: 'Bagaimana ikan berenang?', explanation: 'Lihat teks.', evidence: 'Ikan kecil berenang cepat.',
      options: [{ id: 'a', text: 'cepat' }, { id: 'b', text: 'lambat' }, { id: 'c', text: 'mundur' }, { id: 'd', text: 'diam' }], answer: ['a'] },
    { id: 'i2', stimulus_id: 's1', element: 'pemahaman_inferensial', topic: 'ide_pokok', level: 2, difficulty: 2,
      format: 'pgk_kategori', stem: 'Benar atau salah?', explanation: 'Lihat teks.', labels: ['Benar', 'Salah'],
      statements: [{ text: 'Ikan berenang.', answer: 'Benar' }, { text: 'Ikan terbang.', answer: 'Salah' }, { text: 'Ikan kecil.', answer: 'Benar' }] },
  ],
});

test('a valid batch passes and each broken rule is caught', () => {
  assert.equal(check(good()).errors, 0);

  const errs = mutate => { const b = good(); mutate(b); return check(b).errors; };
  assert.ok(errs(b => { b.items[0].answer = ['a', 'b']; }), 'pg with two keys');
  assert.ok(errs(b => { b.items[0].evidence = 'Ikan besar terbang.'; }), 'evidence not in passage');
  assert.ok(errs(b => { b.items[1].statements[0].answer = 'Mungkin'; }), 'kategori answer not a label');
  assert.ok(errs(b => { b.stimuli[0].body = 'Terlalu pendek.'; }), 'passage under 150 words');
  assert.ok(errs(b => { b.items[1].level = 3; }), 'level does not match element');

  assert.equal(check(good(), [], { i1: ['a'], i2: ['Benar', 'Salah', 'Benar'] }).errors, 0);
  assert.equal(check(good(), [], { i1: ['b'], i2: ['Benar', 'Salah', 'Benar'] }).errors, 1, 're-solve mismatch');
});

test('IPAS cards: 40–80 words, topics from his book, level-1 items quote the card', () => {
  const card = Array(12).fill('Matahari adalah sebuah bintang.').join(' '); // 48 words
  const ipas = () => ({
    stimuli: [{ id: 'k1', type: 'kartu_ipas', title: 'Matahari', body: card }],
    items: [{ id: 'k1-1', stimulus_id: 'k1', subject: 'ipas', element: 'alam_semesta', topic: 'tata_surya', level: 1, difficulty: 1,
      format: 'pg', stem: 'Matahari adalah ....', explanation: 'Lihat kartu.', evidence: 'Matahari adalah sebuah bintang.',
      options: [{ id: 'a', text: 'bintang' }, { id: 'b', text: 'planet' }, { id: 'c', text: 'satelit' }, { id: 'd', text: 'komet' }], answer: ['a'] }],
  });
  assert.equal(check(ipas()).errors, 0);
  const errs = mutate => { const b = ipas(); mutate(b); return check(b).errors; };
  assert.ok(errs(b => { b.stimuli[0].body = body; }), 'card over 80 words');
  assert.ok(errs(b => { b.items[0].topic = 'fotosintesis'; }), 'topic not in his book');
  assert.ok(errs(b => { delete b.items[0].evidence; }), 'level-1 item without a quote');
  assert.equal(errs(b => { delete b.items[0].evidence; b.items[0].level = 3; }), 0, 'level-3 reasoning needs no quote');
});
