# Nusa Kail

A small browser game that helps a 6th-grade student (SD, Indonesia) prepare for the **TKA SD/MI** exam in **Matematika** and **Bahasa Indonesia**. He explores a tropical island, fishes and collects sea life, and *answering questions is the gameplay*: every fish is caught by solving a math question, and every message bottle on the beach holds a reading passage.

Play it: **https://ekamahadi.github.io/fishz/** · Parent view: **https://ekamahadi.github.io/fishz/parent.html**

The game is in Bahasa Indonesia. It has no accounts, no chat, no ads and no tracking, and progress is stored only in the browser (`localStorage`).

## Features

- **Questions as gameplay**
  - Fishing at the pier (Teluk Bilangan) asks a math question. Generators (49 of them) make fresh numbers every time, at levels 1–3. They cover numbers (fractions, decimals, percents, KPK/FPB), flat and solid shapes, measurement (length, weight, volume, time, speed, perimeter, area, angles, estimation) and reading data. Figures and charts are drawn by code.
  - Message bottles hold Bahasa reading passages: short texts with several questions each, in the three TKA formats (single answer, choose-all-that-apply, and true/false per statement).
- **Spaced repetition** (`srs.js`): every question moves through review boxes 3 → 7 → 14 days and retires once mastered. A wrong answer comes back later in the same session.
  - The difficulty mix adapts per topic, aiming for about 75–80% correct.
  - At most 2 new reading passages a day.
- **200 sea creatures** (`species.js`), not tied to math topics. Rarity follows the question's difficulty:

  | Question level | Rarity |
  |---|---|
  | 1 | Biasa (102 species) |
  | 2 | Langka (76 species); 1 in 10 is Sangat langka |
  | 3 | Sangat langka (22 species) |

  - Repeats are possible and counted.
  - The collection book (press **B**) shows caught species and grey shapes for the rest.
- **Coins**
  - *Earn:*
    - Sell catches at Pasar Ikan for 5 / 12 / 25 coins by rarity.
    - Finish the daily tasks on the Papan Tugas for +50.
    - Open treasure chests (8 map pieces from correct reading answers) for +60.
  - *Lose:* a wrong answer costs coins by difficulty, inversely (easy questions cost more): level 1 costs 10, level 2 costs 6, level 3 costs 3. One answer never costs more than 15, and coins never go below 0. Reporting a faulty question ("Laporkan soal ini salah") gives the coins back. Tune it with `PENALTY` / `MAX_PENALTY` in `game.js`.
  - *Spend:*
    - Better rods (bigger bag, faster bites).
    - In the **Toko Pulau** shop: caping and kaos colours, and island décor (flower bed, pier lanterns, flag, beach umbrella, campfire). Décor stays on the island for good.
    - The **Perahu Jukung**, a boat he can sail.
- **Sailing:** once he owns the Perahu Jukung, **P** next to it boards it and **P** beside any beach or pier gets off. The walking keys steer it over water, and Space casts the line from the boat with the same questions, bag and rods as the pier. The boat waits where he left it and is back at the pier when the game is reopened.
- **Time of day:** the island's light follows the laptop's clock: pagi, siang, sore and malam, shown in the top bar. It's cosmetic only, and there's no daily play limit.
- **Hutan Bakau** (Phase 3): a mangrove islet reached by a boardwalk. Its observation post serves short IPAS reading cards (40–80 words, 2–3 questions each). Topics come from his kelas VI IPAS book and the IPAS list in his TKA practice book. A right answer pays +5 coins. New cards are limited to 2 a day, counted separately from the bottles.
- **Parent view** (`parent.html`, behind a 4-digit PIN):
  - Today's minutes, a weekday streak (≥30 minutes) and a 14-day chart.
  - Accuracy by subject and topic, and weak areas.
  - How many days of reading stock are left.
  - Reported questions.
  - Export and import of progress as a backup.
- **Pixel art drawn by code:** no image files. Sprites are pixel strings or small drawing functions, painted at 16 art pixels per tile with whole-pixel scaling so they stay sharp.

## Run it locally

You need Node.js 18+. There is no build step and no dependencies.

```bash
node tools/serve.mjs
```

Then open http://localhost:8642/docs/ (the game) or http://localhost:8642/docs/parent.html (the parent view). The same server stores the parent's choices from `review.html`. (Any static web server is enough to play the game.)

Run the tests (math answer keys, spaced repetition, species table, question validator):

```bash
node --test tools/*.test.mjs
```

**Deploying:** GitHub Pages serves the `docs/` folder of `main`. Pushing to `main` updates the live game in about a minute. After an update, browsers may keep the old scripts until a hard reload (Cmd+Shift+R).

## Adding content

- **A sea creature:** add one row to `ROWS` in `docs/js/species.js`: name, rarity, look, colour, accent, pattern. Never rename a species that has shipped, because saved catches are counted by its id.
- **A shop item:** add one row to `SHOP` in `docs/js/game.js`. For décor, also add its picture and position to `DECOR`.
- **A math generator:** add it in `docs/js/math.js`, with its own answer checker in `tools/math.test.mjs`.
- **Bahasa reading passages and IPAS cards** go through a review routine before he sees them. IPAS cards use `"type": "kartu_ipas"`, items use `"subject": "ipas"`, and chapters and sections come from `IPAS_TOPICS` in `tools/validate.mjs`:
  1. Draft a batch as JSON in `content/drafts/` (not committed).
  2. `node tools/validate.mjs content/drafts/<batch>.json` runs the automatic checks: format, word counts, the evidence quote must appear in the passage, duplicates.
  3. Make a copy without answers (`--blind`) and have it solved again independently. Every answer key is compared to that re-solve.
  4. The parent reviews each passage at `http://localhost:8642/review.html?b=<batch>`. Each click is stored right away in `content/drafts/decisions-<batch>.json`.
  5. `node tools/publish.mjs content/drafts/<batch>.json content/drafts/decisions-<batch>.json` copies the approved passages into `docs/content/packs/` and updates `docs/content/manifest.json`.

## Project structure

```
docs/                    the website (GitHub Pages serves this folder)
  index.html             game page: canvas, top bar, dialogs, styles
  parent.html            parent view (PIN, progress, backup)
  js/game.js             the game: world, drawing, fishing, bottles, market and shop, book, time of day
  js/srs.js              learning engine: spaced repetition, adaptive difficulty, daily tasks, streak (no DOM)
  js/math.js             math question generators
  js/bank.js             loads the published Bahasa packs
  js/species.js          the 200 sea creatures, their shapes, and rarity by difficulty (no DOM)
  content/manifest.json  list of published question packs
  content/packs/         approved Bahasa question packs
tools/                   serve.mjs (local server), validate.mjs, publish.mjs and the tests (*.test.mjs)
review.html              local page for reviewing draft batches (needs tools/serve.mjs)
```

## Phases

- **Phase 0–1 (done):** setup, the island, fishing (math) and bottles (Bahasa), spaced repetition, the parent view, pixel art, species, the coin system and the shop.
- **Phase 2 (next):**
  - The shipyard (crafting with geometry and measurement).
  - More level-3 math questions.
  - A full TKA practice exam (*Simulasi*).
- **Phase 3:** IPAS in the Hutan Bakau area. TKA doesn't test IPAS, so it stays a small optional part.
  - **Built:** the islet, the boardwalk, the mangroves and the observation post.
  - **Done:** IPAS reading cards, using the same review routine as the Bahasa passages.
  - **Published:** 18 cards (54 questions). More batches follow the same routine.
