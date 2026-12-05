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
