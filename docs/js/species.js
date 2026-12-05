// Sea life he can catch: one table, not tied to math topics. Rarity follows question difficulty (pickSpecies).
// Pure: no DOM. game.js turns `pixels()` into sprites for the book and the catch pop-up.
//
// To add a species, add one row: [name, tier, look, colour, accent?, pattern?, id?]
//   tier    1 Biasa · 2 Langka · 3 Sangat langka
//   look    a body shape from LOOKS below (add a new one there if none fits)
//   colour  body colour; accent = pattern colour (defaults to a darker body colour)
//   pattern '' · 'garis' (vertical bands) · 'totol' (spots) · 'belang' (a stripe along the body)
// Catches are saved by id, made from the name. NEVER rename a row that has shipped; to change the name
// he sees, first copy its current id into the 7th column.
// Protected Indonesian species (penyu, hiu paus, pari manta, dugong, napoleon, kima, kuda laut, raja laut …)
// are left out on purpose: the game sells its catch, and those must not be caught or sold.

export const TIER_NAMES = ['', 'Biasa', 'Langka', 'Sangat langka'];

const ROWS = [
  // The first nine fish of the game, kept under their old ids so catches already in his book still count.
  ['Ikan Kembar', 1, 'kembar', '#ff8a65', '', '', 'pecahan_senilai'],
  ['Kakap Timbang', 1, 'kakap', '#e57373', '', '', 'banding_pecahan'],
  ['Belut Persen', 1, 'belut', '#9575cd', '', '', 'bentuk_pecahan'],
  ['Tongkol Hitung', 1, 'tongkol', '#4fc3f7', '', '', 'operasi_cacah'],
  ['Pari Pecahan', 1, 'pari', '#4db6ac', '', '', 'operasi_pecahan'],
  ['Kepiting Kelipatan', 1, 'kepiting', '#f06292', '', '', 'kpk_fpb'],
  ['Ikan Pita Meter', 1, 'pita', '#aed581', '', '', 'konversi_panjang'],
  ['Kerapu Kilo', 1, 'kerapu', '#a1887f', '', '', 'konversi_berat'],
  ['Udang Jam', 1, 'udang', '#ffb74d', '', '', 'konversi_waktu'],

  // ── Biasa (level-1 questions) ──
  ['Ikan kembung lelaki', 1, 'ikan', '#5b8db8', '#2f5d86', 'belang'],
  ['Ikan kembung perempuan', 1, 'ikan', '#6a9bc0'],
  ['Ikan layang', 1, 'ikan', '#4f7fa8', '#d8b84a', 'belang'],
  ['Ikan layang deles', 1, 'ikan', '#4a78a0'],
  ['Ikan selar kuning', 1, 'ikan', '#7fa3b8', '#f0c93c', 'belang'],
  ['Ikan selar bentong', 1, 'ikan', '#8aa8bf'],
  ['Ikan selar como', 1, 'ikan', '#93adbf', '#5d7a8f', 'garis'],
  ['Ikan lemuru', 1, 'ikan', '#7c9cb5'],
  ['Ikan tembang', 1, 'ikan', '#9ab3c4'],
  ['Ikan sarden', 1, 'ikan', '#8faabd', '#5a7890', 'belang'],
  ['Ikan selanget', 1, 'ikan', '#a9b8c2'],
  ['Ikan siro', 1, 'ikan', '#9cb2c2', '#6c8596', 'belang'],
  ['Ikan teri nasi', 1, 'ikan', '#c9d6dc', '#8fa7b3', 'belang'],
  ['Ikan teri jengki', 1, 'ikan', '#b8c8d0', '#6f8a99', 'belang'],
  ['Ikan japuh', 1, 'ikan', '#8fb0c4'],
  ['Ikan bandeng', 1, 'ikan', '#b7c4cc'],
  ['Ikan belanak', 1, 'ikan', '#9aa7ad', '#6d7a80', 'belang'],
  ['Ikan julung-julung', 1, 'pita', '#7fb7c9'],
  ['Ikan cendro', 1, 'pita', '#6aa6a0'],
  ['Ikan layur', 1, 'pita', '#c8d3da'],
  ['Ikan bulu ayam', 1, 'pita', '#d6dde1'],
  ['Ikan kurisi', 1, 'ikan', '#e8869a', '#f2d24b', 'belang'],
  ['Ikan kuniran', 1, 'ikan', '#e3c9a8', '#e0a43a', 'belang'],
  ['Ikan biji nangka', 1, 'ikan', '#e6a57e', '#c9603e', 'totol'],
  ['Ikan swanggi', 1, 'pipih', '#d9473f'],
  ['Ikan gulamah', 1, 'ikan', '#c2b6a0'],
  ['Ikan tigawaja', 1, 'ikan', '#b9a98d', '#8a7a60', 'totol'],
  ['Ikan peperek', 1, 'pipih', '#c8d2d8'],
  ['Ikan sebelah', 1, 'pipih', '#a58b6c', '#7a6247', 'totol'],
  ['Ikan lidah', 1, 'pipih', '#b49a7a', '#8a7050', 'totol'],
  ['Ikan manyung', 1, 'ikan', '#8a8f96'],
  ['Ikan sembilang', 1, 'belut', '#6b6e74', '#c9ccd0', 'belang'],
  ['Ikan beloso', 1, 'ikan', '#b59b7a', '#7d6548', 'totol'],
  ['Ikan nomei', 1, 'ikan', '#dfe3e6'],
  ['Ikan tetengkek', 1, 'ikan', '#7f9fb2', '#e2b44b', 'belang'],
  ['Ikan sunglir', 1, 'ikan', '#6c9fb8', '#f2d15c', 'belang'],
  ['Ikan bobara', 1, 'pipih', '#9fb3bf'],
  ['Ikan kakap putih', 1, 'kakap', '#b9c3c9'],
  ['Ikan kerapu lumpur', 1, 'kerapu', '#8a7a5c'],
  ['Ikan baronang lingkis', 1, 'pipih', '#9c9b6e', '#6e6c48', 'totol'],
  ['Ikan lencam', 1, 'kakap', '#9aa0a0'],
  ['Ikan katamba', 1, 'kakap', '#b8a888'],
  ['Ikan sikuda', 1, 'kakap', '#a8b0a0', '#7a8270', 'garis'],
  ['Ikan ekor kuning', 1, 'ikan', '#5f8fd0', '#f3d03e', 'belang'],
  ['Ikan pisang-pisang', 1, 'ikan', '#6fa0d8', '#f2c94c', 'belang'],
  ['Ikan lolosi', 1, 'ikan', '#e07a5f', '#f2c94c', 'belang'],
  ['Ikan gerot-gerot', 1, 'kakap', '#b3b0a8', '#5a5852', 'garis'],
  ['Ikan kerong-kerong', 1, 'ikan', '#c9c3ad', '#4b4a45', 'belang'],
  ['Ikan kuro', 1, 'ikan', '#b8bcc0'],
  ['Ikan betok laut', 1, 'pipih', '#4f7fd0'],
  ['Ikan betok biru', 1, 'pipih', '#3f7fd6', '#2a5aa8', 'belang'],
  ['Ikan dakocan', 1, 'pipih', '#3a3f4a', '#f4f4f4', 'garis'],
  ['Ikan sersan mayor', 1, 'pipih', '#e8e2a0', '#2b2b33', 'garis'],
  ['Ikan glodok', 1, 'ikan', '#7a7f68', '#4f5444', 'totol'],
  ['Ikan sumpit', 1, 'pipih', '#e8e2c8', '#3a3a3a', 'garis'],
  ['Ikan ketang-ketang', 1, 'pipih', '#8f9a6a', '#4f5a36', 'totol'],
  ['Ikan kapas-kapas', 1, 'pipih', '#d6dde2'],
  ['Cumi-cumi', 1, 'cumi', '#e9c7c0'],
  ['Sotong', 1, 'cumi', '#c9a78f', '#8f6f55', 'totol'],
  ['Udang putih', 1, 'udang', '#e8dccb'],
  ['Udang vaname', 1, 'udang', '#e3c2b0'],
  ['Udang windu', 1, 'udang', '#6d6f5e', '#2f3128', 'garis'],
  ['Udang jerbung', 1, 'udang', '#e6d2b4', '#c9a070', 'totol'],
  ['Udang api-api', 1, 'udang', '#d8b8a0'],
  ['Udang rebon', 1, 'udang', '#f0d7c8'],
  ['Rajungan', 1, 'kepiting', '#4f7fc0', '#e6eef6', 'totol'],
  ['Kepiting batu', 1, 'kepiting', '#7b6a5a'],
  ['Kepiting hantu', 1, 'kepiting', '#e6dcc0'],
  ['Kepiting biola', 1, 'kepiting', '#d8643a', '#f2d0a0', 'totol'],
  ['Kelomang', 1, 'kepiting', '#d9843f'],
  ['Undur-undur laut', 1, 'kepiting', '#d8ccb0'],
  ['Kerang hijau', 1, 'kerang', '#4f8a52'],
  ['Kerang darah', 1, 'kerang', '#b8a48e'],
  ['Kerang bulu', 1, 'kerang', '#8a7a60'],
  ['Kerang batik', 1, 'kerang', '#d8c8a8', '#8a6a48', 'totol'],
  ['Kerang bambu', 1, 'teripang', '#c8b490'],
  ['Kerang lorjuk', 1, 'teripang', '#d8c8a8'],
  ['Kerang kampak', 1, 'kerang', '#6a5a4a'],
  ['Tiram', 1, 'kerang', '#b9b4a8'],
  ['Simping', 1, 'kerang', '#e2a26a'],
  ['Remis', 1, 'kerang', '#c8b28c'],
  ['Kerang tahu', 1, 'kerang', '#e2d6c0'],
  ['Kerang kepah', 1, 'kerang', '#7a6a4a'],
  ['Siput gonggong', 1, 'kerang', '#d8b48a'],
  ['Keong macan', 1, 'kerang', '#f0e2c8', '#8a5a2a', 'totol'],
  ['Bintang laut biru', 1, 'bintang', '#3f7fd6'],
  ['Bintang laut bantal', 1, 'bintang', '#e2843f', '#f2c94c', 'totol'],
  ['Bulu babi', 1, 'bulu', '#3a2f4a'],
  ['Teripang pasir', 1, 'teripang', '#a99a7f', '#7a6a50', 'totol'],
  ['Ubur-ubur bulan', 1, 'ubur', '#cfd8f0'],
  ['Ubur-ubur api', 1, 'ubur', '#e8a07a'],
  ['Lintah laut', 1, 'teripang', '#8a7a5a', '#5a4a30', 'totol'],
  ['Teripang hitam', 1, 'teripang', '#2f2b30'],

  // ── Langka (level-2 questions) ──
  ['Ikan bendera', 2, 'pipih', '#f2efe6', '#2b2b2b', 'garis'],
  ['Ikan kepe-kepe monyong', 2, 'pipih', '#f2d24b'],
  ['Ikan kepe-kepe garis', 2, 'pipih', '#f5f0e0', '#f2c94c', 'garis'],
  ['Ikan kepe-kepe totol', 2, 'pipih', '#f2e6c8', '#3a3a3a', 'totol'],
  ['Ikan injel kaisar', 2, 'pipih', '#2f56b0', '#f2d24b', 'belang'],
  ['Ikan injel biru', 2, 'pipih', '#3a7fd0'],
  ['Ikan injel lemon', 2, 'pipih', '#f4d03f'],
  ['Ikan badut oranye', 2, 'pipih', '#f08a24', '#fbf7ef', 'garis'],
  ['Ikan badut hitam', 2, 'pipih', '#2b2b33', '#fbf7ef', 'garis'],
  ['Ikan badut tomat', 2, 'pipih', '#c8422e', '#fbf7ef', 'garis'],
  ['Ikan badut sadel', 2, 'pipih', '#3a2a22', '#f08a24', 'garis'],
  ['Ikan botana biru', 2, 'pipih', '#2f6fd0', '#f2d24b', 'belang'],
  ['Ikan botana kuning', 2, 'pipih', '#f4d03f'],
  ['Ikan botana lurik', 2, 'pipih', '#6f8fa8', '#2f3b50', 'garis'],
  ['Ikan kakatua hijau', 2, 'ikan', '#3fb08a', '#f08ac0', 'totol'],
  ['Ikan kakatua biru', 2, 'ikan', '#3a8fd0', '#8fd0f0', 'belang'],
  ['Ikan kakatua merah', 2, 'ikan', '#d86a6a', '#f2c94c', 'totol'],
  ['Ikan keling', 2, 'ikan', '#3fae7a', '#f2c94c', 'belang'],
  ['Ikan pakol', 2, 'pipih', '#3a3f4a', '#f2d24b', 'totol'],
  ['Ikan jebong', 2, 'pipih', '#6b6f5a', '#9aa080', 'totol'],
  ['Ikan kotak kuning', 2, 'buntal', '#f4d03f', '#2b2233', 'totol'],
  ['Ikan buntal pisang', 2, 'buntal', '#e8d48a', '#5a4a30', 'totol'],
  ['Ikan buntal landak', 2, 'buntal', '#c8b48f', '#5a4a30', 'totol'],
  ['Ikan buntal hitam', 2, 'buntal', '#3a3a40', '#8a8a90', 'totol'],
  ['Ikan sapi', 2, 'buntal', '#f2c94c', '#3f7fd6', 'totol'],
  ['Ikan lepu ayam', 2, 'pipih', '#e8d2c0', '#c0412e', 'garis'],
  ['Ikan lepu batu', 2, 'kerapu', '#8a7a6a', '#5a4c40', 'totol'],
  ['Ikan kerapu sunu', 2, 'kerapu', '#d8463a', '#3a6fd0', 'totol'],
  ['Ikan kerapu macan', 2, 'kerapu', '#a08560', '#5a4630', 'totol'],
  ['Ikan kerapu bebek', 2, 'kerapu', '#d8d2c4', '#2b2b2b', 'totol'],
  ['Ikan kerapu karang', 2, 'kerapu', '#c7553f'],
  ['Ikan kerapu batik', 2, 'kerapu', '#8a7660', '#5a4838', 'totol'],
  ['Ikan kakap merah', 2, 'kakap', '#d8463a'],
  ['Ikan kakap jenaha', 2, 'kakap', '#c25a4a'],
  ['Ikan kakap tanda-tanda', 2, 'kakap', '#e2a27a', '#3a2a22', 'totol'],
  ['Ikan kakap garis biru', 2, 'kakap', '#f2c94c', '#3f7fd6', 'belang'],
  ['Ikan kakap hitam', 2, 'kakap', '#3a3a40', '#f2f2f2', 'totol'],
  ['Ikan bawal hitam', 2, 'pipih', '#4a4f57'],
  ['Ikan bawal putih', 2, 'pipih', '#d8dee2'],
  ['Ikan kuwe kuning', 2, 'ikan', '#b8b878', '#f2c94c', 'belang'],
  ['Ikan gabus laut', 2, 'ikan', '#5a4a3a', '#e8e0d0', 'belang'],
  ['Ikan bulan-bulan', 2, 'ikan', '#c8d2da'],
  ['Ikan kakap bakau', 2, 'kakap', '#b8553f'],
  ['Ikan tenggiri', 2, 'tongkol', '#8aa0b4', '#5a6f86', 'totol'],
  ['Ikan tenggiri papan', 2, 'tongkol', '#9aafc0', '#5a6f86', 'totol'],
  ['Ikan cakalang', 2, 'tongkol', '#3a5f86', '#8aa6c0', 'belang'],
  ['Ikan tongkol komo', 2, 'tongkol', '#3f6488'],
  ['Ikan tongkol krai', 2, 'tongkol', '#4a6f92'],
  ['Ikan tongkol lisong', 2, 'tongkol', '#456a8e', '#2a4a6a', 'garis'],
  ['Ikan tongkol abu-abu', 2, 'tongkol', '#7a8a98'],
  ['Ikan lemadang', 2, 'ikan', '#4fb06a', '#f2d24b', 'totol'],
  ['Ikan alu-alu', 2, 'pita', '#a7b3ba'],
  ['Ikan terompet', 2, 'pita', '#c8a050'],
  ['Ikan pipa', 2, 'pita', '#b88a5a'],
  ['Ikan terbang', 2, 'ikan', '#3f7fc0', '#a9d4f0', 'belang'],
  ['Ikan todak', 2, 'todak', '#6fa6c0'],
  ['Belut laut hijau', 2, 'belut', '#4f7a3a'],
  ['Belut laut bintik', 2, 'belut', '#e6dcc0', '#3a3a3a', 'totol'],
  ['Ikan pari kembang', 2, 'pari', '#b08a60', '#e8d8b8', 'totol'],
  ['Ikan pari totol biru', 2, 'pari', '#8aa07a', '#3f8fe0', 'totol'],
  ['Ikan pari burung', 2, 'pari', '#3a4f66', '#f2f2f2', 'totol'],
  ['Gurita', 2, 'gurita', '#c8644a'],
  ['Lobster mutiara', 2, 'udang', '#3f7a8f', '#f2f2f2', 'totol'],
  ['Lobster pasir', 2, 'udang', '#c89a6a'],
  ['Lobster bambu', 2, 'udang', '#3a8a6a', '#f2f2f2', 'garis'],
  ['Udang ronggeng', 2, 'udang', '#3fae7a', '#f08a24', 'garis'],
  ['Kepiting bakau', 2, 'kepiting', '#4a5a3a'],
  ['Kerang mutiara', 2, 'kerang', '#d8d0e0'],
  ['Kerang mata tujuh', 2, 'kerang', '#7aa08a'],
  ['Bintang laut mahkota duri', 2, 'bintang', '#7a4f8a', '#e2843f', 'totol'],
  ['Lili laut', 2, 'bintang', '#e2843f', '#f2d24b', 'garis'],
  ['Bulu babi merah', 2, 'bulu', '#b8423a'],
  ['Teripang gamat', 2, 'teripang', '#6a5a4a'],
  ['Teripang nanas', 2, 'teripang', '#b86a3a', '#e8b87a', 'totol'],
  ['Ubur-ubur kotak', 2, 'ubur', '#e6f0f4'],
  ['Siput laut nudi', 2, 'teripang', '#7a4fd0', '#f2c94c', 'totol'],

  // ── Sangat langka (level-3 questions, and now and then a level-2 one) ──
  ['Ikan tuna sirip kuning', 3, 'tongkol', '#2f4f7a', '#f2d24b', 'belang'],
  ['Ikan tuna mata besar', 3, 'tongkol', '#2a4570'],
  ['Ikan tuna sirip biru selatan', 3, 'tongkol', '#1f3a66', '#5a8ac0', 'belang'],
  ['Ikan albakora', 3, 'tongkol', '#4a6a8f'],
  ['Ikan layaran', 3, 'todak', '#2f5fa0', '#6fb0e0', 'totol'],
  ['Ikan setuhuk biru', 3, 'todak', '#2a4f8f', '#8fc0e8', 'garis'],
  ['Ikan setuhuk hitam', 3, 'todak', '#2b2f3a'],
  ['Ikan meka', 3, 'todak', '#4a4f5a'],
  ['Ikan mola-mola', 3, 'buntal', '#9aa6b0'],
  ['Ikan kuwe rambe', 3, 'ikan', '#7a8a96'],
  ['Ikan kerapu kertang', 3, 'kerapu', '#6a6a50', '#3a3a2a', 'totol'],
  ['Ikan mandarin', 3, 'pipih', '#f08a24', '#3f7fd6', 'garis'],
  ['Ikan kodok', 3, 'buntal', '#e2843f', '#a84a2a', 'totol'],
  ['Belut laut pita', 3, 'belut', '#2f56d0', '#f2d24b', 'belang'],
  ['Gurita mimik', 3, 'gurita', '#e8d8c0', '#5a3a2a', 'garis'],
  ['Gurita cincin biru', 3, 'gurita', '#e8d48a', '#3f7fd6', 'totol'],
  ['Sotong flamboyan', 3, 'cumi', '#8a3a5a', '#f2c94c', 'totol'],
  ['Udang mantis merak', 3, 'udang', '#3fae7a', '#e2433a', 'totol'],
  ['Kerang mutiara bibir emas', 3, 'kerang', '#e8c46a'],
  ['Ubur-ubur Kakaban', 3, 'ubur', '#f2c94c'],
  ['Siput laut penari', 3, 'teripang', '#e2433a', '#f2d0c0', 'totol'],
  ['Bintang ular', 3, 'bintang', '#7a5a8a'],
];

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const SPECIES = ROWS.map(([name, tier, look, colour, accent = '', pattern = '', id]) => ({ id: id ?? slug(name), name, tier, look, colour, accent, pattern }));
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map(s => [s.id, s]));

// Harder question → rarer species: level 1 → Biasa, level 2 → Langka (1 in 10 → Sangat langka), level 3 → Sangat langka.
export function pickSpecies(level, rng = Math.random) {
  const tier = level >= 3 ? 3 : level === 2 ? (rng() < 0.1 ? 3 : 2) : 1;
  const pool = SPECIES.filter(s => s.tier === tier);
  return pool[Math.floor(rng() * pool.length)];
}

// ── Looks: shapes on a 24×14 grid, facing left. A shape returns a tone for (x, y): 'b' body, 'd' back,
// 'l' belly, 'e' eye, or null outside. Keep 1 px free at every edge for the outline. ──
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function fishBody(x, y, cx, cy, rx, ry, fork) { // an ellipse facing left, eye near the front, tail at the back
  const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
  if (nx * nx + ny * ny <= 1) return x === Math.round(cx - rx * 0.55) && y === Math.round(cy - ry * 0.3) ? 'e' : ny < -0.35 ? 'd' : ny > 0.4 ? 'l' : 'b';
  const tx = x - (cx + rx - 1), dy = Math.abs(y + 0.5 - cy);
  return tx >= 0 && tx < 5 && dy < 1 + tx * (fork ? 0.9 : 0.6) && !(fork && tx > 2 && dy < tx - 2) ? 'd' : null;
}
export const LOOKS = {
  kembar: (x, y) => { const t = fishBody(x, y, 10, 7, 7, 5); return t && t !== 'e' && x === 10 ? 'l' : t; }, // two equal halves
  kakap: (x, y) => fishBody(x, y, 10, 7.5, 8, 4.5) ?? (y === 2 && x >= 6 && x <= 14 && x % 2 === 0 ? 'd' : null), // spiny fin
  belut: (x, y) => { // eel
    if (x < 2 || x > 21) return null;
    const c = 7 + Math.round(Math.sin(x / 2.5) * 2), d = Math.abs(y - c);
    if (d > (x < 5 ? 2 : x > 18 ? 0.5 : 1.5)) return null;
    return x === 3 && y === c - 1 ? 'e' : x % 4 === 0 && d === 0 ? 'd' : y < c ? 'b' : 'l';
  },
  tongkol: (x, y) => fishBody(x, y, 10, 7, 9, 4, true) ?? (y === 2 && x >= 12 && x <= 16 && x % 2 === 0 ? 'd' : null), // tuna
  pari: (x, y) => { // ray, seen from above
    const nx = Math.abs(x + 0.5 - 10) / 8, ny = Math.abs(y + 0.5 - 7) / 6;
    if (nx + ny <= 1) return (x === 8 || x === 12) && y === 5 ? 'e' : (x + y) % 5 === 0 ? 'l' : ny > 0.5 ? 'd' : 'b';
    return x >= 18 && x <= 22 && y === 7 ? 'd' : null;
  },
  kepiting: (x, y) => { // crab
    if (((x + 0.5 - 12) / 6) ** 2 + ((y + 0.5 - 8) / 3.5) ** 2 <= 1) return y < 8 ? 'b' : 'd';
    if ((x === 10 || x === 14) && (y === 3 || y === 4)) return y === 3 ? 'e' : 'd';            // eyes on stalks
    if ([4, 20].some(c => (x + 0.5 - c) ** 2 + (y + 0.5 - 5) ** 2 <= 5) && !((x === 4 || x === 19) && y === 3)) return 'b'; // claws
    return y >= 9 && y <= 12 && [3, 5].some(k => Math.abs(x - 12) === k + y - 9) ? 'd' : null; // legs
  },
  pita: (x, y) => { // long, thin fish
    if (x < 1 || x > 22) return null;
    const half = x < 4 ? (x - 1) * 0.7 + 0.5 : x > 16 ? (22 - x) * 0.4 : 2.2, d = Math.abs(y + 0.5 - 7);
    if (d > half) return null;
    return x === 3 && y === 6 ? 'e' : y === Math.ceil(6.5 - half) && x % 2 === 0 && x > 4 ? 'd' : y >= 7 ? 'l' : 'b';
  },
  kerapu: (x, y) => { const t = fishBody(x, y, 10, 7, 8, 5.5); return (t === 'b' || t === 'l') && hash(x * 3, y * 7) > 0.8 ? 'd' : t; }, // spotted grouper
  udang: (x, y) => { // shrimp, curled
    const a = Math.atan2(y + 0.5 - 6, x + 0.5 - 12), r = Math.hypot(y + 0.5 - 6, x + 0.5 - 12);
    if (a >= 0 && r >= 2.5 && r <= 5.5) return x === 7 && y === 6 ? 'e' : Math.floor(a * 3) % 2 ? 'b' : 'l';
    if (x >= 17 && x <= 19 && y >= 3 && y <= 6 && x - 17 >= 6 - y - 1) return 'd';            // tail fan
    return x >= 2 && x <= 6 && y === x - 1 ? 'd' : null;                                    // feelers
  },
  ikan: (x, y) => fishBody(x, y, 10, 7, 8, 3.6),                                             // slim everyday fish
  pipih: (x, y) => fishBody(x, y, 11, 7, 6, 5) ?? ((y === 1 && x >= 9 && x <= 13) || (y === 12 && x >= 10 && x <= 12) ? 'd' : null), // tall reef fish
  buntal: (x, y) => fishBody(x, y, 11, 7, 5.5, 5.5),                                         // round
  todak: (x, y) => { // billfish: long bill and a sail on its back
    const t = fishBody(x, y, 11, 8, 8, 2.6, true);
    if (t) return t;
    if (y === 8 && x >= 1 && x <= 3) return 'd';
    return x >= 6 && x <= 14 && y <= 5 && y >= 2 + Math.floor((x - 6) / 3) ? 'd' : null;
  },
  cumi: (x, y) => { // squid: arms at the front, fins at the back
    if (((x + 0.5 - 15) / 6.5) ** 2 + ((y + 0.5 - 7) / 3) ** 2 <= 1) return y < 6 ? 'd' : y > 8 ? 'l' : 'b';
    if (x >= 19 && x <= 22 && Math.abs(y + 0.5 - 7) <= 1 + (x - 19) * 0.8) return 'd';
    if (((x + 0.5 - 7.5) / 1.8) ** 2 + ((y + 0.5 - 7) / 2) ** 2 <= 1) return x === 7 && y === 6 ? 'e' : 'b';
    return x >= 1 && x <= 5 && [5, 7, 9].includes(y) ? 'd' : null;
  },
  gurita: (x, y) => { // octopus
    if (((x + 0.5 - 12) / 5) ** 2 + ((y + 0.5 - 5) / 4) ** 2 <= 1) return (x === 10 || x === 14) && y === 6 ? 'e' : y < 4 ? 'd' : 'b';
    return y >= 9 && y <= 12 && [6, 9, 12, 15, 18].some(b => x === b + Math.round(Math.sin((y - 9) * 1.3 + b))) ? 'b' : null;
  },
  kerang: (x, y) => { // fan-shaped shell
    const dx = x + 0.5 - 12, dy = 12.5 - (y + 0.5);
    if (dy < 0 || dx * dx + dy * dy > 81) return null;
    if (y === 12 && Math.abs(dx) <= 2.5) return 'd';
    return Math.floor(Math.atan2(dy, dx) / (Math.PI / 9)) % 2 ? 'l' : 'b';
  },
  bintang: (x, y) => { // five-armed star
    const dx = x + 0.5 - 12, dy = y + 0.5 - 7, a = Math.atan2(dy, dx) + Math.PI / 2, r = Math.hypot(dx, dy);
    return r <= 2.4 + 3.4 * Math.abs(Math.cos(2.5 * a)) ** 2 ? (r < 2 ? 'l' : 'b') : null;
  },
  bulu: (x, y) => { // sea urchin
    const dx = x + 0.5 - 12, dy = y + 0.5 - 7, r = Math.hypot(dx, dy), k = (Math.atan2(dy, dx) / (2 * Math.PI)) * 14;
    if (r <= 3.2) return dy < -1 ? 'l' : 'b';
    return r <= 6 && Math.abs(k - Math.round(k)) < 0.12 ? 'd' : null;
  },
  ubur: (x, y) => { // jellyfish
    if (y <= 7 && ((x + 0.5 - 12) / 6.5) ** 2 + ((y + 0.5 - 7) / 5.5) ** 2 <= 1) return y === 7 ? 'd' : y < 4 ? 'l' : 'b';
    return y >= 8 && y <= 12 && [8, 10, 12, 14, 16].some(b => x === b + (Math.floor((y + b) / 2) % 2)) ? 'b' : null;
  },
  teripang: (x, y) => (((x + 0.5 - 12) / 9.5) ** 2 + ((y + 0.5 - 8) / 2.8) ** 2 <= 1 ? (y < 8 ? 'b' : 'l') : null), // sea cucumber, slug, razor clam
};

// The species as 14 rows of 24 characters: tones, 'a' for its pattern, 'o' for the outline, '.' for empty.
export function pixels(s) {
  const shape = LOOKS[s.look];
  const at = (x, y) => {
    if (x < 0 || y < 0 || x >= 24 || y >= 14) return null;
    const t = shape(x, y);
    if (!t || t === 'e') return t;
    const p = s.pattern === 'garis' ? x % 4 === 1 : s.pattern === 'totol' ? hash(x + 0.3, y + 0.7) > 0.8 : s.pattern === 'belang' ? y === 7 : false;
    return p ? 'a' : t;
  };
  return Array.from({ length: 14 }, (_, y) => Array.from({ length: 24 }, (_, x) =>
    at(x, y) ?? ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy)) ? 'o' : '.')).join(''));
}
