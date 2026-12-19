// Checks the species table: run with `node --test tools/*.test.mjs`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, LOOKS, TIER_NAMES, pickSpecies, pixels } from '../docs/js/species.js';

test('species table: hundreds of entries, unique ids, valid rows', () => {
  assert.ok(SPECIES.length >= 200, `only ${SPECIES.length} species`);
  assert.equal(new Set(SPECIES.map(s => s.id)).size, SPECIES.length, 'duplicate id (two names make the same id?)');
  for (const s of SPECIES) {
    assert.ok([1, 2, 3].includes(s.tier), `${s.id}: tier ${s.tier}`);
    assert.ok(LOOKS[s.look], `${s.id}: unknown look ${s.look}`);
    assert.match(s.colour, /^#[0-9a-f]{6}$/, `${s.id}: colour`);
    assert.ok(!s.accent || /^#[0-9a-f]{6}$/.test(s.accent), `${s.id}: accent`);
    assert.ok(['', 'garis', 'totol', 'belang'].includes(s.pattern), `${s.id}: pattern ${s.pattern}`);
  }
  for (const t of [1, 2, 3]) assert.ok(SPECIES.some(s => s.tier === t), `no ${TIER_NAMES[t]} species`);
});

test('old saves still count: the first nine fish keep their old ids', () => {
  const OLD = ['pecahan_senilai', 'banding_pecahan', 'bentuk_pecahan', 'operasi_cacah', 'operasi_pecahan', 'kpk_fpb', 'konversi_panjang', 'konversi_berat', 'konversi_waktu'];
  for (const topic of OLD) assert.ok(SPECIES.some(s => s.id === topic), `missing old fish ${topic}`);
});

test('rarity follows difficulty', () => {
  let rare = 0;
  for (let i = 0; i < 2000; i++) {
    assert.equal(pickSpecies(1).tier, 1);
    assert.equal(pickSpecies(3).tier, 3);
    const t = pickSpecies(2).tier;
    assert.ok(t === 2 || t === 3);
    if (t === 3) rare++;
  }
  assert.ok(rare > 100 && rare < 320, `level 2 gave Sangat langka ${rare}/2000 times, expected about 10%`);
});

test('every species draws a visible shape inside its outline', () => {
  for (const s of SPECIES) {
    const rows = pixels(s);
    assert.equal(rows.length, 14);
    assert.ok(rows.every(r => r.length === 24));
    const filled = rows.join('').replace(/[.o]/g, '').length;
    assert.ok(filled >= 25, `${s.id}: only ${filled} pixels`);
    const edge = rows[0] + rows[13] + rows.map(r => r[0] + r[23]).join('');
    assert.ok(/^[.o]*$/.test(edge), `${s.id}: shape touches the edge, so its outline is cut off`);
  }
});
