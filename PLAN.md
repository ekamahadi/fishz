# Nusa Kail — a TKA SD learning game (design plan)

Status: PLAN ONLY, nothing is built yet. Date: 5 Dec 2026. Exam: TKA SD/MI, 5–8 Apr 2027.

Decisions you made (5 Dec):
- IPAS: a small optional side area. It is not tested, so it gets about 10% of play time and is built last.
- Hosting: a free static host (GitHub Pages). No server, no database, no accounts.
- Content: questions are generated weekly in Claude Code with your existing subscription. You spend about 30 minutes a week approving them. No API key.
- Parent view: on the same laptop, behind a PIN. No data leaves the device.

---

## 1. Verified TKA SD/MI summary

Source: *Peraturan Kepala BSKAP No. 047/H/AN/2025 — Kerangka Asesmen TKA SD/MI dan SMP/MTs*. I read it from a
third-party copy of the PDF, because the official Pusmendik pages failed with a TLS error.
**Re-check pusmendik.kemendikdasmen.go.id in January in case a 2027 version is published.**

| Item | Official (Perkaban 047/2025) |
|---|---|
| Subjects | **Bahasa Indonesia + Matematika only.** IPAS is NOT tested. |
| Formats | 1) Pilihan ganda (PG) with 1 key. 2) PG kompleks **MCMA**, where more than one option can be correct. 3) PG kompleks **kategori**, where each statement is answered benar/salah or sesuai/tidak sesuai. **No menjodohkan.** |
| Item structure | *Soal tunggal* stands alone. *Soal grup* is several items that share one stimulus (a text, table or picture). |
| Math levels | 1 Pengetahuan & Pemahaman (menghitung, memahami informasi, mengelompokkan, mengidentifikasi) · 2 Aplikasi (memodelkan, mengaplikasikan, menginterpretasikan) · 3 Penalaran (menganalisis, memecahkan masalah non-rutin, mengevaluasi, menyimpulkan) |
| Bahasa levels | 1 Pemahaman tekstual · 2 Pemahaman inferensial · 3 Evaluasi & apresiasi |
| Proportions per topic or level | **Not specified** in the document |

**Matematika topics.** Contexts can be pure math or daily life (personal, family, neighbourhood).
- **Bilangan:** pecahan senilai (with pictures and symbols); comparing and ordering fractions; converting between fractions, decimals and percents; +−×÷ with whole numbers (bilangan cacah); adding and subtracting fractions; multiplying or dividing a fraction by a natural number; kelipatan, faktor, KPK, FPB.
- **Geometri & Pengukuran:** flat shapes (triangle, quadrilateral, polygon); cube, box and their combinations; views from the front, top and side; length, volume and weight with standard units and conversions (mm…km, ml…kl, mg…kg); time and its units (detik…tahun); speed (laju perubahan / kecepatan); perimeter and area; volume of cube, box and combinations; angles; estimating sizes.
- **Data:** pictures, piktogram, bar charts and frequency tables; reading information from data and using it.

**Bahasa Indonesia** tests reading only.
- **Text types:**
  - *Teks informasi:* simple facts on local or national topics.
  - *Teks fiksi:* fantasy, or factual such as history or biography. Concrete setting, flat characters, a single conflict with a closed ending, forward plot, first-person narrator.
- **Text rules.** These become automatic checks on AI-written passages:
  - 150–200 words, except poems.
  - 3–7 words per sentence, using basic SPOK sentence structure.
  - Mostly root words and words with affixes, and mostly literal (denotative) meaning.
- **Sub-skills by level:**
  - *Tekstual:* vocabulary, identifying objects, re-arranging information into a summary or chart, explicit information.
  - *Inferensial:* main idea and supporting ideas, amanat, characters, events and values; changes in an object, character or setting; meaning of expressions (ungkapan).
  - *Evaluasi & apresiasi:* how events relate to daily life; consistency between parts of the text; emotional response to fiction.

**Logistics (from news reports, not official):**
- Registration: 6 Jan – 7 Feb 2027
- Gladi bersih: 22–25 Feb 2027
- **Exam: 5–8 Apr 2027**
- Results: 14 May 2027
- About 30 items per subject in 75 minutes. One source says 60 minutes.
- Math on day 1, Bahasa on day 2.

Sources: [pojoksatu (2027 dates)](https://pojoksatu.id/edugov/jadwal-tka-sd-dan-smp-2027-lengkap-pendaftaran-dibuka-6-januari-ini-sesi-dan-materi-ujiannya),
[disway](https://disway.id/read/978231/disway.id),
[infopublik](https://infopublik.id/kategori/nasional-sosial-budaya/966683/desain-soal-tka-sd-2026-dorong-nalar-dan-literasi-tekankan-berpikir-analitis-siswa),
[medcom](https://www.medcom.id/pendidikan/news-pendidikan/xkEd8Z7b-tka-sd-smp-2026-ini-jadwal-harian-dan-waktu-pengerjaan-masing-masing-soal),
[metrotvnews](https://www.metrotvnews.com/read/b2lC65QA-tka-sd-hanya-uji-bahasa-indonesia-dan-matematika-simak-muatan-soalnya),
[detik](https://www.detik.com/sulsel/berita/d-8116870/kisi-kisi-tka-sd-lengkap-muatan-kompetensi-dan-contoh-soalnya).
Perkaban PDF (copy): [bintangpelajar.com](https://www.bintangpelajar.com/wp-content/uploads/2025/08/Salinan-Perkaban-tentang-Kerangka-Asesmen-TKA-SD-MI-dan-SMP-MTs.pdf).
Official page (failed to load for me): [pusmendik.kemendikdasmen.go.id/tka/kerangka/sd](https://pusmendik.kemendikdasmen.go.id/tka/kerangka/sd/).

---

## 2. Game design

### World concept: *Nusa Kail* (the "Hook Islands")
An original, Nusantara-flavoured island chain. Your son is a young explorer with a small boat. His guide is **Rangkong**, a chatty hornbill.
The game is top-down 2D with free walking, in the spirit of Minecraft and Roblox exploration. It uses its own art (Suikoden-style pixel art drawn by code, see §7) and its own names, and copies nothing from Fisch.
All in-game text is in Bahasa Indonesia.

| Region | Subject / element | Mechanic (the question IS the action) |
|---|---|---|
| **Teluk Bilangan** (bay) | Math: Bilangan | **Fishing.** When a fish bites, the reel is the question. Correct = landed. Wrong = it escapes. |
| **Galangan Kapal** (shipyard) | Math: Geometri & Pengukuran | **Crafting upgrades.** Measure planks, compute a cargo-hold volume, set a rudder angle. Correct = the part is built. Sea routes between islands use kecepatan, waktu and jarak. |
| **Pasar Ikan** (market) | Math: Data | **Selling.** The price board is a bar chart, pictogram or table. Reading it right gives the best price (a +20% bonus). Wrong still sells, at base price. |
| **Pulau Pustaka** (lighthouse island) | Bahasa Indonesia | **Messages in bottles and old logbooks.** One passage plus 3–5 items is one expedition. Each correct answer reveals a **treasure-map fragment** that leads to secret fishing spots. |
| **Hutan Bakau** (mangrove), optional | IPAS | Identify and log creatures and ecosystems. Small and built last. |

The cross-subject hook: **the rarest fish only live in spots revealed by Bahasa treasure maps.** Reading unlocks the best fishing.

### Core loop (Fisch-style, original)
```
explore → cast / find bottle → ANSWER (= reel / sort / net / decode) → catch / map piece
   → sell at market (data bonus) → coins → craft upgrade at shipyard (geometry/measurement)
   → reach new waters & rarer fish → collection book (Buku Tangkapan) fills → repeat
```

### Progression and rewards
- **Gear** (rod, net, boat, bag) is crafted at the shipyard. Gear gives *game* power: bigger bag, faster boat, new waters. It never makes questions easier.
- **Rarity follows cognitive level:**
  - Common fish are level 1.
  - Uncommon fish are level 2 (Aplikasi or Inferensial).
  - **Rare and legendary fish are level 3 (Penalaran or Evaluasi).** They only appear once he's ready (see adaptation below).
- **Collection book:** each fish species is tied to one topic, so a full page shows that topic is mastered. It gives him a visible "I conquered pecahan" feeling.
- **Daily quests (Tugas Harian)** steer the 60 minutes:
  - Math waters ~30 min
  - Bahasa expeditions ~20 min (about 3 passages)
  - Free play ~10 min. Once the IPAS area exists in Phase 3, about 6 of these minutes go to it.
- **Soft stop at 60 minutes** *(removed 5 Dec 2026, see §9)*: "Senja tiba" (dusk falls). The boat returns to harbour and the daily reward pays out. Extra time earns nothing. A 20-20-20 eye-break nudge appears at 30 minutes.
- **Weekly "Musim" (season):** one featured rare fish or species rotates each week, for novelty.

### How each TKA format becomes an action
The question card keeps the **exam layout** (stem, options, checkboxes, benar/salah grid), so what he practises transfers to the real test. The game wraps the card and doesn't replace it.

| Format | Game action | Scoring |
|---|---|---|
| PG (1 key) | **Reel.** Choose one of 4 lures. | Right or wrong. |
| PGK MCMA | **Net.** Tick every fish or clue that fits ("tangkap semua pecahan yang senilai dengan ½"). | **All-or-nothing.** Official partial scoring is unknown, so this is the safe choice. |
| PGK kategori | **Sort the catch** into *Simpan / Lepas* crates, or stamp clues *Sesuai / Tidak sesuai*. | All statements must be correct. |
| Soal grup | **Expedition.** One passage or chart, then 3–5 linked items, each with its own reward. | Each item scored separately. |

After a wrong answer: the fish escapes, and he sees a short **pembahasan** (worked explanation). No coins are lost, only time. A missed question comes back later: Rangkong says *"ikan yang lolos"* (the one that got away) will return.

### How difficulty adapts
- Each topic tracks his **last 6 answers**. The target is about 75–80% correct.
- Every topic starts at a level mix of **60/30/10** (levels 1/2/3).
- **5 or 6 of the last 6 correct:** shift 20 points toward higher levels, and rare-fish spawns open for that topic.
- **3 or fewer of the last 6 correct:** shift 20 points toward lower levels, and show a **Kartu Petunjuk** (worked example) before the next item.
- **Rare and legendary (level 3) spawns** need at least 70% correct at level 2 in that topic.
- A **"Kacamata" hint** costs coins and removes one wrong option. A hinted correct answer counts as "assisted" and doesn't move the item toward mastered.
- Answers on reading items faster than 3 seconds are recorded as possible guessing and shown in the parent view.

---

## 3. Question bank design

### Where questions come from
| Source | Subject | Correctness guarantee |
|---|---|---|
| **Authored level-3 (Penalaran) items** | Math | Penalaran means *non-rutin*, so one template repeated with new numbers soon becomes routine practice. Level-3 math items are therefore written individually (by AI and by me) and go through the same pipeline as Bahasa items: re-solved independently and approved by you. About 5 a week, which fits your 30 minutes. |
| **Code templates** (generators) | Math (levels 1–2) | **The code computes the answer key**, so it is correct by construction and the supply is unlimited. Each template has a self-test that re-computes the answer independently and checks the options are distinct with exactly one key (or the right MCMA set). |
| **AI story contexts + code numbers** | Math word problems | AI writes the story ("Rangkong membeli … kg ikan …") with slots. Code fills in the numbers and computes the answer. You approve each context once, and it's reused with new numbers. |
| **Hand-curated seed** | Both | About 20 passages plus a math context set, modelled on the official Pusmendik sample questions. The official samples are used only for calibration and are **not** republished on the public site. |
| **AI-generated passages and items** | Bahasa (IPAS later) | Go through the full validation pipeline below. |

### Validation pipeline for AI items (in order, any failure = rejected)
This runs in Claude Code during your weekly session.
1. **Schema check:** every required field is present and the format rules hold. PG has exactly 1 key out of 4. MCMA has 2–3 keys out of 4–5. Kategori has 3–5 statements.
2. **Text rules from the regulation:** 150–200 words, except poems. Sentences that run long get flagged. Fiction is first-person with a closed ending.
3. **Evidence check:** every *tekstual* item carries an `evidence` quote, and the script checks that quote appears **word-for-word in the passage**.
4. **Independent re-solve:** a fresh Claude pass answers every item **without seeing the key**. If its answer differs, the item is rejected or flagged for you.
5. **Hygiene:** correct-answer positions are balanced; no "semua benar"; a duplicate check against the existing bank; a word blocklist for age-appropriateness (no violence, brands or real private people).
6. **You approve it** on the review screen (`review.html`, which only runs on the laptop) with Approve, Reject or Edit. **The game only loads items marked `review.status = "approved"`.**
7. **In-game "Laporkan soal" button:** if he thinks a question is wrong, it's set aside immediately, it doesn't count against him, and it shows up in your parent view.

### Data schema (JSON)

**manifest.json** is fetched fresh on every load:
```json
{ "version": 14, "packs": [
  { "id": "bi-2027-w02", "url": "packs/bi-2027-w02.json", "subject": "bahasa_indonesia", "items": 48 } ] }
```

**Pack file** (stimuli + items):
```json
{
  "stimuli": [{
    "id": "st-bi-0031", "type": "teks_fiksi",
    "title": "Perahu Kertas Dimas", "body": "…150–200 kata…", "word_count": 176,
    "figure": null
  }],
  "items": [{
    "id": "bi-0031-2",
    "subject": "bahasa_indonesia",
    "element": "pemahaman_inferensial",
    "topic": "amanat",
    "level": 2,
    "difficulty": 2,
    "format": "pgk_kategori",
    "stimulus_id": "st-bi-0031",
    "stem": "Tentukan sesuai atau tidak sesuai dengan isi cerita!",
    "labels": ["Sesuai", "Tidak sesuai"],
    "statements": [
      { "text": "Dimas belajar dari kesalahannya.", "answer": "Sesuai" },
      { "text": "Perahu Dimas tenggelam karena hujan.", "answer": "Tidak sesuai" }
    ],
    "options": null,
    "answer": null,
    "evidence": null,
    "explanation": "Di akhir cerita Dimas berkata …",
    "source": "ai",
    "review": { "status": "approved", "date": "2026-12-12", "checks": ["schema","text_rules","resolve_match"] }
  }]
}
```
Field rules:
- For `pg` and `pgk_mcma`, `options` is `[{"id":"a","text":"…"}]` and `answer` is `["b"]` or `["a","c"]`.
- `level` is always 1–3, using the kerangka level for that subject.
- `difficulty` is 1–3 and orders items within a level.

**Math template.** The generator is code that ships with the game. Only its metadata looks like this:
```json
{ "id": "tpl-kpk-cerita-01", "subject": "matematika", "element": "bilangan", "topic": "kpk_fpb",
  "level": 2, "format": "pg", "generator": "kpkCerita", "context_ids": ["ctx-017","ctx-042"] }
```
For math, **spaced repetition tracks the template (the skill)**, and each review shows **fresh numbers**. He relearns the skill instead of memorising one answer.

**State stored on the device** (localStorage key `nusakail-v1`):
```json
{
  "q":   { "bi-0031-2": { "s": "wrong", "box": 0, "due": "2027-01-12", "n": 3, "ok": 1, "last": "2027-01-11" } },
  "mastered": ["bi-0007-1", "tpl-pecahan-senilai-01"],
  "topics": { "matematika/kpk_fpb": { "recent": [1,1,0,1,1,1], "mix": [40,40,20] } },
  "player": { "coins": 340, "gear": { "rod": 2, "boat": 1 }, "book": ["ikan-pecahan-biru"], "maps": 3 },
  "days": [ { "d": "2027-01-11", "min": 58, "q": 41, "ok": 30 } ],
  "flags": ["bi-0012-4"]
}
```

### Fetch strategy
- On load, the game starts from the bundled math templates right away.
- In the background it fetches `manifest.json` with `cache: "no-cache"`, then any packs, and adds them to the bank in memory.
- If the fetch fails, it plays on with math templates and the Bahasa passages it already has, and shows a small "stok cerita tidak bisa dimuat" notice.
- Internet is always on, so I **skip offline/PWA support**. Add a service worker only if the connection turns out to be unreliable.

### Spaced repetition (simple Leitner, compressed to fit about 4 months)
| State | Box | Next due if correct | If wrong |
|---|---|---|---|
| unseen | — | → *correct-once*, box 1, due **+3 days** | → *wrong*, box 0 |
| **wrong** | 0 | next-day review correct → box 1 (+3 d) | **asked again in the same session after ≥8 other items** (fresh numbers for math), then due **+1 day**. **A correct answer on that same-session retry does NOT promote the item.** It stays in box 0 until the next-day review. |
| **correct-once** | 1 | → box 2, **+7 days** | → box 0 |
| correct-once | 2 | → box 3, **+14 days** | → box 0 |
| correct-once | 3 | → **mastered** (retired) | → box 0 |

- **Mastered** means correct on 3 spaced reviews after the first success, which takes at least ~24 days. Retired items get one "pemanasan" (warm-up) pass in the final week before the exam.
- **Picking the next question:**
  - Overdue items in the current region first, oldest due first, **capped at 50% of slots**.
  - Then unseen items in the **weakest topic**, at the adaptive level mix.
  - Then anything else.
- **No repeats too soon:** an item is never shown twice within 2 days unless it's a box-0 retry. Sibling items in a *soal grup* are always served together with their passage.
- **Never running out:**
  - Math is unlimited.
  - If Bahasa has nothing due or unseen, mastered passages come back as review, oldest first.
  - The parent view warns you when **unseen passages drop below 10 school days' worth**.
  - Demand: about 75 school days × 2 new passages a day ≈ **150 unique passages** before the exam.
  - **Rule:** at most 2 *new* passages a day. If the buffer falls below 10 days, drop to 1 new passage a day and fill the rest with reviews.

### Pruning
Question content isn't stored on the device at all; it's fetched each session. The only thing to prune is the state.
- When an item is mastered, its record (about 80 bytes) shrinks to just its ID in `mastered` (about 15 bytes).
- A passage retires only when **all** of its items are mastered.
- Day logs older than 120 days are kept as a weekly summary.

### Rough storage estimate
| What | Size |
|---|---|
| Bahasa: ~150 passages × ~1.2 KB + ~600 items × ~0.6 KB | ~540 KB (on the host, not on the device) |
| Math: ~60 templates (code) + ~300 story contexts | ~200 KB |
| IPAS (optional, later): ~200 items | ~140 KB |
| **Total question bank, fetched per session** | **under ~1 MB** |
| **On the device:** state for about 3,000 records + day logs | **~150–250 KB**, well under localStorage's ~5 MB limit |

---

## 4. Tech recommendation (simplest that works)

| Need | Choice | Why |
|---|---|---|
| Game world (walking, fishing animation) | **Plain HTML canvas**, no library, no build step (chosen during the MVP instead of Phaser) | Nothing to download or update; all drawing sits in a few functions in `game.js`. |
| Question cards and parent view | **Plain HTML/CSS** over the game canvas | Reading passages and forms render best as real text. Works with browser zoom. |
| Art | **Suikoden-style 2D pixel art, drawn by code** (see §7); any sprite can later be swapped for a PNG | $0, no downloads, original; nothing copied from any game. |
| Question bank | Static JSON files next to the game | Nothing to run, nothing to break. |
| Progress | `localStorage` + `navigator.storage.persist()` | No backend, no accounts, no personal data leaves the laptop. |
| Parent view | `parent.html` behind a 4-digit PIN | It's a *soft* lock: a determined kid with developer tools could get past it. Fine for this purpose. |
| Hosting | **GitHub Pages** (public repo, **only the `docs/` folder is published**; Pages can only serve the repo root or `docs/`) | $0, no server. A content update is a `git push`, which I do for you in Claude Code. Drafts (`content/drafts/`) and the official sample questions (`content/official-samples/`) are **gitignored and never leave your laptop**, so unapproved text never reaches a public URL. `review.html` and `tools/` are in the repo but outside `docs/`, so they're never served. |
| Answer order | Options are **shuffled each time a question is shown** | Stops him from learning "the answer is usually A" and keeps re-asked questions fresh. |
| Content tooling | Small Node scripts (`tools/validate.mjs`) + `review.html` | Claude Code runs them. You only use the review screen. |
| Tests | One `node --test` check each for the spaced-repetition engine and the math generators | They catch wrong answer keys before he ever sees them. |

**Cost: $0/month.** GitHub Pages is free and your Claude subscription is already paid. No domain is needed.

**Privacy and child safety:**
- No chat, no multiplayer, no ads, no analytics.
- No external fonts or CDNs, so the game makes no third-party requests.
- No name or birthday is collected. The player name is a nickname stored only on the laptop.
- The public repo contains only game code and questions, nothing about your son.

**Your weekly routine (~30 min):**
1. Open Claude Code and say "batch minggu ini".
2. I draft about 15 passages (Dec–Jan; about 10 from February) plus about 5 level-3 math items, run the checks, and open the review screen.
3. You approve, reject or edit them.
4. I publish the approved ones. The game picks them up on its next load.

**Two things to do once:**
- Create a GitHub account (it's in your name, so you create it, not me).
- Back up his progress: use the "Export progres" button in the parent view **weekly**, and "Import progres" to restore. Clearing browser data erases localStorage.
- **The site URL must never change after his first session.** Progress belongs to one web address (`username.github.io`), so moving to a custom domain later would start him from zero. If you ever move, export first and import at the new address.

---

## 5. Phased roadmap

### Phase 0: setup (7–8 Dec)
- You create the GitHub account.
- I set up the repo and Pages, and sketch the island map. (Art direction was decided later: see §7.)
- **Two review sessions inside the MVP window** (around 10 Dec and 16 Dec, about 45 min each), so **40–50 passages are approved by launch**. With only 20 he'd run out in about a week.

### MVP: playable by Fri 18 Dec 2026 (about 2 weeks)
- One island hub with free walking: **Teluk Bilangan** fishing + **Pasar** (plain selling) + **Pulau Pustaka** bottle spot.
- **Math:** about 20 templates covering all 6 Bilangan sub-topics plus basic Pengukuran conversions (length, weight, time), **at levels 1–2 only**, in all 3 formats. Adaptation is capped at level 2 until the level-3 items arrive in Phase 2.
- **Bahasa:** the first 40–50 approved passages (about 160–200 items), with expeditions and map fragments.
- Leitner spaced-repetition engine with the 4 states, adaptive level mix, and pembahasan after wrong answers.
- Coins, 3 rod upgrades bought with coins (no crafting questions yet), collection book, daily quests, 60-minute dusk stop (removed in §9).
- Parent view:
  - accuracy per subject and topic, and weak areas
  - time per day and streak (weekdays with ≥30 min; weekends never break it)
  - flagged questions and passage stock
  - progress export and import
- Background pack fetch, "Laporkan soal" button, deployed on GitHub Pages.

**Cut from the MVP, and why:**
| Cut | Why | When |
|---|---|---|
| Shipyard (geometry and measurement crafting) and boat routes (kecepatan) | Needs drawn figures (nets, 3D views, angles). The hardest part to build. | Phase 2 |
| Data price boards (bar charts and pictograms at the market) | Needs chart drawing | Phase 2 |
| Rare and legendary fish, secret spots, weekly Musim | Novelty is best saved for weeks 3–5, when the first excitement fades | Phase 2 |
| **Simulasi TKA mode** | Needs the full topic coverage first | Phase 2, **must ship before gladi bersih** |
| IPAS mangrove | Not tested by TKA | Phase 3 |
| Sound and music polish, animation juice | Nice but not essential | Phase 3 |
| Offline/PWA, placement test, accounts, cloud sync | Not needed: internet is always on, adaptation sorts out his level within about 6 answers, and there's one child on one laptop | Not planned |

### Art upgrade: Suikoden-style 2D (21 Dec 2026 – 1 Jan 2027)
- Steps A1–A5 from §7, in the school holiday, each shipping on its own. Optional: if it slips, Phase 2 goes first.

### Phase 2: full coverage (4 Jan – Fri 12 Feb 2027)
- **Galangan Kapal:** geometry and measurement items with drawn figures (shapes, cube and box combinations, front/top/side views, angles, perimeter, area, volume). Upgrades are now crafted by answering.
- **Second island and sea routes** (kecepatan, waktu, jarak).
- **Pasar price boards:** Data items.
- **Rare and legendary fish** (level 3 questions: authored math Penalaran items and Bahasa Evaluasi items), secret spots from treasure maps, rotating weekly Musim.
- **Simulasi TKA.** I'm proposing this extra and you should agree to it first:
  - 30 mixed items in 75 minutes, in an exam-like interface with no game chrome.
  - Once a week from mid-February.
  - **Why it's worth it:** the game breaks questions into short bursts, but the exam asks for 75 minutes of focus and switches formats back to back.

### Phase 3: content and polish (15 Feb – 26 Mar 2027)
- Mostly weekly content batches, with a Simulasi score trend in the parent view.
- **Hutan Bakau** IPAS side area, only if everything above is solid. Its topics need your son's school IPAS syllabus, because TKA doesn't define them.
- Plan around school breaks, for example the Lebaran holidays (around early to mid March 2027).
- **Feature freeze 26 Mar.** The final week (29 Mar – 2 Apr) is warm-up reviews of mastered items, 1–2 Simulasi runs, and focus on weak topics.

After the exam (8 Apr), stop development. The site keeps working with no upkeep.

---

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| **Wrong answer keys** | Math keys are computed by code, and a test re-checks every generator. Bahasa items go through the evidence check, an independent AI re-solve and your approval. The in-game "Laporkan soal" button sets a suspect item aside immediately, and it doesn't count against him. |
| **Novelty wears off** (usually after weeks 3–6) | Phase 2 lands around week 4 with a new island, rare fish and a crafting loop. Weekly Musim rotation and the collection book's visible topic mastery keep it going. Rewards pay for daily quests, not for grinding. |
| **Too much screen time** | *(The 60-minute stop was removed on request, §9.)* 60-minute dusk stop with nothing extra for overtime, a break nudge at 30 minutes, and minutes per day in the parent view. A weekend lock is possible but **not planned unless you want it**. |
| **Game format differs from the exam** | The question card copies the exam layout, all 3 official formats and *soal grup* are used, and weekly Simulasi builds 75-minute stamina. MCMA scoring is all-or-nothing because the official rule is unknown. |
| **The framework changes for 2027** | Every item is tagged with element, topic, level and format, so re-weighting is a config change. **Re-check Pusmendik in January.** |
| **His progress is lost** (browser data cleared, a different browser, incognito) | Weekly export from the parent view (you keep the file), `storage.persist()`, and a bookmark that always opens in the same browser. |
| **Guessing or speed-clicking** | MCMA and kategori items are hard to guess. A wrong answer costs time, not coins. Fast answers on reading items are flagged for you. |
| **Your review becomes the bottleneck** | Math never runs out. Bahasa keeps 10+ days of buffer, and the parent view warns you when stock is low. |
| **Official sample questions on a public site** | They're used only for calibration and are not republished. All seed content is our own. |

---

## 7. Art direction: Suikoden-style 2D (decided 5 Dec 2026)

**The look:** a top-down, three-quarter view where buildings show their front wall and roof. Pixel-art characters with walking animations, on detailed painted-style backgrounds he can walk behind (roofs, tree canopies).

**What we borrow is the technique only.** Every sprite, tile, character and place is our own Nusantara-themed design. Nothing is copied from Suikoden or any other game.

**Art source:** drawn by code (route C, $0). Sprites are pixel grids written in code, and backgrounds are painted by code once when the game starts. The loader also accepts ordinary image files (PNG), so any single sprite can later be swapped for one from a pack or a commissioned artist without touching the rest.

### Technical spec
| Part | Choice |
|---|---|
| Art resolution | **16 art pixels per tile.** Each art pixel is a whole number of screen pixels: `max(1, round(2 × screen pixel ratio))`. A tile stays 32 CSS px on a normal screen, so walking, collision and all game logic are unchanged. Scaling is nearest-neighbour, never smoothed. |
| Palette | One fixed palette of about 32 original colours, warm and tropical, defined in one place in code. |
| Characters | 16 × 24 art pixels: one tile wide, one and a half tall. |
| Layer 1: ground | Grass, sand and water textures; the shoreline follows the existing curves with a pixel-art dithered edge; pier and bridge planks. **Painted once at startup** into an off-screen canvas, then copied each frame, which is cheaper than today's per-frame drawing. |
| Layer 2: water motion | Wave sparkle and shoreline foam in 4 frames, built into four painted copies of the ground (about 6.7 MB in all), so animating costs nothing per frame. |
| Layer 3: objects and characters | Trees, buildings, items, Rangkong and the player, each drawn whole and **sorted by the line where it stands on the ground**, so whoever is lower on screen is drawn in front. This also lets him walk *behind* roofs, tree canopies and the lighthouse top, so no separate overhang layer is needed (simpler than first planned; same result). Only trunks and building walls block walking. |
| Collision | Unchanged: the tile grid plus the shoreline check. Only trees change, from blocking a whole tile to blocking just the trunk. |
| Quality setting | `MAX_PIXEL_RATIO` (already in `game.js`) stays the single quality knob. |

### Asset list (current map + MVP)
| Group | Items | Frames |
|---|---|---|
| Player (boy with a caping hat) | Facing down, up and right (left is the right-facing sprite mirrored); 3-frame walk each; fishing cast and reel | ~12 |
| Rangkong (hornbill guide) | Idle blink and head turn | 2–3 |
| Ground | Grass (2 variants + flowers), sand, shallow water, deep water, shoreline dither, pier planks, bridge planks | ~10 tiles |
| Buildings | Pasar Ikan stall, Rumahku (a house on stilts), quest board, lighthouse | 4 |
| Nature | Palm tree, round tree, bush, rock | 4–5 |
| Items | Message bottle (bobbing), treasure chest (closed and open), fishing bobber | ~5 |
| Fish (book and catch pop-up) | 9 species; the gold variants are the same sprite in a gold palette | 9 |

### Steps (each one ships on its own; the game keeps working between them)
| Step | What | Who | Effort |
|---|---|---|---|
| A1 Renderer groundwork | Ground layer painted once, y-sorted draw list, integer pixel scaling. Looks the same as today. | Code (me) | 1 day |
| A2 Ground art | Pixel textures, dithered shoreline on the curves, animated water, pier, bridge | Code (me) | 1–2 days |
| A3 Buildings and nature | Market, house, board, lighthouse, trees, rocks, bottle, chest; walking behind roofs and canopies | Code (me) | 2 days |
| **Checkpoint** | You and your son look at screenshots. If code-drawn art isn't good enough, we pick which sprites to replace with a pack or a commission (route A or B) before continuing. | You, ~15 min | — |
| A4 Characters | Player walk and fishing animations, Rangkong idle | Code (me) | 2 days |
| A5 UI tie-in | Fish sprites in the collection book and catch pop-up, replacing the current drawn fish | Code (me) | ½ day |

**Total:** about 7–8 working days of my sessions, about 15 minutes of your review per step, and **$0**. Each new Phase 2 area (shipyard, second island) adds about 1 day of art in the same style.

**Done 5 Dec 2026:** steps A1–A5 were built early, on request, without the checkpoint changing anything. Small differences from the table above: the water uses 4 painted frames; buildings are not split into wall and roof parts (each object is drawn whole and depth-sorted); Rangkong perches on top of the quest board, and its head turn is the whole bird mirrored. The float lands in the water above the pier.

**When (original plan):** after the MVP launches on 18 Dec, so his start isn't delayed. Steps A1–A5 fit in the school holiday (21 Dec – 1 Jan), before Phase 2 starts on 4 Jan. **Phase 2's exam features keep priority:** if the art slips, the current graphics keep working and the remaining steps wait.

### Risks
| Risk | Mitigation |
|---|---|
| Code-drawn pixel art may look plain next to real hand-made pixel art | Checkpoint after A3. Because the loader accepts PNG files, any sprite can be swapped individually. |
| Screens at 125% or 150% scaling: an art pixel can't be 2.5 screen pixels | Each art pixel is rounded to a whole number of screen pixels, so the world shows slightly larger or smaller on those screens. It stays sharp, with no blurry or uneven pixels. |
| The art competes with Phase 2 for time | Each art step is independent and optional; exam-critical work goes first from 4 Jan. |
| Small characters can be hard to read | 16 × 24 sprites with strong outlines and a contrasting hat colour; checked at the checkpoint on his real laptop. |

## 8. Coins, species and the shop (decided 5 Dec 2026)

- **Wrong answers cost coins** (math and Bahasa; amounts changed in §9), shown on every question ("jawaban salah −5 🪙") and in the result. Coins never go below 0. "Laporkan soal" gives the coins back. Reason: he answers carelessly; 5 coins equals a common fish, so guessing earns nothing.
- **Species (`docs/js/species.js`)**: 200 Indonesian sea creatures in one table, not tied to math topics. Rarity follows difficulty: level-1 question → Biasa (102), level-2 → Langka (76) with a 1-in-10 chance of Sangat langka (22), level-3 → Sangat langka. Sale price by rarity: 5 / 12 / 25. Protected species are left out on purpose. The first nine fish keep their old ids, and old gold counts fold into them. Add a species with one row.
- **Shop (in Pasar Ikan)**: caping and kaos colours (30–120 coins; bought clothes can be switched freely) and six island décor pieces (60–500 coins) that stay on the island and never block walking. Add an item with one row in `SHOP` (and `DECOR` for décor).

## 9. Penalty by difficulty, no daily limit, IPAS start (decided 5 Dec 2026)

- **Penalty by difficulty, inversely:** a wrong answer costs 10 coins at level 1, 6 at level 2 and 3 at level 3 (`PENALTY` in `game.js`), never more than 15 (`MAX_PENALTY`) and never below 0 coins. Why not 15 at level 1: a level-1 fish sells for 5, so a 15-coin penalty would make him earn nothing at the engine's 75% target accuracy; at 10 he still gains from about 67% right.
- **No daily limit:** the 60-minute "Senja tiba" stop is gone; he can play as long as he wants. Minutes are still counted for the parent view (60 minutes stays as a goal line) and the streak (≥30 min on a weekday). The limit of 2 new reading stories a day stays.
- **Time of day:** the island's light follows the laptop's clock (pagi, siang, sore, malam), shown in the HUD. Cosmetic only.
- **IPAS (Phase 3) started:** the Hutan Bakau islet with a boardwalk, mangroves and a Pos Pengamatan. Its questions are blocked on the topic list: the official Kurikulum Merdeka IPAS kelas VI book (buku.kemdikbud.go.id) can't be reached from Claude's environment, so the chapter list must come from you. Proposed format: short observation cards (40–80 words) with 2–3 items each, in the existing formats (PG, PGK MCMA, kategori), levels 1–3, through the same review routine; answers fill a Jurnal Alam. Not built yet: the IPAS pack format in `validate.mjs`, loading IPAS packs, and the Jurnal Alam.
