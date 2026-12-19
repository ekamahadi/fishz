// Local server for this laptop only: serves the repository like `python3 -m http.server`, and stores the parent's
// review choices as they are clicked, in content/drafts/decisions-<batch>.json (read by publish.mjs).
// Usage: node tools/serve.mjs   → http://localhost:8642/docs/ and http://localhost:8642/review.html?b=<batch>
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, writeFileSync, renameSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), PORT = 8642;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const STATUS = ['approved', 'revise', 'rejected'];

// Keeps only known fields, and only for a batch that exists. Returns how many passages are decided.
export function saveDecisions(batch, decisions, dir = join(ROOT, 'content/drafts')) {
  if (!/^[a-z0-9-]+$/.test(batch ?? '') || !existsSync(join(dir, `${batch}.json`))) throw new Error('unknown batch');
  const clean = {};
  for (const [id, d] of Object.entries(decisions ?? {})) {
    if (!/^st-[a-z0-9-]+$/.test(id) || (d.status && !STATUS.includes(d.status))) throw new Error(`bad decision for ${id}`);
    clean[id] = { ...(d.status && { status: d.status }), ...(d.note && { note: String(d.note) }) };
  }
  const now = new Date(), decided = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const file = join(dir, `decisions-${batch}.json`);
  writeFileSync(`${file}.tmp`, JSON.stringify({ batch, decided, decisions: clean }, null, 1)); // never leave a half-written file
  renameSync(`${file}.tmp`, file);
  return Object.values(clean).filter(d => d.status).length;
}

async function handle(req, res) {
  const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-cache' }); res.end(body); };
  const { pathname } = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && pathname === '/decisions') {
    // Only this laptop's own pages may write, not some other website open in the browser.
    if (![`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`].includes(req.headers.origin)) return send(403, 'forbidden');
    let body = '';
    for await (const chunk of req) if ((body += chunk).length > 1e6) return send(413, 'too large');
    try { const { batch, decisions } = JSON.parse(body); return send(200, JSON.stringify({ decided: saveDecisions(batch, decisions) }), 'application/json'); }
    catch (e) { return send(400, e.message); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'method not allowed');
  try {
    const path = normalize(decodeURIComponent(pathname));
    if (path.split('/').some(p => p.startsWith('.'))) return send(404, 'not found'); // no hidden files, no ../
    let file = join(ROOT, path);
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) { res.writeHead(301, { Location: `${pathname}/` }); return res.end(); }
      file = join(file, 'index.html');
    }
    send(200, await readFile(file), TYPES[extname(file)]);
  } catch { send(404, 'not found'); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  createServer(handle).listen(PORT, '127.0.0.1', () => console.log(`Game: http://localhost:${PORT}/docs/`));
