// Run: node --test tools/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { saveDecisions } from './serve.mjs';

test('review choices are stored in the form publish.mjs reads, and only for a real batch', () => {
  const dir = mkdtempSync(join(tmpdir(), 'review-'));
  writeFileSync(join(dir, 'bi-2026-w01.json'), '{}');
  const n = saveDecisions('bi-2026-w01', { 'st-bi-0001': { status: 'approved', extra: 1 }, 'st-bi-0002': { status: 'revise', note: 'soal 3' }, 'st-bi-0003': { note: 'belum yakin' } }, dir);
  assert.equal(n, 2, 'a note alone is not a decision');
  const saved = JSON.parse(readFileSync(join(dir, 'decisions-bi-2026-w01.json'), 'utf8'));
  assert.deepEqual(saved.decisions, { 'st-bi-0001': { status: 'approved' }, 'st-bi-0002': { status: 'revise', note: 'soal 3' }, 'st-bi-0003': { note: 'belum yakin' } });
  assert.match(saved.decided, /^\d{4}-\d\d-\d\d$/);
  assert.throws(() => saveDecisions('../../etc/x', {}, dir));
  assert.throws(() => saveDecisions('bi-2026-w99', {}, dir), /unknown batch/);
  assert.throws(() => saveDecisions('bi-2026-w01', { 'st-bi-0001': { status: 'maybe' } }, dir));
  assert.deepEqual(readdirSync(dir).sort(), ['bi-2026-w01.json', 'decisions-bi-2026-w01.json']);
});
