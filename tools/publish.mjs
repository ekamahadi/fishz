// Moves the passages the parent approved into a public pack (PLAN.md §3, after step 6).
// Usage: node tools/publish.mjs content/drafts/<batch>.json <path to decisions-<batch>.json>
// Only "approved" passages (and their items) are published; anything with a check error is refused.
import { readFileSync, writeFileSync } from 'node:fs';
import { check } from './validate.mjs';

const [file, decisionsFile] = process.argv.slice(2);
const batch = JSON.parse(readFileSync(file, 'utf8'));
const { decisions, decided } = JSON.parse(readFileSync(decisionsFile, 'utf8'));
const resolve = JSON.parse(readFileSync(file.replace(/\.json$/, '.resolve.json'), 'utf8'));

const approved = new Set(Object.entries(decisions).filter(([, d]) => d.status === 'approved').map(([id]) => id));
const stimuli = batch.stimuli.filter(s => approved.has(s.id));
const items = batch.items.filter(i => approved.has(i.stimulus_id));

const r = check({ stimuli, items }, [], resolve);
if (r.errors) { console.error(`Refusing to publish: ${r.errors} check error(s). Run validate.mjs to see them.`); process.exit(1); }

for (const i of items) i.review = { status: 'approved', date: decided, checks: ['schema', 'text_rules', 'evidence', 'resolve_match', 'parent'] };
const id = batch.batch;
writeFileSync(`docs/content/packs/${id}.json`, JSON.stringify({ stimuli, items }, null, 1));

const mf = 'docs/content/manifest.json';
const manifest = JSON.parse(readFileSync(mf, 'utf8'));
manifest.packs = manifest.packs.filter(p => p.id !== id);
manifest.packs.push({ id, url: `content/packs/${id}.json`, subject: items[0]?.subject ?? 'bahasa_indonesia', items: items.length });
manifest.version++;
writeFileSync(mf, JSON.stringify(manifest, null, 1));

const left = Object.entries(decisions).filter(([, d]) => d.status !== 'approved');
console.log(`published ${stimuli.length} passages / ${items.length} items as ${id} (manifest v${manifest.version})`);
for (const [sid, d] of left) console.log(`not published ${sid}: ${d.status ?? 'undecided'}${d.note ? ` — ${d.note}` : ''}`);
