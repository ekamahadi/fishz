// Nusa Kail — the game (PLAN.md §2). World + fishing/bottle/market loops; questions ARE the actions.
import { newState, newSession, record, pickMath, pickPassage, passagesLeftToday, quests, dayEntry, localDate } from './srs.js';
import { TEMPLATES, generate, TOPIC_NAMES } from './math.js';
import { SPECIES, SPECIES_BY_ID, TIER_NAMES, pickSpecies, pixels } from './species.js';
import { loadPassages } from './bank.js';

const SAVE_KEY = 'nusakail-v1';
const TILE = 32, W = 48, H = 34;
// Quality knob: the canvas renders at the screen's pixel ratio, up to this cap. Higher = sharper on
// high-DPI screens but more pixels to draw each frame; lower it (e.g. 1.5) if an old laptop stutters.
const MAX_PIXEL_RATIO = 3;
const RODS = [
  { name: 'Joran Bambu', bag: 10, bite: [2000, 4000], cost: 0 },
  { name: 'Joran Rotan', bag: 20, bite: [1500, 3000], cost: 150 },
  { name: 'Joran Karbon', bag: 30, bite: [900, 2000], cost: 400 },
];
const PRICE = [0, 5, 12, 25];  // sale price by rarity tier (old saves: by question level, the same numbers)
// A wrong answer costs coins by difficulty, inversely: a slip on an easy question costs more than on a hard one.
// Index = question level (1 easy … 3 hard). Coins never go below 0 and one answer never costs more than MAX_PENALTY.
const PENALTY = [0, 10, 6, 3], MAX_PENALTY = 15;
const penaltyFor = level => Math.min(MAX_PENALTY, PENALTY[level] ?? PENALTY[1]);
const MAPS_PER_CHEST = 8;

// ── Save / load ────────────────────────────────────────────────
const today = localDate();
const state = (() => {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s?.v === 1) return { ...newState(), ...s, player: { ...newState().player, ...s.player } }; } catch { /* new game */ }
  return newState();
})();
// Older saves counted gold catches as '<id>+'. Species have no gold version now, so they fold into the species.
for (const k of Object.keys(state.player.book)) if (k.endsWith('+')) { const id = k.slice(0, -1); state.player.book[id] = (state.player.book[id] ?? 0) + state.player.book[k]; delete state.player.book[k]; }
const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(state));
navigator.storage?.persist?.();
const session = newSession();

// ── Question bank: math templates are built in; Bahasa packs are fetched in the background ──
let passages = [], cards = [], loaded = false; // Bahasa passages (bottles), IPAS cards (Hutan Bakau)
(async () => {
  try { [passages, cards] = await Promise.all([loadPassages(), loadPassages('ipas')]); } catch { toast('Cerita baru belum bisa dimuat. Memancing tetap bisa!'); }
  loaded = true;
  placeBottles();
})();

// ── World map (generated; drawing is in layers — ground, waves, depth-sorted things — see "Canvas") ──
const isl = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
// The islands: centre, radii (in tiles) and where each ring ends. One table drives both the tile grid
// (walking, fishing, bottles) and the curves painted by bakeGround, so the two always line up.
const ISLANDS = [
  { cx: 23, cy: 19, rx: 15, ry: 11, ring: { grass: 0.62, sand: 1, shallow: 1.45 } }, // Pulau utama
  { cx: 41, cy: 6, rx: 4.5, ry: 3.6, ring: { grass: 0.5, sand: 1, shallow: 1.6 } },  // Pulau Pustaka
  { cx: 43, cy: 24, rx: 4, ry: 3.4, ring: { grass: 0.45, sand: 1, shallow: 1.7 } },   // Hutan Bakau (IPAS, Phase 3)
];
const grid = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const inside = r => ISLANDS.some(i => isl(x, y, i.cx, i.cy, i.rx, i.ry) < i.ring[r]);
  grid.push(inside('grass') ? 'grass' : inside('sand') ? 'sand' : inside('shallow') ? 'shallow' : 'deep');
}
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 'deep' : grid[y * W + x]);
const setT = (x, y, t) => { grid[y * W + x] = t; };
for (let x = 3; x <= 10; x++) setT(x, 19, 'dock');                       // dermaga ke Teluk Bilangan; perahu lewat di ujungnya
for (let i = 0; i <= 9; i++) setT(33 + i, 13 - i, 'bridge'), setT(34 + i, 13 - i, 'bridge'); // jembatan ke Pulau Pustaka
for (let x = 37; x <= 39; x++) setT(x, 24, 'dock');                    // titian kayu ke Hutan Bakau
const THINGS = [
  { id: 'pasar', x: 21, y: 13, w: 3, h: 2, label: 'Pasar Ikan' },
  { id: 'papan', x: 27, y: 21, w: 1, h: 1, label: 'Papan Tugas' },
  { id: 'rumah', x: 15, y: 15, w: 3, h: 2, label: 'Rumahku' },
  { id: 'mercusuar', x: 41, y: 4, w: 1, h: 2, label: 'Mercusuar Pustaka' },
  { id: 'pos', x: 43, y: 22, w: 1, h: 1, label: 'Pos Pengamatan Bakau' },
];
const thingAt = (x, y) => THINGS.find(t => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h);
const tree = (x, y) => at(x, y) === 'grass' && hash(x, y) > 0.86 && !thingAt(x, y) && !thingAt(x, y + 1) && Math.abs(y - 19) > 1 && !(x > 30);
// Mangroves stand in the shallow water around Hutan Bakau, clear of the boardwalk rows.
const BAKAU = ISLANDS[2];
const mangrove = (x, y) => at(x, y) === 'shallow' && isl(x, y, BAKAU.cx, BAKAU.cy, BAKAU.rx, BAKAU.ry) < BAKAU.ring.shallow && Math.abs(y - BAKAU.cy) > 1 && hash(x + 0.4, y) > 0.35;
const walkable = (x, y) => ['grass', 'sand', 'dock', 'bridge'].includes(at(x, y)) && !thingAt(x, y);

// Bottles wash up on sand: as many as can be read today (due + new).
let bottles = [];
const SAND = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'sand' && walkable(x, y) && x > 12) SAND.push([x, y]);
function placeBottles() {
  const n = Math.min(3, passagesLeftToday(state, passages, today));
  const seed = Number(today.replace(/-/g, '')) % 997; // new spots each day
  bottles = Array.from({ length: n }, (_, i) => SAND[Math.floor(hash(i + 7, seed + i * 3) * SAND.length)]);
}

// ── Player & input ─────────────────────────────────────────────
const me = { x: 20 * TILE, y: 19 * TILE, dir: 'down', step: 0 };
const keys = new Set();
let busy = false, lastInput = Date.now();
addEventListener('keydown', e => {
  lastInput = Date.now();
  if (busy) return;
  keys.add(e.key.toLowerCase());
  if (e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); interact(); }
  if (e.key.toLowerCase() === 'b') openBook();
  if (e.key.toLowerCase() === 'p') toggleBoat();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('pointerdown', () => { lastInput = Date.now(); });

// ── Canvas ─────────────────────────────────────────────────────
const cv = document.getElementById('world'), ctx = cv.getContext('2d');
// World units: a tile is TILE (32) units, and one art pixel is 2 units (16 art pixels per tile, PLAN.md §7).
// `scale` = screen pixels per world unit, chosen so every art pixel is a WHOLE number of screen pixels:
// pixel art stays sharp. On 1× and 2× screens this equals the screen ratio; at 125% the world shows ~20% larger.
let ratio = 1, scale = 1;
const fit = () => {
  ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO);
  scale = Math.max(1, Math.round(2 * ratio)) / 2;
  cv.width = Math.round(innerWidth * ratio); cv.height = Math.round(innerHeight * ratio);
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
};
const viewW = () => cv.width / scale, viewH = () => cv.height / scale; // visible area in world units
// Re-fit on window resize and when the pixel ratio changes (browser zoom, moving to another monitor).
const watchRatio = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { fit(); watchRatio(); }, { once: true });
addEventListener('resize', fit); // first fit() runs below, after the ground is painted

// ── Art: one palette for the whole world, and pixel-string sprites (PLAN.md §7) ──
const PAL = {
  deep: '#1d5c8c', deepDark: '#1a5281', deepShadow: '#174a72', wave: '#4f93c4', glint: '#c8ecf7',
  shallow: '#2f93bb', shallowLight: '#4cb0cd', shallowShadow: '#25749a', foam: '#e8f5f2',
  sand: '#efcf8a', sandDark: '#e0bb72', sandLight: '#f8e2ae', wetSand: '#d8b06b',
  grass: '#6aa83a', grassDark: '#5a962f', grassLight: '#7fbd4b', grassRim: '#4d8529', tuftLight: '#8fcb58', tuftDark: '#467d26',
  wood: '#a87a4e', woodDark: '#6e4a2e', woodLight: '#c29463', rail: '#5a3c25',
  yellow: '#f4d03f', pink: '#ef7a95', white: '#fbf7ef',
  leafRim: '#24481f', leafDark: '#336b2a', leaf: '#4b8f34', leafLight: '#73b648', barkLight: '#8d6440',
  frond: '#5fae3e', frondDark: '#3b7a2b', palmTrunk: '#a07a52', palmRing: '#7a5a3a',
  roof: '#b5523b', roofDark: '#863828', roofLight: '#d27352', wall: '#d6aa72', wallDark: '#a8794a', window: '#34405a',
  red: '#d8433a', redDark: '#a5302a', shadeWhite: '#dcd6c8', ice: '#bfe3ef', fishA: '#ff8a65', fishB: '#4fc3f7', fishC: '#ba68c8',
  outline: '#2b2233', hat: '#f2c14e', hatShade: '#c9952e', skin: '#f0b88a', skinShade: '#c98a5e', hair: '#3a2a22',
  shirt: '#2f6fd0', shirtShade: '#22509a', pants: '#3d3f5c', plumage: '#262233', plumageLight: '#46415c', beakShade: '#d99a26',
  thatch: '#c8a85a', thatchDark: '#9a7e3e',
  paper: '#fff1b8', stone: '#9a96a0', stoneDark: '#6b6775', stoneLight: '#c4c0c9', bottle: '#a6dcef', bottleDark: '#5ea6c6',
};
// Blend a colour toward black (to = 0) or white (to = 255) by t.
const mix = (hex, to, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');
// A sprite is rows of characters; `key` maps each character to a palette name ('.' = transparent).
// ponytail: returns a canvas; a PNG sprite (Image) can replace any one later, since drawImage takes both.
function sprite(rows, key) {
  const c = Object.assign(document.createElement('canvas'), { width: rows[0].length, height: rows.length }), g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (key[ch]) { g.fillStyle = PAL[key[ch]] ?? key[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}
const TUFT = sprite(['.L..L', '.D.LD', 'D.DD.'], { L: 'tuftLight', D: 'tuftDark' });
const FLOWERS = ['pink', 'white'].map(p => sprite(['.F.', 'FYF', '.F.'], { F: p, Y: 'yellow' }));

// ── Layer 1: the ground, painted ONCE at art resolution (16 art pixels per tile), then copied ──
// Four frames differ only in the water (waves, foam, glints), so animating it costs nothing per frame.
const ART = 2, AP = TILE / ART;          // world units per art pixel; art pixels per tile
const GW = W * AP, GH = H * AP, FRAMES = 4;
const ground = Array.from({ length: FRAMES }, () => Object.assign(document.createElement('canvas'), { width: GW, height: GH }));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5); // ordered dither
// Distance in art pixels from a point (grid units, as in `isl`) to a ring's edge; negative inside.
function ringDist(qx, qy, ring) {
  let best = Infinity;
  for (const i of ISLANDS) {
    const dx = qx - i.cx, dy = qy - i.cy, f = (dx / i.rx) ** 2 + (dy / i.ry) ** 2;
    best = Math.min(best, (f - i.ring[ring]) / (Math.hypot(2 * dx / i.rx ** 2, 2 * dy / i.ry ** 2) || 1e-6) * AP);
  }
  return best;
}
// The bridge walkway over its diagonal row of tiles: (34, 13.5) → (43, 4.5) in tiles, 1.3 tiles wide.
function onBridge(qx, qy) {
  const x = qx + 0.5 - 34, y = qy + 0.5 - 13.5, u = (x - y) / Math.SQRT2, v = (x + y) / Math.SQRT2;
  return u >= 0 && u <= 9 * Math.SQRT2 && Math.abs(v) <= 0.65 ? [u, v] : null;
}
// ── Objects (layer 3), painted by code at art resolution. Each is drawn whole and sorted by the line where it
// stands on the ground, so he passes in front of things below him and behind roofs and canopies above. ──
// art(w, h, fn): a w×h art-pixel canvas; fn gets dot(x, y, colour) and box(x, y, w, h, colour).
function art(w, h, fn) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  const box = (x, y, bw, bh, p) => { g.fillStyle = PAL[p] ?? p; g.fillRect(x, y, bw, bh); };
  fn((x, y, p) => box(x, y, 1, 1, p), box);
  return c;
}
// A ball lit from the top-left with a dark rim (canopy clumps, bushes, rocks). tones = [rim, dark, mid, light].
function ball(dot, cx, cy, rx, ry, [rim, dark, mid, light]) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
    const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny;
    if (d > 1) continue;
    const l = -(nx * 0.6 + ny * 0.8) + BAYER[(y & 3) * 4 + (x & 3)] * 0.5;
    dot(x, y, d > 0.78 ? rim : l > 0.45 ? light : l > -0.3 ? mid : dark);
  }
}
const LEAF = ['leafRim', 'leafDark', 'leaf', 'leafLight'];
// Trees: 24 art px wide, trunk at x 10–13 so it sits in the middle of its tile (drawn 4 art px left of it).
const ROUND_TREE = art(24, 30, (dot, box) => {
  box(10, 18, 4, 12, 'woodDark'); box(10, 18, 1, 12, 'barkLight'); box(9, 28, 6, 2, 'woodDark');
  for (const [cx, cy, rx, ry] of [[12, 15, 9, 6], [6, 11, 6, 6], [18, 11, 6, 6], [12, 7, 8, 6]]) ball(dot, cx, cy, rx, ry, LEAF);
});
const PALM = art(24, 34, (dot, box) => {
  for (let y = 10; y < 34; y++) box(10 + Math.round(((34 - y) / 24) ** 2 * 3), y, 4, 1, y % 3 ? 'palmTrunk' : 'palmRing');
  for (const a of [-2.9, -2.2, -1.5, -0.8, -0.2, 0.4, 2.75]) for (let t = 1; t < 11; t += 0.5) {
    const x = Math.round(14 + Math.cos(a) * t), y = Math.round(9 + Math.sin(a) * t + 0.05 * t * t);
    dot(x, y, 'frond'); dot(x, y + 1, 'frondDark');
  }
  box(12, 10, 2, 2, 'rail'); box(15, 10, 2, 2, 'rail'); // coconuts
});
const treeSprite = (x, y) => (hash(x, y + 0.3) > 0.55 ? PALM : ROUND_TREE);
// Small ground cover, painted into the ground (no collision).
const BUSH = art(12, 8, dot => { ball(dot, 4, 4.5, 4, 3.5, LEAF); ball(dot, 8, 4.5, 4, 3.5, LEAF); });
const ROCK = art(8, 5, dot => ball(dot, 4, 3, 4, 2.6, ['stoneDark', 'stoneDark', 'stone', 'stoneLight']));
const SHADOW = art(20, 6, dot => { // dithered tree shadow
  for (let y = 0; y < 6; y++) for (let x = 0; x < 20; x++) if (((x + 0.5 - 10) / 10) ** 2 + ((y + 0.5 - 3) / 3) ** 2 < 1 && (x + y) % 2 === 0) dot(x, y, 'tuftDark');
});

// Rumahku: a house on stilts. 52×52, drawn 2 art px left of and 20 above its 3×2-tile footprint.
const HOUSE = art(52, 52, (dot, box) => {
  box(4, 42, 44, 8, 'tuftDark');                                       // shade under the floor
  for (const x of [5, 17, 33, 45]) box(x, 40, 2, 12, 'woodDark');      // stilts
  box(2, 26, 48, 16, 'wall');
  for (let y = 29; y < 41; y += 3) box(2, y, 48, 1, 'wallDark');       // planks
  box(2, 41, 48, 2, 'rail');                                           // floor beam
  box(21, 30, 10, 12, 'woodLight'); box(22, 31, 8, 11, 'rail');        // door
  for (const x of [7, 37]) { box(x, 30, 8, 7, 'woodLight'); box(x + 1, 31, 6, 5, 'window'); box(x + 4, 31, 1, 5, 'woodLight'); }
  for (let y = 43; y < 52; y += 2) box(22, y, 8, 1, 'wood');            // steps
  box(22, 43, 1, 9, 'woodDark'); box(29, 43, 1, 9, 'woodDark');
  for (let y = 2; y < 26; y++) {                                        // roof, wider at the eaves
    const hw = Math.round(12 + (y - 2) / 23 * 14), x0 = 26 - hw;
    box(x0, y, hw * 2, 1, y === 25 || (y - 2) % 4 === 3 ? 'roofDark' : 'roof');
    dot(x0, y, 'roofDark'); dot(x0 + hw * 2 - 1, y, 'roofDark');
    if ((y - 2) % 4 === 0) for (let x = x0 + 2 + (y % 8 ? 2 : 0); x < x0 + hw * 2 - 2; x += 4) dot(x, y, 'roofLight');
  }
  box(14, 1, 24, 1, 'roofDark');                                       // ridge, with upturned ends
  dot(12, 0, 'roofDark'); dot(13, 1, 'roofDark'); dot(39, 0, 'roofDark'); dot(38, 1, 'roofDark');
  box(2, 26, 48, 1, 'wallDark');                                       // shadow under the eaves
});
// Pasar Ikan: a striped stall with fish on ice. 52×46, drawn 2 art px left of and 14 above its footprint.
const MARKET = art(52, 46, (dot, box) => {
  box(5, 15, 42, 17, 'woodDark');                                      // back wall, in shade
  for (const x of [3, 47]) box(x, 14, 2, 30, 'wood');                  // posts
  box(2, 30, 48, 4, 'woodLight'); box(4, 31, 44, 2, 'ice');            // counter top with ice
  [['fishA', 6], ['fishB', 13], ['fishA', 20], ['fishC', 27], ['fishB', 34], ['fishC', 41]].forEach(([c, x]) => { box(x, 31, 4, 2, c); dot(x + 4, 32, c); dot(x, 31, 'rail'); });
  box(2, 34, 48, 10, 'wood');
  for (let x = 2; x < 50; x += 4) box(x, 34, 1, 10, 'woodDark');
  box(2, 43, 48, 1, 'rail');
  box(18, 36, 16, 6, 'white'); box(22, 38, 6, 2, 'deep'); dot(28, 37, 'deep'); dot(28, 40, 'deep'); // fish sign
  for (let y = 3; y < 18; y++) for (let x = 2; x < 50; x++) {          // awning with a scalloped edge
    const s = Math.floor((x - 2) / 6), r = (x - 2) % 6;
    if ((y === 16 && (r === 0 || r === 5)) || (y === 17 && (r < 2 || r > 3))) continue;
    dot(x, y, s % 2 ? (y < 7 ? 'shadeWhite' : 'white') : (y < 7 ? 'redDark' : 'red'));
  }
});
// Papan Tugas: the quest board. 20×26, drawn 2 art px left of and 10 above its tile.
const BOARD = art(20, 26, (dot, box) => {
  for (const x of [3, 15]) box(x, 10, 2, 16, 'woodDark');
  box(0, 0, 20, 14, 'woodDark'); box(1, 1, 18, 12, 'wood');
  box(3, 3, 6, 7, 'white'); box(11, 2, 6, 5, 'paper'); box(11, 8, 5, 4, 'white');
  for (const [x, y, w] of [[4, 5, 4], [4, 7, 3], [12, 4, 4], [12, 10, 3]]) box(x, y, w, 1, 'stoneDark'); // writing
  dot(6, 3, 'red'); dot(13, 2, 'red');                                 // pins
});
// Mercusuar Pustaka: 20×60, drawn 2 art px left of and 28 above its 1×2-tile footprint.
const LIGHTHOUSE = art(20, 60, (dot, box) => {
  box(1, 50, 18, 10, 'stone'); box(1, 50, 18, 1, 'stoneLight'); box(1, 59, 18, 1, 'stoneDark');
  box(1, 53, 18, 1, 'stoneDark'); box(1, 56, 18, 1, 'stoneDark');
  for (const [x, y] of [[5, 51], [13, 51], [9, 54], [16, 54], [4, 57], [12, 57]]) box(x, y, 1, 2, 'stoneDark');
  for (let y = 14; y < 50; y++) {                                       // tower, wider at the base
    const hw = Math.round(5 + (y - 14) / 35 * 2), red = Math.floor((y - 14) / 7) % 2 === 0;
    box(10 - hw, y, hw * 2, 1, red ? 'red' : 'white'); box(10 + hw - 3, y, 3, 1, red ? 'redDark' : 'shadeWhite');
  }
  box(8, 43, 4, 7, 'rail'); box(9, 26, 2, 3, 'window');                // door, window
  box(2, 12, 16, 2, 'rail'); for (let x = 2; x < 18; x += 2) dot(x, 11, 'rail'); // gallery
  box(6, 5, 8, 6, 'woodDark'); box(7, 6, 6, 4, 'yellow');              // lamp room
  box(7, 3, 6, 2, 'redDark'); box(8, 2, 4, 1, 'redDark'); box(9, 0, 2, 2, 'rail'); // cap
});
const BOTTLE = sprite(['..cc..', '..gG..', '..gG..', '.gGGg.', 'gGppGg', 'gGppGg', 'gGppGg', 'gGGGGg', '.gggg.'],
  { c: 'wood', g: 'bottleDark', G: 'bottle', p: 'paper' });
const CHEST = sprite(['.wwwwwwwwwwww.', 'wWWWWWWWWWWWWw', 'wWWWWWWWWWWWWw', 'yyyyyyyyyyyyyy', 'wWWWWWyyWWWWWw', 'wWWWWyKKyWWWWw',
  'wWWWWWyyWWWWWw', 'wWWWWWWWWWWWWw', 'yyyyyyyyyyyyyy', 'wWWWWWWWWWWWWw', '.wwwwwwwwwwww.'], { w: 'woodDark', W: 'wood', y: 'yellow', K: 'rail' });

const DEEP = 0, SHALLOW = 1, BEACH = 2, GRASS = 3, DOCK = 4, BRIDGE = 5;
function bakeGround() {
  const RGB = Object.fromEntries(Object.entries(PAL).map(([k, h]) => [k, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).concat(255)]));
  const ter = new Uint8Array(GW * GH), sd = new Float32Array(GW * GH), base = new ImageData(GW, GH);
  const q = a => (a + 0.5) / AP - 0.5;
  // Pass 1: what each art pixel is. The sand edge is exact (it is where he can walk); grass and deep water
  // blend into their neighbours with a dither.
  for (let ay = 0; ay < GH; ay++) for (let ax = 0; ax < GW; ax++) {
    const i = ay * GW + ax, qx = q(ax), qy = q(ay), t = BAYER[(ay & 3) * 4 + (ax & 3)];
    sd[i] = ringDist(qx, qy, 'sand');
    ter[i] = at(Math.floor(ax / AP), Math.floor(ay / AP)) === 'dock' ? DOCK
      : sd[i] < 0 ? (ringDist(qx, qy, 'grass') + t * 3 < 0 ? GRASS : BEACH)
      : onBridge(qx, qy) ? BRIDGE
      : ringDist(qx, qy, 'shallow') + t * 4 < 0 ? SHALLOW : DEEP;
  }
  // Pass 2: colours. Grass gets a dark lip on its lower edge; dock and bridge cast a shadow on the water.
  const shaded = i => [ter[i - GW], ter[i - 2 * GW]].some(v => v === DOCK || v === BRIDGE);
  for (let ay = 0; ay < GH; ay++) for (let ax = 0; ax < GW; ax++) {
    const i = ay * GW + ax, h = hash(ax, ay);
    let c;
    switch (ter[i]) {
      case DEEP: c = shaded(i) ? 'deepShadow' : h > 0.985 ? 'deepDark' : 'deep'; break;
      case SHALLOW: c = shaded(i) ? 'shallowShadow' : sd[i] < 4 ? 'shallowLight' : 'shallow'; break;
      case BEACH: c = sd[i] > -2 ? 'wetSand' : h > 0.93 ? 'sandDark' : h < 0.04 ? 'sandLight' : 'sand'; break;
      case GRASS: c = ter[i + GW] !== GRASS ? 'grassRim' : h > 0.9 ? 'grassDark' : h < 0.06 ? 'grassLight' : 'grass'; break;
      case DOCK: c = ay % AP === AP - 1 ? 'rail' : ax % 4 === 0 || h > 0.97 ? 'woodDark' : ay % AP === 0 ? 'woodLight' : 'wood'; break;
      case BRIDGE: { const [u, v] = onBridge(q(ax), q(ay)); c = Math.abs(v) > 0.5 ? 'rail' : Math.floor(u * AP) % 4 === 0 ? 'woodDark' : 'wood'; }
    }
    base.data.set(RGB[c], i * 4);
  }
  // Pass 3, per frame: foam that breathes at the beach, waves that sway in open water, a few glints.
  const FOAM = [1.5, 2.5, 3.5, 2.5], SWAY = [0, 1, 2, 1];
  ground.forEach((cv, k) => {
    const img = new ImageData(new Uint8ClampedArray(base.data), GW, GH), px = (i, c) => img.data.set(RGB[c], i * 4);
    for (let i = 0; i < GW * GH; i++) {
      if (ter[i] > SHALLOW) continue;
      const ax = i % GW, ay = (i - ax) / GW;
      if (sd[i] < FOAM[k] + BAYER[(ay & 3) * 4 + (ax & 3)] * 2) px(i, 'foam');
      else if (hash(ax * 1.37 + k * 7.1, ay) > 0.9993) px(i, 'glint');
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (![at(x, y), at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].every(n => n === 'deep' || n === 'shallow')) continue;
      const o = SWAY[(k + Math.floor(hash(x, y) * 4)) % 4], row = (y * AP + 8) * GW + x * AP + 3 + o;
      for (let d = 0; d < 4; d++) if (ter[row + d] <= SHALLOW && sd[row + d] > 5) px(row + d, ter[row + d] === DEEP ? 'wave' : 'shallowLight');
    }
    const g = cv.getContext('2d');
    g.putImageData(img, 0, 0);
    // Tufts and flowers only well inside the grass, so none sit on the edge.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (![at(x, y), at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].every(n => n === 'grass')) continue;
      if (hash(x, y) > 0.5) { g.drawImage(TUFT, x * AP + 3, y * AP + 4); g.drawImage(TUFT, x * AP + 9, y * AP + 10); }
      if (hash(x + 0.5, y) > 0.88) g.drawImage(FLOWERS[hash(x, y + 0.5) > 0.5 ? 1 : 0], x * AP + 11, y * AP + 3);
    }
    // Tree shadows, bushes at the grass edge, a few rocks on the beach.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (tree(x, y)) g.drawImage(SHADOW, x * AP - 2, y * AP + 12);
      else if (at(x, y) === 'grass' && !thingAt(x, y) && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes('sand') && hash(x + 0.2, y + 0.9) > 0.75) g.drawImage(BUSH, x * AP + 2, y * AP + 6);
      else if (at(x, y) === 'sand' && hash(x + 0.7, y) > 0.92) g.drawImage(ROCK, x * AP + 4, y * AP + 6);
    }
  });
}
bakeGround();
fit(); watchRatio();

// Draw an art-pixel sprite with its top-left at world position (px, py); one art pixel = ART world units.
const blit = (img, px, py) => ctx.drawImage(img, px, py, img.width * ART, img.height * ART);
const drawTree = (px, py, x, y) => { const s = treeSprite(x, y); blit(s, px - 4 * ART, py + TILE - s.height * ART); };

// ── Characters (step A4): 16×24 art px, with dark outlines so they read well at a small size ──
const KID = { o: 'outline', e: 'outline', h: 'hat', H: 'hatShade', s: 'skin', S: 'skinShade', k: 'hair', c: 'shirt', C: 'shirtShade', p: 'pants', f: 'woodDark' };
const HAT = ['......oooo......', '.....ohhhho.....', '....ohhhhhho....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '.ohhhhhhhhhhhho.', 'oHHHHHHHHHHHHHHo']; // caping
const SHIRT = ['.occcccccccccco.', '.oCccccccccccCo.', '.oCccccccccccCo.', '.osCccccccccCso.', '..ooCCCCCCCCoo..', '...oppppppppo...', '...oppppppppo...'];
const FRONT = [...HAT, '.ooSSSSSSSSSSoo.', '..osssssssssso..', '..ossessssesso..', '..ossessssesso..', '..ossssSSsssso..', '...oSssssssSo...', '..oocccSScccoo..', ...SHIRT];
const BACK = [...HAT, '.ookkkkkkkkkkoo.', '..okkkkkkkkkko..', '..okkkkkkkkkko..', '..okkkkkkkkkko..', '..okkkkkkkkkko..', '...okkkkkkkko...', '..ooccccccccoo..', ...SHIRT];
const SIDE_HEAD = [...HAT, '.ooSSSSSSSSSSoo.', '..okkkssssssso..', '..okksssssesso..', '..okksssssesso..', '..okkssssssssso.', '...okSsssssSo...', '...ooccSScco....', '...occccccccco..'];
const SIDE = [...SIDE_HEAD, '...occCCccccco..', '...occCCccccco..', '...occsSccccco..', '...ooCCCCCCCoo..', '....opppppppo...', '....opppppppo...'];
const SIDE_FISH = [...SIDE_HEAD, '...occccccccCCso', '...occccccccCCso', '...occccccccco..', '...ooCCCCCCCoo..', '....opppppppo...', '....opppppppo...'];
const LEGS_FRONT = [['...osso..osso...', '...offo..offo...', '...oooo..oooo...'],   // standing
  ['...offo..osso...', '...oooo..offo...', '.........oooo...'],                     // left foot up
  ['...osso..offo...', '...offo..oooo...', '...oooo.........']];                    // right foot up
const LEGS_SIDE = [['.....osssso.....', '.....offfffo....', '.....ooooooo....'],
  ['....osso.osso...', '...offo...offo..', '...ooo.....ooo..'],
  ['....oSSo.osso...', '...offo...offo..', '...ooo.....ooo..']];
const STEP = [0, 1, 0, 2]; // stand, step, stand, other step
// Fishing poses face right (24 px wide for the rod); mirrored when he casts to his left (always so on the pier).
const line = (dot, x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) dot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
const ROD_TIP = { wait: [23, 9], bite: [19, 0] };
// The shop (in Pasar Ikan). Hats and shirts change how he looks; décor appears on the island (DECOR). Cost 0 = his from the start.
const SHOP = [
  { id: 'caping-bambu', kind: 'hat', name: 'Caping Bambu', cost: 0, colour: '#f2c14e', shade: '#c9952e' },
  { id: 'caping-merah', kind: 'hat', name: 'Caping Merah', cost: 30, colour: '#d8433a' },
  { id: 'caping-biru', kind: 'hat', name: 'Caping Biru', cost: 30, colour: '#3f7fd6' },
  { id: 'caping-hijau', kind: 'hat', name: 'Caping Hijau', cost: 30, colour: '#5aa83c' },
  { id: 'caping-putih', kind: 'hat', name: 'Caping Putih', cost: 60, colour: '#f4f1e8' },
  { id: 'caping-ungu', kind: 'hat', name: 'Caping Ungu', cost: 90, colour: '#8a5ad0' },
  { id: 'kaos-biru', kind: 'shirt', name: 'Kaos Biru', cost: 0, colour: '#2f6fd0', shade: '#22509a' },
  { id: 'kaos-merah', kind: 'shirt', name: 'Kaos Merah', cost: 40, colour: '#d8433a' },
  { id: 'kaos-hijau', kind: 'shirt', name: 'Kaos Hijau', cost: 40, colour: '#3f9a4a' },
  { id: 'kaos-oranye', kind: 'shirt', name: 'Kaos Oranye', cost: 40, colour: '#f08a24' },
  { id: 'kaos-putih', kind: 'shirt', name: 'Kaos Putih', cost: 60, colour: '#ecebe4' },
  { id: 'kaos-ungu', kind: 'shirt', name: 'Kaos Ungu', cost: 90, colour: '#7a4fd0' },
  { id: 'kaos-hitam', kind: 'shirt', name: 'Kaos Hitam', cost: 120, colour: '#3a3b44' },
  { id: 'kebun-bunga', kind: 'decor', name: 'Kebun Bunga', cost: 60, where: 'di depan Rumahku' },
  { id: 'lampion', kind: 'decor', name: 'Lampion Dermaga', cost: 90, where: 'di pangkal dermaga' },
  { id: 'bendera', kind: 'decor', name: 'Bendera Merah Putih', cost: 120, where: 'di tengah pulau' },
  { id: 'payung', kind: 'decor', name: 'Payung Pantai', cost: 160, where: 'di pantai barat' },
  { id: 'api-unggun', kind: 'decor', name: 'Api Unggun', cost: 300, where: 'di pantai barat daya' },
  { id: 'jukung', kind: 'decor', name: 'Perahu Jukung', cost: 500, where: 'di dermaga, siap berlayar' },
];
let WALK, FISHING;
// Dress him in the hat and shirt he picked: rebuilds his sprites (at start and when he changes clothes).
function dressKid() {
  const item = (id, dflt) => SHOP.find(i => i.id === id) ?? SHOP.find(i => i.id === dflt);
  const hat = item(state.player.outfit?.hat, 'caping-bambu'), shirt = item(state.player.outfit?.shirt, 'kaos-biru');
  const key = { ...KID, h: hat.colour, H: hat.shade ?? mix(hat.colour, 0, 0.2), c: shirt.colour, C: shirt.shade ?? mix(shirt.colour, 0, 0.28) };
  const kid = (body, legs) => sprite([...body, ...legs], key);
  WALK = { down: LEGS_FRONT.map(l => kid(FRONT, l)), up: LEGS_FRONT.map(l => kid(BACK, l)), right: LEGS_SIDE.map(l => kid(SIDE, l)) };
  FISHING = Object.fromEntries(Object.entries(ROD_TIP).map(([k, [tx, ty]]) => [k, art(24, 24, dot => {
    [...SIDE_FISH, ...LEGS_SIDE[0]].forEach((row, y) => [...row].forEach((ch, x) => { if (key[ch]) dot(x, y, PAL[key[ch]] ?? key[ch]); }));
    line(dot, 14, 15, tx, ty, 'palmTrunk');
  })]));
}
dressKid();

// Island décor from the shop. `at` = the tiles each piece stands on; nothing here blocks walking, and none of it
// sits where bottles, the chest or the float can land. `flat` pieces lie on the ground, so he walks over them.
const FLOWER_BED = art(28, 10, (dot, box) => {
  box(0, 2, 28, 8, 'rail'); box(1, 3, 26, 6, 'woodDark');                      // low wooden edge, dark soil
  for (let x = 2; x < 26; x += 3) { box(x, 6, 1, 2, 'leaf'); dot(x + 1, 7, 'leafLight'); box(x, 3 + (x % 2), 2, 2, ['pink', 'yellow', 'white', 'red'][(x / 3 | 0) % 4]); }
});
const LANTERN = art(8, 24, (dot, box) => {
  box(3, 7, 2, 17, 'woodDark'); box(2, 23, 4, 1, 'rail');                       // post
  box(1, 1, 6, 6, 'red'); box(1, 0, 6, 1, 'redDark'); box(1, 6, 6, 1, 'redDark'); box(3, 2, 2, 3, 'yellow'); // lantern
});
const FLAG = [0, 1].map(k => art(14, 40, (dot, box) => {                        // waves in two frames
  box(1, 0, 2, 40, 'stoneLight'); box(1, 0, 2, 1, 'yellow'); box(0, 38, 4, 2, 'stoneDark');
  for (let x = 3; x < 13; x++) { const w = (x + k * 2) % 4 < 2 ? 0 : 1; box(x, 2 + w, 1, 3, 'red'); box(x, 5 + w, 1, 3, 'white'); }
}));
const UMBRELLA = art(28, 30, (dot, box) => {
  box(4, 24, 20, 6, 'fishB'); for (let x = 4; x < 24; x += 4) box(x, 24, 2, 6, 'white'); // beach towel
  box(13, 6, 2, 22, 'woodDark');                                                  // pole
  for (let y = 0; y < 9; y++) { const hw = Math.round(3 + y * 1.4); for (let x = 14 - hw; x < 14 + hw; x++) dot(x, y, Math.floor((x + 6) / 4) % 2 ? 'white' : 'red'); }
  box(0, 8, 28, 1, 'redDark');
});
const FIRE = [0, 1].map(k => art(16, 16, (dot, box) => {                       // flickers in two frames
  for (const [x, y] of [[1, 12], [4, 14], [8, 14], [12, 14], [14, 12], [1, 9], [14, 9]]) box(x, y, 2, 2, 'stone');
  box(3, 11, 10, 2, 'woodDark'); box(5, 9, 6, 2, 'wood');                          // logs
  for (const [x, y, w, h] of k ? [[6, 2, 2, 7], [8, 4, 2, 5], [5, 5, 1, 4], [10, 6, 1, 3]] : [[7, 3, 2, 6], [5, 5, 2, 4], [9, 4, 1, 5], [10, 7, 1, 2]]) box(x, y, w, h, 'fishA');
  box(7, 7, 2, 3, 'yellow');
}));
const JUKUNG = art(44, 16, (dot, box) => {                                       // outrigger canoe, seen from above
  box(4, 1, 36, 1, 'palmTrunk'); box(4, 14, 36, 1, 'palmTrunk');                   // bamboo floats
  for (const x of [10, 32]) box(x, 1, 1, 14, 'woodDark');                         // cross poles
  for (let x = 2; x < 42; x++) { const hw = Math.max(1, Math.round(4 * Math.sin(Math.PI * (x - 1) / 41))); box(x, 8 - hw, 1, hw * 2, 'wood'); dot(x, 8 - hw, 'woodDark'); dot(x, 7 + hw, 'woodDark'); }
  box(6, 7, 32, 1, 'red'); box(6, 8, 32, 1, 'white'); box(20, 5, 2, 6, 'rail');    // painted stripe, seat
});
// Hutan Bakau: mangrove trees (in the water, so they never block walking) and the observation post.
const MANGROVE = art(24, 30, (dot, box) => {
  for (const [x0, x1] of [[4, 10], [8, 12], [16, 12], [20, 14]]) line(dot, x0, 29, x1, 19, 'woodDark'); // stilt roots
  box(11, 16, 3, 6, 'woodDark');
  for (const [cx, cy, rx, ry] of [[12, 13, 10, 5], [6, 9, 6, 5], [18, 9, 6, 5], [12, 5, 7, 5]]) ball(dot, cx, cy, rx, ry, LEAF);
});
const POST = art(20, 30, (dot, box) => {
  for (const x of [3, 15]) box(x, 18, 2, 12, 'woodDark');                       // stilts
  box(1, 16, 18, 2, 'rail'); box(2, 10, 16, 6, 'wall'); box(8, 11, 4, 5, 'rail'); // floor, walls, door
  for (let y = 2; y < 11; y++) { const hw = Math.round(3 + (y - 2) * 0.9); box(10 - hw, y, hw * 2, 1, y % 2 ? 'thatch' : 'thatchDark'); } // nipah roof
  box(13, 20, 6, 5, 'paper'); box(15, 21, 2, 3, 'leaf');                         // sign with a leaf
});
// The same canoe turned a quarter, for sailing up and down.
const JUKUNG_UP = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: JUKUNG.height, height: JUKUNG.width }), g = c.getContext('2d');
  g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(JUKUNG, 0, 0);
  return c;
})();
const DECOR = {
  'kebun-bunga': { at: [[14, 17]], frames: [FLOWER_BED], flat: true },
  lampion: { at: [[11, 18], [11, 20]], frames: [LANTERN] },
  bendera: { at: [[24, 18]], frames: FLAG },
  payung: { at: [[10, 22]], frames: [UMBRELLA] },
  'api-unggun': { at: [[12, 24]], frames: FIRE },
  jukung: { at: [], frames: [JUKUNG] }, // drawn and sailed by the boat code below
};
const BOBBER = sprite(['.oo.', 'orro', 'owwo', '.oo.'], { o: 'outline', r: 'red', w: 'white' });
// Rangkong, the hornbill guide: perches on the quest board, blinks, and now and then looks the other way.
const BIRD = ['.........oooo.....', '........orrrrooo..', '.......okkorryyyo.', '......okkwkkoyyyyo', '......okkkkkoYyyyo', '.....okkkkkkkoYYo.',
  '....okkkkkkkkoo...', '...okkKKkkkkkko...', '..okkKKKkkkkkko...', '.okkkKKkkkkkko....', 'owwwkkkkkkkko.....', 'owwwokkkkkko......', '.ooo..oyoyo.......'];
const BIRD_KEY = { o: 'outline', k: 'plumage', K: 'plumageLight', w: 'white', r: 'red', y: 'yellow', Y: 'beakShade' };
const RANGKONG = [BIRD, BIRD.map((r, y) => (y === 3 ? r.replace('w', 'k') : r))].map(rows => sprite(rows, BIRD_KEY)); // eyes open, blink
const blitFlip = (img, px, py) => { ctx.save(); ctx.translate(px + img.width * ART, 0); ctx.scale(-1, 1); blit(img, 0, py); ctx.restore(); };

function drawThing(t, px, py, time) {
  if (t.id === 'pasar') blit(MARKET, px - 2 * ART, py - 14 * ART);
  else if (t.id === 'rumah') blit(HOUSE, px - 2 * ART, py - 20 * ART);
  else if (t.id === 'papan') {
    blit(BOARD, px - 2 * ART, py - 10 * ART);
    const bird = RANGKONG[time % 3200 < 160 ? 1 : 0];                    // blinks every few seconds
    (time % 9000 > 6000 ? blitFlip : blit)(bird, px + 5 * ART, py - 10 * ART - 12 * ART); // feet on the board's top edge
  } else if (t.id === 'pos') blit(POST, px - 2 * ART, py + TILE - POST.height * ART);
  else if (t.id === 'mercusuar') {
    const x = px - 2 * ART, y = py - 28 * ART, a = 0.35 + 0.35 * Math.sin(time / 300);
    blit(LIGHTHOUSE, x, y);
    ctx.fillStyle = `rgba(255,250,210,${a})`; ctx.fillRect(x + 7 * ART, y + 6 * ART, 6 * ART, 4 * ART);       // the lamp pulses
    ctx.fillStyle = `rgba(255,235,59,${a / 3})`; ctx.fillRect(x + 4 * ART, y + 4 * ART, 12 * ART, 8 * ART);
  }
}

const drawBottle = (px, py, time) => blit(BOTTLE, px + 5 * ART, py + 4 * ART + Math.round(Math.sin(time / 300)) * ART);
const drawChest = (px, py) => blit(CHEST, px + ART, py + 4 * ART);

function drawPlayer(px, py, time) {
  ctx.fillStyle = 'rgba(0,0,0,.2)'; // shadow, in whole art pixels
  ctx.fillRect(px + 8, py + 26, 16, 2); ctx.fillRect(px + 6, py + 28, 20, 2); ctx.fillRect(px + 8, py + 30, 16, 2);
  const top = py + 30 - 24 * ART; // feet at the bottom row
  if (fishing) {
    const pose = fishing.bite ? 'bite' : 'wait', [tx, ty] = ROD_TIP[pose], [bx, by] = fishing.at;
    const left = fishing.side === 'left', tip = (tx + 0.5) * ART;
    if (left) blitFlip(FISHING[pose], px - 8 * ART, top); else blit(FISHING[pose], px, top);
    const b = by + Math.round(Math.sin(time / 200)) * ART;
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(left ? px + TILE - tip : px + tip, top + (ty + 0.5) * ART); ctx.lineTo(bx, b); ctx.stroke();
    blit(BOBBER, bx - 2 * ART, b - 2 * ART);
    if (fishing.bite) { ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.fillText('!', bx - 3, b - 10); }
    return;
  }
  const f = keysMoving() && !busy && !boat.aboard ? STEP[Math.floor(time / 140) % 4] : 0;
  if (me.dir === 'left') blitFlip(WALK.right[f], px, top); else blit(WALK[me.dir][f], px, top);
}

// ── Main loop ──────────────────────────────────────────────────
const keysMoving = () => ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].some(k => keys.has(k));
let last = performance.now();
function frame(time) {
  const dt = Math.min(50, time - last); last = time;
  if (!busy && !fishing) move(dt);
  const vw = viewW(), vh = viewH();
  const { x: camX, y: camY } = camOffset();
  // Layers 1–2: copy the visible part of the painted ground (the frame sets the water's motion). A whole-pixel
  // source rectangle scaled by a whole number keeps every art pixel the same size on screen.
  ctx.fillStyle = PAL.deep; ctx.fillRect(0, 0, vw, vh);
  const sx = Math.floor(camX / ART), sy = Math.floor(camY / ART);
  const sw = Math.min(GW - sx, Math.ceil(vw / ART) + 1), sh = Math.min(GH - sy, Math.ceil(vh / ART) + 1);
  ctx.drawImage(ground[Math.floor(time / 450) % FRAMES], sx, sy, sw, sh, sx * ART - camX, sy * ART - camY, sw * ART, sh * ART);
  // Layer 3, depth-sorted by where each thing stands. Trees are checked a little past the view's edges, since
  // their canopies reach into the neighbouring tiles.
  const sorted = [];
  const x0 = Math.floor(camX / TILE), y0 = Math.floor(camY / TILE);
  for (let y = y0; y <= y0 + vh / TILE + 2; y++) for (let x = x0 - 1; x <= x0 + vw / TILE + 1; x++) {
    const px = x * TILE - camX, py = y * TILE - camY;
    if (tree(x, y)) sorted.push([(y + 1) * TILE, () => drawTree(px, py, x, y)]);
    if (mangrove(x, y)) sorted.push([(y + 1) * TILE, () => blit(MANGROVE, px - 4 * ART, py + TILE - MANGROVE.height * ART)]);
  }
  for (const t of THINGS) sorted.push([(t.y + t.h) * TILE, () => drawThing(t, t.x * TILE - camX, t.y * TILE - camY, time)]);
  for (const [bx, by] of bottles) sorted.push([(by + 1) * TILE, () => drawBottle(bx * TILE - camX, by * TILE - camY, time)]);
  if (state.player.chest) { const [cx, cy] = state.player.chest; sorted.push([(cy + 1) * TILE, () => drawChest(cx * TILE - camX, cy * TILE - camY)]); }
  for (const id of state.player.owned) { // island décor he bought
    const d = DECOR[id]; if (!d) continue;
    const img = d.frames[Math.floor(time / 400) % d.frames.length];
    for (const [x, y] of d.at) sorted.push([(y + (d.flat ? 0 : 1)) * TILE, () => blit(img, x * TILE + Math.round(8 - img.width / 2) * ART - camX, (y + 1) * TILE - img.height * ART - camY)]);
  }
  const drawMe = (bob = 0) => drawPlayer(snap(me.x - camX), snap(me.y - camY) + bob, time);
  if (hasBoat()) sorted.push([boat.y - (boat.aboard ? 0 : 16), () => { // he stands in it, or it floats beside him
    const img = boat.upright ? JUKUNG_UP : JUKUNG, bob = Math.round(Math.sin(time / 500)) * ART;
    blit(img, snap(boat.x - camX) - (img.width * ART) / 2, snap(boat.y - camY) - (img.height * ART) / 2 + bob);
    if (boat.aboard) drawMe(bob);
  }]);
  if (!boat.aboard) sorted.push([me.y + 30, () => drawMe()]);
  sorted.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  const [r, g, b, a] = daylight(); // the light follows the laptop's clock
  if (a > 0.005) { ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`; ctx.fillRect(0, 0, vw, vh); }
  showHint();
  requestAnimationFrame(frame);
}
function move(dt) {
  let dx = 0, dy = 0; const v = (boat.aboard ? 0.2 : 0.16) * dt;
  if (keys.has('arrowleft') || keys.has('a')) { dx -= v; me.dir = 'left'; }
  if (keys.has('arrowright') || keys.has('d')) { dx += v; me.dir = 'right'; }
  if (keys.has('arrowup') || keys.has('w')) { dy -= v; me.dir = 'up'; }
  if (keys.has('arrowdown') || keys.has('s')) { dy += v; me.dir = 'down'; }
  if (boat.aboard) return sail(dx, dy);
  if (canStand(me.x + dx, me.y)) me.x += dx;
  if (canStand(me.x, me.y + dy)) me.y += dy;
}
// Feet must be on a walkable tile AND, on land, inside the drawn shoreline (tiles alone would let him
// stand up to half a tile out on the water). The dock and bridge are walkable over water.
function canStand(x, y) {
  const fx = x + 16, fy = y + 26, tx = Math.floor(fx / TILE), ty = Math.floor(fy / TILE);
  return walkable(tx, ty) && (['dock', 'bridge'].includes(at(tx, ty)) || onLand(fx, fy)) &&
    !(tree(tx, ty) && Math.abs(fx - tx * TILE - 16) < 7 && fy - ty * TILE > 20); // only the trunk blocks
}
const onLand = (px, py) => ISLANDS.some(i => isl(px / TILE - 0.5, py / TILE - 0.5, i.cx, i.cy, i.rx, i.ry) < i.ring.sand);

// ── Boat: the Perahu Jukung from the shop. P boards it and gets off; the walking keys steer it. ──
// It isn't saved: when the game is reopened he starts on the island and the boat is back at the pier.
const BOAT_R = 22; // room the hull needs around its centre; the bow may slide onto the sand, like a beached canoe
const boat = { x: 7 * TILE, y: 20.75 * TILE, aboard: false, upright: false }; // moored at the inner end of the west pier
const hasBoat = () => state.player.owned.includes('jukung');
const water = (px, py) => {
  const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  return px >= 0 && py >= 0 && x < W && y < H && !['dock', 'bridge'].includes(at(x, y)) && !mangrove(x, y) && !onLand(px, py);
};
const canFloat = (x, y) => [0, 1, 2, 3, 4, 5, 6, 7].every(i => water(x + BOAT_R * Math.cos(i * Math.PI / 4), y + BOAT_R * Math.sin(i * Math.PI / 4)));
function sail(dx, dy) {
  if (dx || dy) boat.upright = !dx;
  if (canFloat(boat.x + dx, boat.y)) boat.x += dx;
  if (canFloat(boat.x, boat.y + dy)) boat.y += dy;
  me.x = boat.x - 16; me.y = boat.y - 28; // he stands in the middle, so the camera follows as usual
}
// The closest place to step off: any beach, pier or bridge within reach. Null in open water.
function landing() {
  for (let r = BOAT_R; r <= 58; r += 6) for (let i = 0; i < 24; i++) {
    const x = boat.x + r * Math.cos(i * Math.PI / 12) - 16, y = boat.y + r * Math.sin(i * Math.PI / 12) - 26;
    if (canStand(x, y)) return [x, y];
  }
  return null;
}
const boatHint = () => boat.aboard ? (landing() ? 'P: turun dari perahu' : '')
  : hasBoat() && Math.hypot(me.x + 16 - boat.x, me.y + 26 - boat.y) <= 60 ? 'P: naik perahu' : '';
function toggleBoat() {
  if (fishing || !boatHint()) return;
  if (boat.aboard) { [me.x, me.y] = landing(); boat.aboard = false; } else { boat.aboard = true; sail(0, 0); }
}
const tileOfMe = () => [Math.floor((me.x + 16) / TILE), Math.floor((me.y + 26) / TILE)];
const near = (x, y, r = 1.6) => { const [mx, my] = tileOfMe(); return Math.hypot(mx - x, my - y) <= r; };

// What Space would do right here.
function context() {
  if (boat.aboard) return { do: 'fish', text: 'Spasi: lempar kail dari perahu' };
  const [mx, my] = tileOfMe();
  if (at(mx, my) === 'dock' && ['deep', 'shallow'].some(w => [at(mx - 1, my), at(mx, my - 1), at(mx, my + 1)].includes(w)) && mx <= 6) return { do: 'fish', text: 'Spasi: lempar kail di Teluk Bilangan' };
  const b = bottles.findIndex(([x, y]) => near(x, y, 1.2));
  if (b >= 0) return { do: 'bottle', i: b, text: 'Spasi: buka botol pesan' };
  if (state.player.chest && near(...state.player.chest, 1.2)) return { do: 'chest', text: 'Spasi: buka peti harta karun' };
  for (const t of THINGS) if (near(t.x + t.w / 2 - 0.5, t.y + t.h, 1.6)) return { do: t.id, text: `Spasi: ${t.label}` };
  return null;
}
function showHint() {
  const h = document.getElementById('hint'), text = busy || fishing ? '' : [context()?.text, boatHint()].filter(Boolean).join(' · ');
  h.style.display = text ? 'block' : 'none'; h.textContent = text;
}
function interact() {
  const c = context(); if (!c) return;
  if (c.do === 'fish') cast();
  else if (c.do === 'bottle') openBottle(c.i);
  else if (c.do === 'chest') openChest();
  else if (c.do === 'pasar') openMarket();
  else if (c.do === 'papan') openQuests();
  else if (c.do === 'mercusuar' || c.do === 'rumah') openBook();
  else if (c.do === 'pos') openIpas();
}

// ── Fishing (math) ─────────────────────────────────────────────
let fishing = null;
function cast() {
  const rod = RODS[state.player.rod - 1];
  if (state.player.bag.length >= rod.bag) return toast('Tasmu penuh! Jual dulu di Pasar Ikan.');
  const [mx, my] = tileOfMe();
  // On the pier, aim up and to the left: from any fishing spot there that tile is open water, never the planks.
  const spot = boat.aboard ? boatCast() : { x: (mx - 2) * TILE + 16, y: (my - 1) * TILE + 16, side: 'left' };
  if (!spot) return toast('Di sini terlalu sempit. Geser perahumu sedikit, lalu lempar lagi.');
  fishing = { at: [spot.x - camOffset().x, spot.y - camOffset().y], side: spot.side, bite: false };
  const wait = rod.bite[0] + Math.random() * (rod.bite[1] - rod.bite[0]);
  setTimeout(() => { if (!fishing) return; fishing.bite = true; setTimeout(reel, 600); }, wait);
}
// From the boat: cast to the side he faces, or the other side if land is in the way.
function boatCast() {
  for (const side of me.dir === 'right' ? ['right', 'left'] : ['left', 'right']) for (const dy of [-12, 28, -52]) {
    const x = boat.x + (side === 'left' ? -76 : 76), y = boat.y + dy;
    if (water(x, y)) return { x, y, side };
  }
  return null;
}
// Camera, snapped to whole device pixels: tiles then land exactly on the pixel grid, so edges stay crisp
// and no background shows through as seams between tiles.
const snap = v => Math.round(v * scale) / scale;
const camOffset = () => ({
  x: snap(Math.max(0, Math.min(W * TILE - viewW(), me.x + 16 - viewW() / 2))),
  y: snap(Math.max(0, Math.min(H * TILE - viewH(), me.y + 16 - viewH() / 2))),
});
function reel() {
  const pick = pickMath(state, TEMPLATES, today, session);
  const q = generate(pick.unit.id);
  ask({ q, unit: pick.unit, mode: pick.mode, due: pick.due, kind: 'math', title: 'Ikan menggigit! Jawab untuk menariknya.' }, ok => {
    fishing = null;
    if (!ok) return;
    const sp = pickSpecies(q.level), isNew = !state.player.book[sp.id]; // harder question → rarer species
    state.player.bag.push({ species: sp.id, tier: sp.tier });
    state.player.book[sp.id] = (state.player.book[sp.id] ?? 0) + 1;
    bump('ikan'); save();
    toast(`${isNew ? 'Spesies baru! ' : ''}Kamu menangkap ${sp.name} (${TIER_NAMES[sp.tier]})! 🎣`, fishImg(sp.id, 2));
  });
}

// ── Bottles (Bahasa) ───────────────────────────────────────────
function openBottle(i) {
  const pick = pickPassage(state, passages, today, session);
  if (!pick) { bottles.splice(i, 1); return toast('Botol ini kosong. Besok ada botol baru!'); }
  bottles.splice(i, 1);
  let k = 0, right = 0;
  const next = () => {
    if (k >= pick.asks.length) {
      close();
      if (pick.asks[0].mode !== 'retry') bump('botol');
      save();
      return toast(`Botol selesai: ${right} dari ${pick.asks.length} benar. +${right} 🗺️`);
    }
    const { item, mode } = pick.asks[k++];
    ask({ q: item, unit: item, mode, kind: 'bahasa', passage: pick.passage, title: `Botol Pesan · soal ${k} dari ${pick.asks.length}` }, ok => {
      if (ok) { right++; gainMap(); }
      next();
    }, true);
  };
  next();
}
function gainMap() {
  state.player.maps++;
  if (state.player.maps % MAPS_PER_CHEST === 0 && !state.player.chest) {
    state.player.chest = SAND[Math.floor(Math.random() * SAND.length)];
    toast('Peta harta lengkap! Cari peti di pantai. 🗺️');
  }
}
function openChest() {
  state.player.chest = null; state.player.coins += 60; save();
  toast('Harta karun! +60 🪙');
}

// ── The question card: the exam layout, wrapped by the game ────
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Stack fractions so "1 1/2" can't be read as "11/2".
const fr = s => esc(s).replace(/(\d+) (\d+)\/(\d+)|(\d+)\/(\d+)/g, (m, w, n, d, n2, d2) =>
  `${w ? w + '&#8202;' : ''}<span class="frac"><span>${n ?? n2}</span><span>${d ?? d2}</span></span>`);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const box = document.getElementById('box'), overlay = document.getElementById('overlay');
// Open at the top, so a reading passage is seen before its question.
const open = html => { busy = true; box.innerHTML = html; overlay.classList.add('open'); box.querySelector('button, input')?.focus({ preventScroll: true }); box.scrollTop = 0; };
const close = () => { overlay.classList.remove('open'); busy = false; };

function ask(ctxQ, done, keepOpen = false) {
  const { q, kind, passage, title } = ctxQ;
  const T = kind === 'math' ? fr : esc;
  const opts = q.options ? shuffle(q.options).map((o, i) => ({ ...o, L: 'ABCDE'[i] })) : null;
  const multi = q.format === 'pgk_mcma';
  const body = q.format === 'pgk_kategori'
    ? `<table class="kat"><tr><th>Pernyataan</th>${q.labels.map(l => `<th>${esc(l)}</th>`).join('')}</tr>${q.statements.map((s, i) =>
        `<tr><td>${T(s.text)}</td>${q.labels.map(l => `<td class="c"><input type="radio" name="s${i}" value="${esc(l)}" aria-label="${esc(l)}"></td>`).join('')}</tr>`).join('')}</table>`
    : `<div class="opts">${opts.map(o => `<button class="opt" data-id="${o.id}">${multi ? '<input type="checkbox" tabindex="-1">' : ''}<span class="L">${o.L}.</span><span>${T(o.text)}</span></button>`).join('')}</div>`;
  const needsSubmit = multi || q.format === 'pgk_kategori';
  const question = `<p class="stem">${T(q.stem)}</p>${kind === 'math' && q.figure ? `<div class="figure">${q.figure}</div>` : ''}${multi ? `<p class="sub">Pilih semua jawaban yang benar, lalu tekan ${kind === 'math' ? 'Tarik' : 'Jawab'}.</p>` : ''}${body}
    <div class="actions">${needsSubmit ? `<button class="btn" id="submit">${kind === 'math' ? 'Tarik!' : 'Jawab'}</button>` : ''}</div><div id="after"></div>`;
  open(`<h2>${esc(title)}</h2><p class="sub">Baca dengan teliti: jawaban salah −${penaltyFor(q.level)} 🪙</p>` + (passage
    ? `<div class="cols"><div class="passage"><h3>${esc(passage.title)}</h3>${esc(passage.body)}</div><div>${question}</div></div>`
    : question));

  const chosen = new Set();
  box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (b.disabled) return;
    if (!multi) return finish(new Set([b.dataset.id]));
    const on = !chosen.has(b.dataset.id); on ? chosen.add(b.dataset.id) : chosen.delete(b.dataset.id);
    b.classList.toggle('sel', on); b.querySelector('input').checked = on;
  });
  const submit = box.querySelector('#submit');
  if (submit) submit.onclick = () => {
    if (q.format === 'pgk_kategori') {
      const picks = q.statements.map((_, i) => box.querySelector(`input[name=s${i}]:checked`)?.value);
      if (picks.includes(undefined)) return toast('Jawab semua pernyataan dulu, ya.');
      finish(picks);
    } else if (chosen.size) finish(chosen);
  };

  function finish(answer) {
    let ok;
    if (q.format === 'pgk_kategori') {
      ok = q.statements.every((s, i) => s.answer === answer[i]);
      box.querySelectorAll('input').forEach(i => { i.disabled = true; });
      q.statements.forEach((s, i) => box.querySelector(`input[name=s${i}][value="${CSS.escape(s.answer)}"]`).closest('td').classList.add(answer[i] === s.answer ? 'right' : 'wrong'));
    } else {
      ok = answer.size === q.answer.length && q.answer.every(a => answer.has(a));
      box.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (q.answer.includes(b.dataset.id)) b.classList.add('right'); else if (answer.has(b.dataset.id)) b.classList.add('wrong'); });
    }
    if (submit) submit.remove();
    const lost = ok ? 0 : Math.min(penaltyFor(q.level), state.player.coins); // coins never go below 0
    state.player.coins -= lost;
    // Snapshot so "Laporkan soal" can undo this answer (a wrong key must not count against him).
    const undo = structuredClone({ q: state.q[ctxQ.unit.id], m: state.mastered, t: state.topics[ctxQ.unit.topicKey], d: dayEntry(state, today) });
    record(state, ctxQ.unit, ok, today, ctxQ.mode);
    session.count++; if (ctxQ.due) session.dueCount++;
    session.recent = [ctxQ.unit.id, ...session.recent].slice(0, 3);
    if (!ok && ctxQ.mode !== 'retry') session.retry.push({ kind, unit: ctxQ.unit, passage, at: session.count });
    save();
    box.querySelector('#after').innerHTML = `<div class="result ${ok ? 'good' : 'bad'}"><b>${ok ? (kind === 'math' ? 'Dapat! 🎣' : kind === 'ipas' ? `Benar! +${IPAS_REWARD} 🪙` : 'Benar! 🗺️') : (kind === 'math' ? 'Yah, ikannya lepas…' : 'Belum tepat.')}${lost ? ` −${lost} 🪙` : ''}</b>
      <div>${T(q.explanation)}</div></div>
      <div class="actions"><button class="btn" id="next">Lanjut</button><button class="link" id="flag">Laporkan soal ini salah</button></div>`;
    hud();
    box.querySelector('#next').focus();
    box.querySelector('#next').onclick = () => { if (!keepOpen) close(); done(ok); };
    box.querySelector('#flag').onclick = () => {
      if (undo.q) state.q[ctxQ.unit.id] = undo.q; else delete state.q[ctxQ.unit.id];
      state.mastered = undo.m; state.topics[ctxQ.unit.topicKey] = undo.t;
      Object.assign(dayEntry(state, today), undo.d);
      state.player.coins += lost; // a faulty question must not cost him coins
      state.flags.push(ctxQ.unit.id);
      (state.flagLog ??= []).push({ id: ctxQ.unit.id, stem: q.stem, d: today });
      session.retry = session.retry.filter(r => r.unit.id !== ctxQ.unit.id);
      save(); toast('Terima kasih! Soal ini tidak akan muncul lagi.');
      if (!keepOpen) close(); done(false);
    };
  }
}

// ── Market, book, quests ─────────────────────────────────
function openMarket() {
  const bag = state.player.bag, total = bag.reduce((s, f) => s + PRICE[f.tier ?? f.level], 0), rod = state.player.rod;
  const nextRod = RODS[rod];
  open(`<h2>Pasar Ikan</h2><p class="sub">Tasmu berisi ${bag.length} ikan.</p>
    <div class="row"><span>Jual semua ikan</span><button class="btn" id="sell" ${bag.length ? '' : 'disabled'}>Jual · ${total} 🪙</button></div>
    <div class="row"><span>Joranmu: <b>${RODS[rod - 1].name}</b> (tas ${RODS[rod - 1].bag} ikan)</span>
      ${nextRod ? `<button class="btn alt" id="buy" ${state.player.coins >= nextRod.cost ? '' : 'disabled'}>Beli ${nextRod.name} · ${nextRod.cost} 🪙</button>` : '<span>Joran terbaik! ⭐</span>'}</div>
    ${nextRod ? `<p class="sub">${nextRod.name}: tas ${nextRod.bag} ikan dan ikan lebih cepat menggigit.</p>` : ''}
    <div class="row"><span>Toko: caping, kaos dan hiasan pulau</span><button class="btn alt" id="shop">Buka Toko 🛍️</button></div>
    <div class="actions"><button class="btn alt" id="x">Tutup</button></div>`);
  box.querySelector('#x').onclick = close;
  box.querySelector('#shop').onclick = openShop;
  const sell = box.querySelector('#sell');
  if (sell) sell.onclick = () => { state.player.coins += total; state.player.bag = []; bump('jual'); save(); close(); toast(`Terjual! +${total} 🪙`); };
  const buy = box.querySelector('#buy');
  if (buy) buy.onclick = () => { state.player.coins -= nextRod.cost; state.player.rod++; save(); close(); toast(`Kamu membeli ${nextRod.name}! 🎣`); };
}

// Fish sprites for the book and the catch pop-up. Shapes and colours come from species.js.
const fishArt = {};
// <img> markup for a species, scaled up `k` times with crisp pixels; `hidden` = a grey shape for one not caught yet.
function fishImg(id, k = 3, hidden = false) {
  const key = id + (hidden ? '?' : '');
  if (!fishArt[key]) {
    const sp = SPECIES_BY_ID[id], c = sp.colour, g = '#a9b0bb';
    const tones = hidden ? { b: g, d: g, l: g, a: g, e: g } : { b: c, d: mix(c, 0, 0.3), l: mix(c, 255, 0.35), a: sp.accent || mix(c, 0, 0.45), e: 'outline' };
    fishArt[key] = sprite(pixels(sp), { o: 'outline', ...tones }).toDataURL();
  }
  return `<img class="fish" src="${fishArt[key]}" width="${24 * k}" height="${14 * k}" alt="">`;
}
function openBook(tier = 1) {
  const book = state.player.book, caught = sp => (book[sp.id] ?? 0) > 0, inTier = t => SPECIES.filter(sp => sp.tier === t);
  const mastered = topic => TEMPLATES.filter(t => t.topic === topic && state.mastered.includes(t.id)).length;
  const total = topic => TEMPLATES.filter(t => t.topic === topic).length;
  const read = passages.filter(p => p.items.some(i => state.q[i.id] || state.mastered.includes(i.id))).length;
  open(`<h2>Buku Tangkapan</h2><p class="sub">Soal yang lebih sulit memberi ikan yang lebih langka.</p>
    <div class="tabs">${[1, 2, 3].map(t => `<button class="tab ${t === tier ? 'on' : ''}" data-t="${t}">${TIER_NAMES[t]} · ${inTier(t).filter(caught).length}/${inTier(t).length}</button>`).join('')}</div>
    <div class="grid">${inTier(tier).map(sp => caught(sp)
      ? `<div class="card">${fishImg(sp.id)}<div><b>${sp.name}</b></div><div class="sub">${book[sp.id]}× tertangkap</div></div>`
      : `<div class="card dim">${fishImg(sp.id, 3, true)}<div><b>???</b></div></div>`).join('')}</div>
    <h3>Penguasaan topik matematika</h3>
    ${Object.entries(TOPIC_NAMES).map(([t, name]) => `<div class="row"><span>${name}</span><div class="bar" style="width:140px" title="Dikuasai"><i style="width:${(100 * mastered(t)) / total(t)}%"></i></div></div>`).join('')}
    <p class="sub" style="margin-top:14px">📜 Kisah yang sudah dibaca: <b>${read}</b> · 🗺️ Potongan peta: <b>${state.player.maps}</b></p>
    <div class="actions"><button class="btn alt" id="x">Tutup</button></div>`);
  box.querySelectorAll('.tab').forEach(b => { b.onclick = () => openBook(Number(b.dataset.t)); });
  box.querySelector('#x').onclick = close;
}

// The shop: spend coins on clothes (he picks what to wear) and island décor (stays on the island for good).
function openShop() {
  const p = state.player, has = i => i.cost === 0 || p.owned.includes(i.id);
  const buyBtn = i => `<button class="btn" data-buy="${i.id}" ${p.coins >= i.cost ? '' : 'disabled'}>Beli · ${i.cost} 🪙</button>`;
  const row = i => {
    const pic = i.kind === 'decor' ? `<img class="fish" src="${DECOR[i.id].frames[0].toDataURL()}" width="${DECOR[i.id].frames[0].width * 2}" alt="">` : `<i class="swatch" style="background:${i.colour}"></i>`;
    const act = i.kind === 'decor' ? (has(i) ? '<span>Terpasang ✓</span>' : buyBtn(i))
      : p.outfit[i.kind] === i.id ? '<span>Dipakai ✓</span>' : has(i) ? `<button class="btn alt" data-wear="${i.id}">Pakai</button>` : buyBtn(i);
    return `<div class="row"><span>${pic}${i.name}${i.where ? ` <span class="sub">(${i.where})</span>` : ''}</span>${act}</div>`;
  };
  const list = kind => SHOP.filter(i => i.kind === kind).map(row).join('');
  open(`<h2>Toko Pulau 🛍️</h2><p class="sub">Koinmu: <b>${p.coins} 🪙</b>. Barang yang sudah dibeli tetap milikmu.</p>
    <h3>Caping</h3>${list('hat')}<h3>Kaos</h3>${list('shirt')}<h3>Hiasan pulau</h3>${list('decor')}
    <div class="actions"><button class="btn alt" id="back">Kembali ke pasar</button><button class="btn alt" id="x">Tutup</button></div>`);
  box.querySelector('#x').onclick = close;
  box.querySelector('#back').onclick = openMarket;
  box.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => {
    const i = SHOP.find(x => x.id === b.dataset.buy);
    if (p.coins < i.cost) return;
    p.coins -= i.cost; p.owned.push(i.id);
    if (i.kind !== 'decor') { p.outfit[i.kind] = i.id; dressKid(); }
    save(); openShop(); toast(i.kind === 'decor' ? `${i.name} dipasang ${i.where}! ✨` : `Kamu memakai ${i.name}! ✨`);
  }; });
  box.querySelectorAll('[data-wear]').forEach(b => { b.onclick = () => {
    const i = SHOP.find(x => x.id === b.dataset.wear);
    p.outfit[i.kind] = i.id; dressKid(); save(); openShop();
  }; });
}

// Hutan Bakau: IPAS cards (Phase 3), from the chapters of his kelas VI book. Same rhythm as a bottle: read a short
// card, answer its questions. Each right answer pays IPAS_REWARD coins; wrong ones cost coins as everywhere else.
const IPAS_REWARD = 5;
function openIpas() {
  if (!cards.length) {
    open(`<h2>Pos Pengamatan Hutan Bakau 🌿</h2><p>Kartu IPAS sedang disiapkan. Segera hadir!</p>
      <div class="actions"><button class="btn alt" id="x">Tutup</button></div>`);
    return void (box.querySelector('#x').onclick = close);
  }
  const pick = pickPassage(state, cards, today, session, Math.random, 'newIpas', 'ipas');
  if (!pick) return toast('Kartu IPAS hari ini sudah selesai. Datang lagi besok!');
  let k = 0, right = 0;
  const next = () => {
    if (k >= pick.asks.length) { close(); save(); return toast(`Kartu selesai: ${right} dari ${pick.asks.length} benar. +${right * IPAS_REWARD} 🪙`); }
    const { item, mode } = pick.asks[k++];
    ask({ q: item, unit: item, mode, kind: 'ipas', passage: pick.passage, title: `Kartu IPAS · soal ${k} dari ${pick.asks.length}` }, ok => {
      if (ok) { right++; state.player.coins += IPAS_REWARD; }
      next();
    }, true);
  };
  next();
}

const questList = () => quests(state, today, passagesLeftToday(state, passages, today) + (state.quest.prog.botol ?? 0));
function bump(id) {
  if (!loaded) return; // ponytail: quest sizes depend on today's bottles; a catch in the first second of loading isn't counted
  const qs0 = questList(); // also starts today's quests if this is the first action of the day
  state.quest.prog[id] = (state.quest.prog[id] ?? 0) + 1;
  const qs = qs0.map(q => ({ ...q, prog: Math.min(q.target, state.quest.prog[q.id] ?? 0) }));
  if (!state.quest.paid && qs.every(q => q.prog >= q.target)) { state.quest.paid = true; state.player.coins += 50; toast('Semua tugas hari ini selesai! +50 🪙'); }
  save();
}
function openQuests() {
  const qs = questList();
  open(`<h2>Papan Tugas</h2><p class="sub">Rangkong berkata: “Selesaikan semua tugas hari ini untuk hadiah 50 🪙!”</p>
    ${qs.map(q => `<div class="row"><span>${q.prog >= q.target ? '✅' : '⬜'} ${esc(q.text)}</span><span>${q.prog}/${q.target}</span></div>`).join('')}
    <p class="sub" style="margin-top:12px">Botol pesan muncul di pantai. Kail dilempar dari ujung dermaga di barat. Punya Perahu Jukung? Tekan P di dekatnya untuk berlayar. Tekan B untuk Buku Tangkapan.</p>
    <div class="actions"><button class="btn alt" id="x">Tutup</button></div>`);
  box.querySelector('#x').onclick = close;
}

// ── Time of day: the island's light follows the laptop's clock (cosmetic; play never stops) ──
// Key points [hour, r, g, b, alpha] of the tint laid over the world; between them the tint blends smoothly.
const LIGHT = [[0, 20, 30, 80, 0.32], [5, 20, 30, 80, 0.32], [6.5, 255, 170, 90, 0.12], [9, 255, 255, 255, 0], [15, 255, 255, 255, 0],
  [17, 255, 140, 50, 0.18], [18.5, 180, 80, 90, 0.22], [19.5, 20, 30, 80, 0.32], [24, 20, 30, 80, 0.32]];
const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function daylight(h = hourNow()) {
  const i = LIGHT.findIndex(k => k[0] > h), [h0, ...a] = LIGHT[i - 1], [h1, ...b] = LIGHT[i], t = (h - h0) / (h1 - h0);
  return a.map((v, j) => v + (b[j] - v) * t);
}
const timeOfDay = (h = hourNow()) => (h < 5 ? '🌙 Malam' : h < 11 ? '🌅 Pagi' : h < 15 ? '☀️ Siang' : h < 18 ? '🌇 Sore' : '🌙 Malam');

// ── HUD, toast, time ───────────────────────────────────────────
const minutesToday = () => dayEntry(state, today).min;
function hud() {
  document.getElementById('coins').textContent = `🪙 ${state.player.coins}`;
  document.getElementById('bag').textContent = `🎒 ${state.player.bag.length}/${RODS[state.player.rod - 1].bag}`;
  document.getElementById('maps').textContent = `🗺️ ${state.player.maps % MAPS_PER_CHEST}/${MAPS_PER_CHEST}`;
  document.getElementById('clock').textContent = `${timeOfDay()} · ⏳ ${Math.floor(minutesToday())} menit`;
}
let toastTimer;
// icon: our own <img> markup (never text from outside); msg is added as plain text.
function toast(msg, icon = '') { const t = document.getElementById('toast'); t.innerHTML = icon; t.append(msg); t.style.display = 'block'; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none'; }, 3000); hud(); }
// Count play time every 15 s while the tab is visible and he touched a key in the last 2 minutes. There is no daily
// limit: minutes are only counted for the parent view and the streak.
setInterval(() => {
  if (document.hidden || Date.now() - lastInput > 120000) return;
  dayEntry(state, today).min += 0.25; save();
}, 15000);
setInterval(hud, 1000);
hud();
requestAnimationFrame(frame);
