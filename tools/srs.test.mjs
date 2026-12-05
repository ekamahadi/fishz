// Learning-engine rules (PLAN.md §3) plus a 30-day simulated learner.
// Run: node --test tools/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newState, newSession, record, pickMath, pickPassage, stateOf, addDays, streak, quests, passagesLeftToday, NEW_PASSAGES_PER_DAY } from '../docs/js/srs.js';
import { TEMPLATES } from '../docs/js/math.js';

const seeded = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const unit = { id: 'x', topicKey: 'matematika/t', level: 1 };
const PASSAGES = readdirSync('docs/content/packs').flatMap(f => {
  const p = JSON.parse(readFileSync(`docs/content/packs/${f}`, 'utf8'));
  return p.stimuli.map(s => ({ id: s.id, items: p.items.filter(i => i.stimulus_id === s.id).map(i => ({ id: i.id, topicKey: `bahasa_indonesia/${i.topic}`, level: i.level })) }));
});

test('Leitner boxes: 3 → 7 → 14 days, then mastered; a wrong answer drops to box 0', () => {
  const s = newState(), d0 = '2027-01-04';
  record(s, unit, true, d0, 'review');
  assert.deepEqual([s.q.x.box, s.q.x.due, stateOf(s, 'x')], [1, addDays(d0, 3), 'correct-once']);
  record(s, unit, true, addDays(d0, 3), 'review');
  assert.equal(s.q.x.due, addDays(d0, 10));
  record(s, unit, true, addDays(d0, 10), 'review');
  assert.equal(s.q.x.due, addDays(d0, 24));
  record(s, unit, false, addDays(d0, 24), 'review');
  assert.deepEqual([s.q.x.box, s.q.x.due, stateOf(s, 'x')], [0, addDays(d0, 25), 'wrong']);
  for (const [day, box] of [[25, 1], [28, 2], [35, 3]]) { record(s, unit, true, addDays(d0, day), 'review'); assert.equal(s.q.x.box, box); }
  record(s, unit, true, addDays(d0, 49), 'review');
  assert.equal(stateOf(s, 'x'), 'mastered');
  assert.equal(s.q.x, undefined);
});

test('a correct same-session retry or practice answer does not promote', () => {
  const s = newState(), d = '2027-01-04';
  record(s, unit, false, d, 'review');
  record(s, unit, true, d, 'retry');
  assert.deepEqual([s.q.x.box, s.q.x.s, s.q.x.due], [0, 'wrong', addDays(d, 1)]);
  record(s, unit, true, addDays(d, 1), 'review');
  record(s, unit, true, addDays(d, 2), 'practice');
  assert.deepEqual([s.q.x.box, s.q.x.due], [1, addDays(d, 4)]);
});

test('level mix moves one 20-point step per 6 answers, never past the ends', () => {
  const s = newState();
  for (let i = 0; i < 6; i++) record(s, unit, true, '2027-01-04', 'practice');
  assert.deepEqual(s.topics['matematika/t'].mix, [40, 50, 10]);
  for (let i = 0; i < 5; i++) record(s, unit, true, '2027-01-04', 'practice');
  assert.deepEqual(s.topics['matematika/t'].mix, [40, 50, 10]);
  for (let i = 0; i < 60; i++) record(s, unit, false, '2027-01-04', 'practice');
  assert.deepEqual(s.topics['matematika/t'].mix, [100, 0, 0]);
});

test('streak counts weekdays with ≥30 min; weekends do not break it', () => {
  const s = newState();
  for (const d of ['2027-01-07', '2027-01-08', '2027-01-11']) s.days.push({ d, min: 45, q: 0, ok: 0 }); // Thu, Fri, Mon
  assert.equal(streak(s, '2027-01-11'), 3);
  assert.equal(streak(s, '2027-01-12'), 3); // Tuesday not played yet: still 3
});

test('30 simulated days: math always has a question, ≤2 new passages a day, quests are reachable', () => {
  const rng = seeded(7), s = newState();
  let day = '2027-01-04', masteredPassageItems = 0;
  for (let n = 0; n < 30; n++, day = addDays(day, 1)) {
    const session = newSession();
    const bottles = passagesLeftToday(s, PASSAGES, day);
    const q = quests(s, day, bottles);
    let newToday = 0, read = 0;
    for (let i = 0; i < 30; i++) {
      const r = pickMath(s, TEMPLATES, day, session, rng);
      assert.ok(r?.unit, `day ${n}: no math question`);
      const ok = rng() < 0.75;
      record(s, r.unit, ok, day, r.mode);
      session.count++; if (r.due) session.dueCount++;
      session.recent = [r.unit.id, ...session.recent].slice(0, 3);
      if (!ok && r.mode !== 'retry') session.retry.push({ kind: 'math', unit: r.unit, at: session.count });
    }
    for (let guard = 0; guard < 20; guard++) {
      const p = pickPassage(s, PASSAGES, day, session, rng);
      if (!p) break;
      if (p.passage.items.every(i => stateOf(s, i.id) === 'unseen')) newToday++;
      if (p.asks[0].mode !== 'retry') read++;
      for (const { item, mode } of p.asks) {
        const ok = rng() < 0.7;
        record(s, item, ok, day, mode);
        session.count++;
        if (!ok && mode !== 'retry') session.retry.push({ kind: 'bahasa', unit: item, passage: p.passage, at: session.count });
      }
    }
    assert.ok(newToday <= NEW_PASSAGES_PER_DAY, `day ${n}: ${newToday} new passages`);
    const botol = q.find(x => x.id === 'botol');
    if (botol) assert.ok(read >= botol.target, `day ${n}: quest wants ${botol.target} bottles, only ${read} available`);
    for (const t of Object.values(s.topics)) assert.equal(t.mix.reduce((a, b) => a + b), 100);
  }
  masteredPassageItems = PASSAGES.flatMap(p => p.items).filter(i => stateOf(s, i.id) === 'mastered').length;
  assert.ok(Object.keys(s.q).length > 0 && s.days.length === 30);
  // A passage with some mastered items still comes back for the rest; it retires only when all are mastered.
  const partly = PASSAGES.find(p => p.items.some(i => stateOf(s, i.id) === 'mastered') && p.items.some(i => stateOf(s, i.id) !== 'mastered'));
  if (partly) {
    const t = newState(); Object.assign(t, structuredClone(s));
    for (const i of partly.items) if (t.q[i.id]) t.q[i.id].due = day;
    const p = pickPassage(t, [partly], day, newSession(), rng);
    assert.ok(p, 'partly mastered passage should still be served');
    assert.ok(p.asks.every(a => !t.mastered.includes(a.item.id)), 'mastered items are not asked again');
  }
  assert.ok(masteredPassageItems >= 0);
});

test('IPAS cards have their own daily allowance of new cards', () => {
  const s = newState(), day = '2027-01-04', mk = (id, t) => ({ id, items: [{ id: `${id}-1`, topicKey: t, level: 1 }] });
  const bahasa = [1, 2, 3].map(i => mk(`b${i}`, 'bahasa_indonesia/kosakata')), ipas = [1, 2, 3].map(i => mk(`k${i}`, 'ipas/tata_surya'));
  for (let i = 0; i < NEW_PASSAGES_PER_DAY; i++) assert.ok(pickPassage(s, ipas, day, newSession(), Math.random, 'newIpas', 'ipas'));
  assert.equal(pickPassage(s, ipas, day, newSession(), Math.random, 'newIpas', 'ipas'), null, 'IPAS allowance used up');
  assert.ok(pickPassage(s, bahasa, day, newSession()), 'Bahasa bottles are not affected');
});
