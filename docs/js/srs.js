// Learning engine (PLAN.md §2–3): Leitner spaced repetition, adaptive level mix, what to ask next.
// Pure: no DOM, no storage. `today` is always passed in as a LOCAL 'YYYY-MM-DD' date.

export const INTERVAL = { 1: 3, 2: 7, 3: 14 }; // box → days until the next review
export const NEW_PASSAGES_PER_DAY = 2;
export const RETRY_GAP = 8; // a wrong item comes back after at least this many other answers

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return localDate(new Date(y, m - 1, d + n)); };

export const newState = () => ({
  v: 1,
  q: {},            // id → { s: 'wrong'|'correct-once', box, due, n, ok, last }
  mastered: [],     // retired ids
  topics: {},       // 'subject/topic' → { recent: [0|1…], mix: [L1, L2, L3], n, ok }
  newPassages: { d: '', n: 0 },
  newIpas: { d: '', n: 0 },     // IPAS cards have their own daily allowance of new ones
  player: { coins: 0, rod: 1, bag: [], book: {}, maps: 0, chest: null, owned: [], outfit: { hat: 'caping-bambu', shirt: 'kaos-biru' } },
  quest: { d: '', prog: {}, paid: false },
  days: [],         // { d, min, q, ok }
  flags: [],        // ids the child reported as wrong; never asked again
});

// The four states the parent sees: unseen / wrong / correct-once / mastered.
export const stateOf = (state, id) => state.mastered.includes(id) ? 'mastered' : state.q[id]?.s ?? 'unseen';

export const dayEntry = (state, today) => {
  let e = state.days.find(x => x.d === today);
  if (!e) state.days.push(e = { d: today, min: 0, q: 0, ok: 0 });
  return e;
};

// mode: 'review' (unseen or due), 'retry' (same-session retry of a wrong answer), 'practice' (not due yet).
// Only a correct 'review' answer moves an item up a box (PLAN.md §3). Any wrong answer drops it to box 0.
export function record(state, unit, correct, today, mode) {
  const e = state.q[unit.id] ?? { s: 'unseen', box: 0, due: today, n: 0, ok: 0 };
  e.n++; if (correct) e.ok++; e.last = today;
  if (!correct) Object.assign(e, { s: 'wrong', box: 0, due: addDays(today, 1) });
  else if (mode === 'review') {
    if (e.box >= 3) { delete state.q[unit.id]; if (!state.mastered.includes(unit.id)) state.mastered.push(unit.id); adapt(state, unit.topicKey, true); count(state, today, true); return; }
    e.box++; e.s = 'correct-once'; e.due = addDays(today, INTERVAL[e.box]);
  }
  if (!state.mastered.includes(unit.id)) state.q[unit.id] = e;
  adapt(state, unit.topicKey, correct);
  count(state, today, correct);
}
const count = (state, today, correct) => { const d = dayEntry(state, today); d.q++; if (correct) d.ok++; };

// Every 6 answers in a topic: ≥5 right → 20 points toward harder levels; ≤3 right → 20 toward easier.
// The window is cleared after each check so the mix moves at most one step per 6 answers.
export function adapt(state, key, correct) {
  const t = state.topics[key] ??= { recent: [], mix: [60, 30, 10], n: 0, ok: 0 };
  t.n++; if (correct) t.ok++;
  t.recent.push(correct ? 1 : 0);
  if (t.recent.length < 6) return;
  const right = t.recent.reduce((a, b) => a + b, 0);
  const m = t.mix;
  // Move up to 20 points one level up (from the lowest level that still has weight) or one level down.
  if (right >= 5) { const i = m[0] > 0 ? 0 : 1; const x = Math.min(20, m[i]); m[i] -= x; m[i + 1] += x; }
  else if (right <= 3) { const i = m[2] > 0 ? 2 : 1; const x = Math.min(20, m[i]); m[i] -= x; m[i - 1] += x; }
  t.recent = [];
}

const mixOf = (state, key) => state.topics[key]?.mix ?? [60, 30, 10];
function chooseLevel(mix, rng) { let r = rng() * 100; for (let i = 0; i < 3; i++) if ((r -= mix[i]) < 0) return i + 1; return 1; }
// Laplace-smoothed accuracy, so an untried topic counts as 50%.
const acc = (state, key) => { const t = state.topics[key]; return ((t?.ok ?? 0) + 1) / ((t?.n ?? 0) + 2); };

// From `units`, pick a topic — half the time one of the two weakest, otherwise any, so weak topics get
// extra practice without crowding out the rest — then a level from that topic's mix.
function pickWeak(state, units, rng) {
  if (!units.length) return null;
  const keys = [...new Set(units.map(u => u.topicKey))].sort((a, b) => acc(state, a) - acc(state, b));
  const key = keys[Math.floor(rng() * (rng() < 0.5 ? Math.min(2, keys.length) : keys.length))];
  const inTopic = units.filter(u => u.topicKey === key);
  const level = chooseLevel(mixOf(state, key), rng);
  const atLevel = inTopic.filter(u => u.level === level);
  const pool = atLevel.length ? atLevel : inTopic;
  return pool[Math.floor(rng() * pool.length)];
}

export const newSession = () => ({ count: 0, dueCount: 0, retry: [], recent: [] });

// Math: units are templates ({ id, topicKey, level }). Fresh numbers every time, so a template can be
// practised on any day; only due reviews move it through the boxes. Always returns something.
export function pickMath(state, templates, today, session, rng = Math.random) {
  const ri = session.retry.findIndex(r => r.kind === 'math' && session.count - r.at >= RETRY_GAP);
  if (ri >= 0) return { unit: session.retry.splice(ri, 1)[0].unit, mode: 'retry' };
  const live = templates.filter(t => !state.flags.includes(t.id));
  const due = live.filter(t => state.q[t.id] && state.q[t.id].due <= today).sort((a, b) => state.q[a.id].due.localeCompare(state.q[b.id].due));
  const unseen = live.filter(t => !state.q[t.id] && !state.mastered.includes(t.id));
  if (due.length && (session.dueCount <= session.count / 2 || !unseen.length)) return { unit: due[0], mode: 'review', due: true };
  const fresh = pickWeak(state, unseen, rng);
  if (fresh) return { unit: fresh, mode: 'review' };
  // ponytail: practice avoids the last 3 templates; with ~20 templates that is enough variety.
  const notRecent = live.filter(t => !session.recent.includes(t.id));
  const learning = notRecent.filter(t => !state.mastered.includes(t.id));
  return { unit: pickWeak(state, learning.length ? learning : notRecent, rng), mode: 'practice' };
}

// Bahasa (and IPAS cards): units are passages ({ id, items: [{ id, topicKey, level }] }); spaced repetition is per item.
// Returns { passage, asks: [{ item, mode }] } or null when nothing should be read today. `slot` names the state field that
// counts today's new passages, and `kind` the retry queue, so Bahasa bottles and IPAS cards keep separate allowances.
export function pickPassage(state, passages, today, session, rng = Math.random, slot = 'newPassages', kind = 'bahasa') {
  const ri = session.retry.findIndex(r => r.kind === kind && session.count - r.at >= RETRY_GAP);
  if (ri >= 0) { const r = session.retry.splice(ri, 1)[0]; return { passage: r.passage, asks: [{ item: r.unit, mode: 'retry' }] }; }
  const live = passages.map(p => ({ ...p, items: p.items.filter(i => !state.flags.includes(i.id)) })).filter(p => p.items.length);
  const isDue = i => state.q[i.id] && state.q[i.id].due <= today;
  const isNew = p => p.items.every(i => stateOf(state, i.id) === 'unseen');
  const asksFor = p => p.items.filter(i => !state.mastered.includes(i.id))
    .map(i => ({ item: i, mode: stateOf(state, i.id) === 'unseen' || isDue(i) ? 'review' : 'practice' }));
  const seenToday = p => p.items.some(i => state.q[i.id]?.last === today);

  const due = live.filter(p => p.items.some(isDue) && !seenToday(p));
  if (due.length) return { passage: due[0], asks: asksFor(due[0]) };
  if (state[slot]?.d !== today) state[slot] = { d: today, n: 0 };
  const fresh = live.filter(isNew);
  if (fresh.length && state[slot].n < NEW_PASSAGES_PER_DAY) {
    const p = fresh[Math.floor(rng() * fresh.length)]; // random, so stories and facts mix
    state[slot].n++;
    return { passage: p, asks: asksFor(p) };
  }
  return null;
}

// How many bottles can still wash up today: due passages + the new ones still allowed.
export function passagesLeftToday(state, passages, today) {
  const isDue = i => state.q[i.id] && state.q[i.id].due <= today && !state.flags.includes(i.id);
  const due = passages.filter(p => p.items.some(isDue) && !p.items.some(i => state.q[i.id]?.last === today)).length;
  const usedNew = state.newPassages.d === today ? state.newPassages.n : 0;
  const unseen = passages.filter(p => p.items.every(i => stateOf(state, i.id) === 'unseen')).length;
  return due + Math.min(unseen, NEW_PASSAGES_PER_DAY - usedNew);
}

// Daily quests, sized to what the picker can actually supply today (math never runs out).
export function quests(state, today, bottlesAvailable) {
  if (state.quest.d !== today) state.quest = { d: today, prog: {}, paid: false, bottles: Math.min(3, bottlesAvailable) };
  const list = [{ id: 'ikan', text: 'Tangkap 15 ikan', target: 15 }];
  if (state.quest.bottles > 0) list.push({ id: 'botol', text: `Pecahkan ${state.quest.bottles} botol pesan`, target: state.quest.bottles });
  list.push({ id: 'jual', text: 'Jual tangkapan di pasar', target: 1 });
  return list.map(q => ({ ...q, prog: Math.min(q.target, state.quest.prog[q.id] ?? 0) }));
}

// Streak: weekdays in a row with ≥30 minutes. Weekends never break it; today only counts once it reaches 30.
export function streak(state, today) {
  const min = Object.fromEntries(state.days.map(d => [d.d, d.min]));
  const weekend = day => [0, 6].includes(new Date(day + 'T12:00').getDay());
  let n = 0, day = today;
  if (!weekend(day) && (min[day] ?? 0) >= 30) n++;
  for (let i = 0; i < 400; i++) {
    day = addDays(day, -1);
    if (weekend(day)) continue;
    if ((min[day] ?? 0) >= 30) n++; else break;
  }
  return n;
}
