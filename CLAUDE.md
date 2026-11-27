# Project Summary

**Name:** Looks vs Legs
**Tagline:** Pick by looks. Survive on legs.

A 3-minute, touch-first, offline in-store game for Gen Z shoppers at LFR stores (Reliance Digital, Croma, Vijay Sales). The shopper picks a laptop the way they normally do (colour and price), then plays three fast skill challenges chosen from what they said matters to them. In each challenge, AI working without a built-in AI engine (through the internet, or squeezed onto the main processor) hits a painful moment, the player taps SWAP TO INTEL AI PC, and the same game turns smooth and fun. Then a Future-Proof challenge shows why a laptop bought today must handle AI apps arriving over the next years, and a Shelf Sniper challenge makes the shopper practise spotting a real AI PC on a shelf. The game reveals what was inside the shopper's first pick, unlocks "powers" badges, and ends with a personal match: one hero Intel AI PC from that store's shelf with price, EMI per month, shelf location, a claim code, a WhatsApp card (including a "convince my parents" version), and a hands-on Proof Passport on the real demo laptop.

## The problem and how the game addresses it

1. **Visible vs invisible.** Shoppers choose on colour, price and thinness; chip generation, AI engine, RAM and battery are invisible. The Gut Pick plus the Reveal makes the invisible visible, and Shelf Sniper trains them to look for the right things.
2. **No felt pain.** Gen Z uses AI daily via browser or phone, so "AI PC" sounds optional. They have never felt cloud-only AI fail. The Pain then Relief rounds make them feel it in situations they recognise (hostel Wi-Fi, resume privacy, reels, games, no plug point).
3. **Long-term performance.** The brief says shoppers pick a PC not meant for long-term use. Future-Proof Tower shows AI features arriving year by year and which laptop keeps up. Battery, smoothness and offline rounds cover day-to-day endurance.
4. **Label confusion inside Intel's range.** Intel Core Series 3 (no "Ultra") is AI-ready with an entry NPU (for example up to 17 TOPS on the ASUS Vivobook 14/15, from Rs 75,990). Intel Core Ultra Series 3 has an NPU of up to 50 TOPS. Two honest tiers (AI PC and AI-ready) plus the Sticker Test and Shelf Sniper resolve this.
5. **Choosing Intel over competitors.** Qualcomm leads NPU TOPS and AMD leads extreme integrated graphics. The honest position is: fewest trade-offs, a 50 TOPS NPU, strong integrated graphics, near-parity battery life, and full x86 app and game compatibility. This is delivered through the opt-in Compare screen and the staff objection handlers.
6. **Shopkeepers cannot explain or close.** Assisted Play, certification, live "interested shopper" alerts, a sales-assist card and a claim-code loop make shopkeepers effective and measurable.
7. **Understanding.** Customer screens never show jargon (no NPU, TOPS, XeSS, x86). They say "the AI engine inside the chip". Comprehension is tested inside the game by Shelf Sniper.

## Goals

1. Grab attention in under 3 seconds from 3 metres away (an attract loop that shows a laptop dying, plus a live "today's best survivor" score).
2. Be a real game: skill-based scoring, combos, boosts, variety, a leaderboard and a two-player Duel, not a guided animation.
3. Deliver the core message in about 3 minutes: AI runs on the laptop itself, so it works offline, keeps files private, runs cool, lasts all day, games smoothly and stays ready for future AI apps; look for Core Ultra Series 3, not only colour and price.
4. Create desire to own a specific laptop (personal match, persona, EMI per month, hands-on proof) and make the next step effortless (shelf location, claim code, WhatsApp share, parent card).
5. Change how shoppers choose: the shopper can pass the Sticker Test on any shelf afterwards.
6. Be playable and sellable by a shopkeeper with no technical background, with measurable sales follow-through.
7. Make an honest, verifiable case against competitors, never naming a brand negatively in the customer flow.
8. Run offline on any store tablet, kiosk PC or demo laptop with a browser.

## Success Criteria

| Metric | Target |
|---|---|
| Attract-to-start rate (staff tally in pilot) | at least 8 percent of passers within 5 m |
| Completion rate (reach finish screen) | at least 65 percent |
| Median session length (Standard Mode) | 2:45 to 3:30 |
| Fun rating (thumbs up on finish screen) | at least 80 percent thumbs up |
| Intent lift (1 to 5, before vs after) | at least +1.0 average |
| Comprehension (Shelf Sniper, 2 or more of 3 correct) | at least 70 percent of players |
| Shortlist is not a pure looks-and-price pick | at least 50 percent of players |
| Finish screen to shelf tap or WhatsApp share | at least 35 percent of completions |
| Proof Passport started by shoppers with intent 4 or 5 | at least 40 percent (where a demo unit is available) |
| Staff alert handled within 2 minutes | at least 70 percent of alerts |
| Claim codes redeemed at billing (sale logged by staff) | tracked per store; target set with Intel and the store in the pilot |
| Pilot staff certified within 5 minutes | 100 percent |
| Network calls needed during play | zero (works in airplane mode) |
| Cold start on a 3-year-old Android tablet | under 3 seconds |

# Code standards and guidelines

1. Simpler is better - do not overcomplicate
2. Comments only when necessary
3. Be concise, short README, no emojis
4. IMPORTANT: Avoid overly defensive programming; avoid isinstance checks; only manage exceptions when necessary
5. Use uv; ALWAYS `uv run xxx`, NEVER `python3 xxx`

Project-specific application:

- Frontend: plain HTML, CSS and ES modules. No framework, no bundler, no npm build step. Canvas 2D or DOM for mini-games.
- Backend: FastAPI plus stdlib `sqlite3`, for events, leads, leaderboard, catalog, alerts, claim codes and staff export. The game must still play if the server is down (events queue in `localStorage` and flush later).
- Dependencies: `fastapi`, `uvicorn`, `segno` (QR), `pytest`. Nothing else.
- Commands: `uv sync`, `uv run uvicorn app.main:app --host 0.0.0.0 --port 8000`, `uv run pytest`.
- No emojis in code, docs or UI; use SVG icons.
- All visible text lives in `web/i18n/*.json`.
- Every number shown as a fact comes from `content/claims.json`.
- Customer-facing strings must not contain the words NPU, TOPS, XeSS, Xe, x86 or Copilot (a test enforces this). Staff screens may.

# Solution Specification

## 1. Core mechanics

**Gut Pick reveal.** Before learning anything, the shopper picks from four shelf-style cards showing only colour, price and thickness. At the end the cards flip to show what was inside (chip, AI engine, RAM, battery). Neutral facts, no scolding: cheap does not mean bad, but it is good to know.

**Pain then Relief swap.** Each priority round is a 20-second skill mini-game. For about 8 seconds the player plays in "Without an AI engine" mode (AI depends on the internet, or runs on the main processor). This is a contrast between two ways of running AI, not between products. A real-life pain event hits (shown with humour, never a hard fail). A giant pulsing button appears: SWAP TO INTEL AI PC. After the swap the same game continues smoothly, the player gets a BOOST meter, and the score jumps. If the player does not tap within 4 seconds, the game swaps automatically.

**Game feel (required, this is what separates it from a video):**
- Skill scoring: the player's own accuracy, timing and combos decide points; nothing is auto-played.
- Combo counter and streak multiplier in every round.
- BOOST: on the AI PC lane, combos fill a meter; tapping BOOST gives 3 seconds of AI assist (visual burst, double points). Only available after the swap.
- Juice: screen shake on pain events, particle bursts on hits, number pop-ups, short haptic vibration through `navigator.vibrate` where supported, optional sound toggle (off by default, stores are loud).
- Variety: each round has a different control (R1 catch, R2 swipe to vault, R3 rhythm lanes, R4 dodge runner, R5 hold-to-work), so the structure never feels repeated.
- Competition: daily leaderboard on the attract screen, "Beat the staff score" target, and Duel mode (section 3).
- Short and skippable: any round can be skipped with a small Skip chip; there is no dead time.

**Fair-play transparency.** The scoreboard has an "Is this rigged?" chip. It explains: pain events are scripted to show what happens when AI has no AI engine to run on, and are not a test of any real laptop or brand; Duel mode compares two real players on the same round; the Proof Passport lets the shopper check the same claims on a real laptop. This protects trust with sceptical Gen Z shoppers.


**Retail-safe rules (nothing in the game may run down any laptop, brand or store product).**
1. The contrast is always between two ways AI can run: "Without an AI engine" and "With an AI engine". It is never between products, brands, models, prices or what the store stocks.
2. No brand, model, logo or real price ever appears on the "Without an AI engine" side. The Gut Pick cards are fictional generic shelf tags, never real SKUs.
3. Anything shown on the "Without" side must be a conditional, category-level fact from the Claims Register (C14, C15), for example "AI in the cloud needs internet".
4. Words such as bad, slow, junk, old or cheap are banned on the "Without" side and in the Reveal (a test enforces this). The Reveal states facts only: chip generation, AI engine yes or no, RAM, battery size.
5. The game says plainly that laptops without an AI engine are fine for everyday work and are simply not built for on-device AI. Staff scripts repeat this and never criticise a laptop the customer is holding or likes.
6. The shortlist includes every Intel AI PC the store stocks from any laptop brand (ranked only by priorities, budget, tier and in-stock flag; no brand is boosted), so partner brands and the retailer are all represented.
7. Other AI PCs (Qualcomm, AMD) never appear as failing in any round. They appear only on the opt-in Compare screen and staff cards, with their strengths stated (C11).
8. Before any pilot, the store category manager and Intel brand and legal review all copy. All text is in `web/i18n/*.json` and `content/*.json` so the review is one pass.

## 2. Modes

- **Standard Mode (default, about 3 minutes):** Gut Pick, 3 priority rounds, Future-Proof Tower, Shelf Sniper, results.
- **Quick Mode (about 2 minutes, for busy shoppers):** 1 priority round, Future-Proof Tower, Shelf Sniper, results. Staff can set it as the default on busy days.
- **Full Mode (about 4 minutes, replay):** all 5 priority rounds. Offered on the finish screen as "Play the other rounds".
- **Duel Mode (2 players, about 3.5 minutes):** for friends or a parent and child. Chosen on S1. Two priority rounds only (from the two players' combined top priorities). In each round both players play the same seeded 20-second round, one after the other: Player A in "Without an AI engine" mode for the full round, Player B in "With an AI engine" (Intel AI PC) mode for the full round, then roles swap for the next round. Scores are compared side by side. Because both players are people, the difference is the AI engine, which is the fairest proof in the game. Then Future-Proof, Shelf Sniper (each plays), finish with a shared match.

## 3. Player flow (Standard Mode, about 3 minutes)

| Time | Screen | What happens |
|---|---|---|
| 0:00 | S0 Attract | 6-second loop: "Wi-Fi: gone. Battery: 3 percent. Deadline: 2 minutes. Can you survive?" Pulsing Start. Today's best survivor and score. Reward text set by the store. |
| 0:03 | S1 Start | Language chips (English, Hinglish, Hindi, Kannada). Solo or Duel. One tap Start. |
| 0:08 | S2 Intent, priorities, budget | Face scale "How much do you want an AI PC today?" (1 to 5). "Pick 2 that matter most": Looks, Price, Battery, Speed, Privacy, Gaming. Budget band chips. |
| 0:20 | S3 Gut Pick | "5 seconds. Which laptop do you take home?" Four cards. No feedback yet. |
| 0:28 | S4 Round intro | "Your day. Three problems. Survive them." Shows the 3 chosen rounds as icons. |
| 0:31 | S5 Priority rounds | 3 x 20 seconds with 1 to 2 seconds between (round choice in section 4). |
| 1:40 | S6 Future-Proof Tower | 15 seconds. |
| 1:57 | S7 Shelf Sniper | 15 seconds, 3 questions. |
| 2:14 | S8 Scoreboard and badges | Situations handled, "Powers unlocked" badges, "Is this rigged?" chip. |
| 2:24 | S9 Reveal | Gut Pick cards flip to show hidden specs. |
| 2:36 | S10 Your Match | Persona, hero laptop card, EMI per month, shelf location, Sticker Test (plain words). Opt-in button "How does this compare to other AI laptops?" |
| 2:56 | S11 Compare (optional) | Honest comparison screen (section 9). Skipped by default. |
| 2:56 | S12 Finish | Fun thumbs, intent again, claim code, WhatsApp QR (own card and parent card), optional lead form (18+), leaderboard initials. |
| 3:10 | S13 Handoff | "Show me on shelf" and "Try it for real" (Proof Passport). Alert goes to staff. Auto-reset after 20 seconds without touch. |

Controls: single-finger tap, swipe or hold. No text input except optional lead form and initials. Minimum touch target 64 px.

## 4. Round selection (personalised)

The shopper's two priorities pick the rounds; the third slot is filled from the default order.

| Priority | Round |
|---|---|
| Battery | R5 Unplugged Day |
| Privacy | R2 Leak Patrol |
| Gaming | R4 Frame Fight |
| Speed | R3 Reel Rush |
| Looks | R3 Reel Rush (content and aesthetics matter to this shopper) |
| Price | R1 Lecture Lifeline |

Duplicates are skipped. Remaining slots fill from the order R1, R5, R2, R3, R4. Mapping lives in `content/tuning.json`.

## 5. The rounds

### R1 Learning: Lecture Lifeline (works offline) - control: catch
- Scenario: bus-stop lecture, unreliable hostel Wi-Fi.
- Mechanic: note bubbles drop, tap to catch them into the notebook, combos build a multiplier. An AI summary bar fills as notes are caught.
- Pain: Wi-Fi bar drops, summary shows "Reconnecting...", bubbles speed up and pile up.
- Relief: Wi-Fi stays crossed out, tag shows "Running on this laptop", summary completes. BOOST auto-catches for 3 seconds.
- Message: "AI that works when your Wi-Fi doesn't."
- Claims: C6, C12. Badge: Offline.

### R2 Work and internship: Leak Patrol (privacy) - control: swipe
- Scenario: polishing a resume and internship application with an AI helper. All documents are fake sample data.
- Mechanic: document cards slide in; swipe each into the vault. Tapping "Improve with AI" on a document starts the AI helper.
- Pain: each document the helper touches flies to a cloud icon labelled "Leaves your laptop"; the vault gauge drains and shield taps cannot stop it.
- Relief: documents are processed inside the laptop outline, the cloud arrow is blocked, the vault stays full. BOOST seals all documents for 3 seconds.
- Message: "Your resume, notes and ideas stay on your laptop."
- On-screen wording: "AI PCs let apps run AI on the laptop itself, so your files can stay local." Staff card adds: only when the app runs its AI locally.
- Claims: C6. Badge: Private.

### R3 Creativity: Reel Rush (cool, quiet, fast) - control: rhythm lanes
- Scenario: finish a reel before the trend dies.
- Mechanic: 4-lane tap-on-beat; each hit applies an effect (background remove, upscale, subtitles) and fills the export bar.
- Pain: fan icon spins and glows red, effects lag so beats are missed, battery drops quickly.
- Relief: fan calm, effects in sync, battery drops slowly. BOOST turns every note in the next 3 seconds into a perfect hit.
- Message: "Creative AI without the heat, the lag or the battery panic."
- Claims: C1, C1b. Badge: Cool.

### R4 Gaming: Frame Fight (smooth play) - control: dodge runner
- Scenario: last round of a match.
- Mechanic: endless dodge runner, tap left or right.
- Pain: frame rate stutters, input delay, visible FPS counter sags.
- Relief: smooth motion, steady FPS counter. BOOST adds an "AI frame boost" glow and a shield for 3 seconds.
- Message: "Games that stay smooth, even on a thin laptop."
- Caption: "On supported games, on supported models." Staff card: 12-Xe-core models are stronger than 4-Xe models.
- Claims: C5, C5b. Badge: Smooth.

### R5 Everyday life: Unplugged Day (battery) - control: hold-to-work
- Scenario: class, cafe, train, hostel, no plug points.
- Mechanic: the day timeline scrolls; hold to "work" at 5 checkpoints while the battery bar drains; release to rest.
- Pain: battery hits red mid-day; a 4-second "find a socket" scramble where every socket is taken.
- Relief: same timeline, battery still healthy; "Leave the charger at home." BOOST gives a power-saver burst.
- On-screen wording: "Up to 27 hours video playback (Intel claim, top configuration). About 9 hours in video calls (Intel claim). Real battery depends on the model; ask staff for the Wh rating."
- Claims: C2, C2b, C3. Badge: All-day.

### R6 Long-term: Future-Proof Tower (always played) - control: tap
- Scenario: the same laptop, Year 1 to Year 4.
- Mechanic: each year a new AI feature card drops (live translation in calls, AI photo and video editing, a built-in AI assistant, AI search across your own files). Tap each card to "install" it before it falls off. The shopper plays on both lanes side by side: left Without an AI engine, right With an AI engine (Intel AI PC) (the shopper taps the same card on both lanes at once, so there is one input).
- Without-an-AI-engine lane: from Year 2 some cards bounce back with "Needs an AI engine". The AI PC lane installs all.
- Caption: "Illustrative. Feature availability varies by app and model."
- Message: "Buy for the next four years, not the next four weeks."
- Claims: C9, C13. Badge: Future-ready.
- Staff card: AI-ready (Core Series 3) laptops run some but not all of these features; recommend Core Ultra Series 3 when the budget allows.

### R7 Spot it: Shelf Sniper (always played, doubles as comprehension test) - control: tap
- Mechanic: three shelf tags appear with only colour, price, chip name and RAM. "Tap the real AI PC" with 6 seconds per question, 3 questions.
  - Q1: a laptop whose tag lists no AI engine vs a Core Ultra Series 3 model.
  - Q2: Intel Core Series 3 (AI-ready) vs Intel Core Ultra Series 3 (AI PC).
  - Q3: a pretty pastel decoy vs a plainer Core Ultra Series 3 with 16 GB.
- Uses real SKUs from the store catalog for the correct answer and fictional distractors. Correct answers follow the Sticker Test rules.
- Scoring: 0 to 3 correct, logged as `sniper_correct`. Badge: Spotter at 2 or more.

## 6. Scoring, badges and persona

**Points.** Each round gives `points` from real player actions. `looks_points = (points_phase1 / seconds_phase1) * round_seconds`; `ai_points = points_phase1 + points_phase2`. A round is "handled" when points reach `survive_threshold` (per-round constants in `content/tuning.json`). Leaderboard score is total `ai_points` plus Shelf Sniper bonus.

**Badges (Powers unlocked, S8).** Offline, Private, Cool, Smooth, All-day, Future-ready, Spotter. A badge unlocks when the AI lane survived that round. Rounds not played show as locked with "Ask staff to show you", which invites a staff conversation and a replay.

**Persona (shown on S10 and in the WhatsApp card).** From the top priority:
- Privacy: Vault Keeper
- Battery: Unplugged Nomad
- Gaming: Frame Warrior
- Speed: Reel Machine
- Looks: Aesthetic Creator
- Price: Smart Spender
- Fallback: All-Rounder

## 7. Reveal, Sticker Test and the personal match

**Reveal (S9).** Each Gut Pick card flips to show chip generation, AI engine (None, AI-ready or AI PC), RAM and battery size. Headline: "You picked on colour and price. Here is what was inside."

**Sticker Test (S10), three checks for any shelf in 10 seconds, in plain words:**
1. The sticker says "Intel Core Ultra" and "Series 3". If it says Intel Core Series 3 without Ultra, it is AI-ready: good value, lighter AI.
2. It has an AI PC badge, or the "Staff verified AI PC" tick on the price tag.
3. 16 GB memory and a battery size (Wh) are listed.

**Your Match (S10).** One hero card, not a table: large laptop image or SVG, persona line ("Your match, Vault Keeper"), why it was chosen in one line, price, EMI per month, shelf location, the three ticks. Two smaller cards below: a value pick and a stretch pick. EMI line: "From about Rs X per month for N months (indicative, check offers at billing)", computed as `price_inr / emi_months` using `config.json`, with no interest assumed unless the store sets a note.

**Looks remain a filter, but last.** The shortlist is filtered to AI PCs first and then ranked by priorities; a shopper who chose Looks sees the best-looking AI PCs.

## 8. Recommendation engine (`app/recommend.py`)

Inputs: budget band, top-2 priorities, round performance, in-stock catalog.

1. Hard filter: `in_stock` and `tier` in `ultra`, `core3`. No brand weighting; ranking never uses `brand`.
2. If the budget allows any `ultra` SKU, rank `ultra` above `core3`. Otherwise show the best `core3` SKUs labelled "AI-ready, best value in your budget" plus one stretch `ultra` SKU labelled "Rs X more for a full AI PC".
3. Score = `0.35 * budget_fit + 0.30 * priority_fit + 0.20 * ai_tier_score + 0.15 * spec_score`.
   - `budget_fit`: 1 inside band, linear decay to 0 at 25 percent over.
   - `priority_fit`: Battery uses `battery_wh`; Speed uses cores and RAM; Gaming uses `gpu_class` (`arc12` above `arc4` above `basic`); Privacy uses `npu_tops`; Looks uses `colours` count and `weight_kg`; Price uses lower price.
   - `ai_tier_score`: 1.0 for `ultra` with `npu_tops` at least 40, 0.5 for `core3`, else 0.
   - `spec_score`: RAM at least 16 GB, SSD at least 512 GB, battery at least 55 Wh.
4. Return the hero pick plus a value pick and a stretch pick, each with a one-line reason from the top priority (for example "Chosen for Battery: 70 Wh").
5. If nothing fits the budget, return the closest in-stock options and say so plainly.

Catalog file `content/catalog.csv`: `sku, brand, model, price_inr, cpu_name, tier, npu_tops, ram_gb, ssd_gb, battery_wh, gpu_class, weight_kg, colours, shelf_location, in_stock, staff_verified`.

## 9. Compare screen (S11, opt-in) and competitor handling

Purpose: answer the "why Intel over other AI laptops" question honestly. Shown only when the shopper taps "How does this compare to other AI laptops?" on S10, and always available to staff.

- Plain-language rows by priority (AI speed, graphics, battery, apps and games, price range). Each row says where other AI laptop chips lead (from claim C11) and where Intel stands. The closing row: "Intel: no weak spot, and every app and game you already use runs normally."
- "Check your apps": the shopper taps the apps and games they use; entries come from `content/app_compat.json` and are shown only if verified. Anything unverified is hidden, never guessed.
- Rules: no brand named negatively; every statement comes from the Claims Register; flag `compare_enabled` in `config.json` defaults to false in the customer flow until Intel brand and legal review has approved the wording, and is always on in staff mode.

## 10. Staff mode (playable and sellable by shopkeepers)

Entry: long-press the bottom-right corner for 2 seconds, then 4-digit PIN from `content/config.json`.

1. **Assisted Play.** A cue-card strip gives the staff member one line to say per round (for example R1: "Kabhi Wi-Fi gaya aur kaam atka?"). Toggleable, hidden from customers. Text in `content/scripts.json` for all languages.
2. **Staff Certification (5 minutes).** Staff play once with tooltips, then a 5-question tap quiz: what the AI engine is in one line, Core Ultra vs Core Series 3, the Sticker Test, how to answer the Snapdragon objection, what never to claim. Pass shows "AI PC Certified" and logs a staff id.
3. **Quick-start card.** `/staff/quickstart` is a one-page printable sheet: how to start a game, the 3 sentences to say when a shopper finishes, how to read an alert, how to redeem a code. Learnable in 60 seconds.
4. **Live alerts.** When a shopper reaches S10 with intent 4 or 5, or taps "Show me on shelf", an alert is created. `/staff/live` (opened on a staff phone on the store Wi-Fi) polls every 5 seconds and shows: shopper persona, shortlist, shelf location, time. Staff tap "I'm going" to claim it. Fallback when there is no LAN: a bright badge in the kiosk corner. This puts the shopkeeper next to the right shopper at the right moment.
5. **Sales assist card.** Tapping an alert opens the matched laptop with 3 talking points generated from catalog fields and the Claims Register (battery Wh, memory, AI tier), the 3-step close (Sticker Test on the shelf, Proof Passport on the demo unit, EMI and the store offer), and the honest compare card.
6. **Claim code and redemption.** Each finished session gets a 4-character claim code, shown on S12 and in the WhatsApp message. At billing the staff open Redeem, enter the code, pick the SKU sold or mark "no sale". This closes the loop: the dashboard shows which sessions turned into sales and which SKUs.
7. **Objection handlers** (tap a button, read 2 lines):
   - "It is costlier": show EMI per month and the AI-ready option plus the stretch to a full AI PC.
   - "I use ChatGPT on my phone": replay R1 and R2, then the Proof Passport offline test.
   - "Snapdragon has more TOPS or longer battery": Qualcomm leads NPU TOPS, but TOPS is not the daily experience; ask which apps and games they use; x86 runs them without emulation; Intel's battery claims are near parity; verify against their apps.
   - "AMD is better for gaming": AMD's top chips have strong graphics; Core Ultra Arc graphics are competitive in a thin laptop and add AI; match to budget and games.
   - "I want pink": show AI PCs in colours the store stocks; never push a non-AI laptop for colour.
   - "I need to ask my parents": send the parent card.
   - "Which one is a real AI PC?": run the Sticker Test on the shelf together.
8. **Staff Certification leaderboard.** Dashboard shows per staff member: assisted sessions, alerts handled, codes redeemed. The manager decides rewards.
9. **Claims Register viewer, catalog editor (CSV import and export), settings** (reward text, default language and mode, EMI months, compare flag, Live Proof and Proof Passport on or off).
10. **Daily dashboard.** Games started and completed, fun rating, average intent lift, Shelf Sniper comprehension, top 5 recommended SKUs, shelf taps, WhatsApp shares, leads, alerts and response time, redemptions.
11. **Leaderboard reset** and **CSV export** of events, leads and redemptions (PIN-gated).

## 11. Proof Passport and Live Proof (real hardware, hands-on)

This is where "I like this" becomes "I want this". Shown on S13 when the store has an Intel AI PC demo unit with the game running or a printed card set at the unit. Staff stamp each task in the app.

Stamps (each 30 seconds, done by the shopper with staff beside them):
1. **Offline test.** Turn on Airplane mode, run a local summarise or image task in Intel AI Playground, see it complete with no internet.
2. **Cool and quiet test.** Turn on Windows Studio Effects background blur in a video call app; open Task Manager, Performance, NPU to see the AI engine doing the work while the processor stays low.
3. **Sticker test for real.** Find the three ticks on the real laptop's sticker and spec sheet.

Rewards: each stamp is logged; the store's reward text decides the prize (for example an entry into a store draw). The game never promises a prize on its own.

Demo unit checklist (content/proof_cards.json, staff screen): Intel AI Playground installed (Essentials build on Core Series 3), Studio Effects enabled, Task Manager shortcut on the taskbar, Airplane mode toggle reachable. If any item is not ready, an 8-second recorded loop labelled "Recorded demo" plays instead. Labels stay honest: "Simulated" in rounds, "Live on this laptop" in the Passport.

## 12. Claims Register (`content/claims.json`)

Only these facts may appear in the UI or staff cards. Each entry: `id, text, tier_scope, source_url, source_type, verified_on, status, shown_in`. Verify every `verified_on` date before each store rollout. Always say "up to". Never say "best", "fastest" or "most secure". Never name a competitor negatively.

| ID | Claim | Source type |
|---|---|---|
| C1 | Core Ultra Series 3 NPU delivers up to 50 TOPS | Vendor, press |
| C1b | Arc integrated GPU on top models adds up to about 120 TOPS for heavier AI | Vendor, press |
| C1c | Up to 180 TOPS across CPU, GPU and NPU (staff card only) | Vendor |
| C2 | Up to 27 hours video playback on Intel's top reference configuration | Vendor |
| C2b | About 9 hours in a Teams call and about 7 hours UL Procyon on a typical configuration | Vendor, press |
| C3 | Battery life depends on battery size (Wh) and model | Press |
| C5 | XeSS 3 multi-frame generation up to 3x frames on supported games | Vendor, analyst |
| C5b | 12-Xe-core models are stronger for gaming than 4-Xe-core models | Vendor |
| C6 | Series 3 can run language-model tasks locally, reducing reliance on internet and keeping data on device | Vendor |
| C7 | Intel Core Series 3 is AI-ready (up to 40 platform TOPS); some models list an NPU of 17 TOPS | Vendor, retail listing |
| C8 | Core Ultra 5 and 7 Series 3 list about 47 and 49 TOPS NPU in India | Retail listing |
| C9 | Copilot+ PC requires a 40+ TOPS NPU | Platform |
| C10 | Arm vs x86 compatibility, per app (hidden until each is verified) | Analyst, per app |
| C11 | Qualcomm leads NPU TOPS (Snapdragon X2 Elite 80 TOPS); AMD leads extreme integrated graphics; Intel minimises trade-offs and keeps x86 compatibility | Analyst |
| C12 | Intel AI Playground runs generative AI locally on Core Ultra Series 3 and Core Series 3 (Essentials needs 12 GB or more RAM) | Vendor |
| C13 | Some Windows AI features are designed for Copilot+ PCs (status amber: confirm the current list with Microsoft before use) | Platform |
| C14 | AI features that run in the cloud need an internet connection | General fact |
| C15 | A dedicated AI engine is designed to run AI work more efficiently than the main processor (design intent; actual results vary by model) | Vendor, press |

## 13. Technical architecture

Offline-first PWA plus one small local server.

- `web/` static app served by FastAPI; a service worker caches everything so the game runs without internet or server after first load.
- `app/` FastAPI with SQLite. Local network only (kiosk and staff phones on store Wi-Fi).
- State machine in `web/js/state.js` with states S0 to S13. Each round is a module exporting `{ id, durationMs, init, update, render, onPain, onSwap, result }`, so rounds are built and tested independently. Duel mode reuses the same modules with a seeded random generator so both players get identical rounds.
- Rendering: Canvas 2D for R3, R4, R6; DOM and CSS for R1, R2, R5, R7 and non-round screens.
- Performance budget: 60 fps on a mid-range Android tablet; each asset under 200 KB; whole app under 3 MB; SVG and CSS animation first.
- Works in portrait and landscape; Chrome `--kiosk` mode.
- Idle reset: 20 seconds without touch returns to S0 and clears session state.

### Folder structure

```
looks-vs-legs/
  CLAUDE.md
  README.md
  pyproject.toml
  app/
    main.py            routes and static serving
    db.py              sqlite schema and queries
    recommend.py       recommendation engine
    staff.py           pin, export, dashboard, alerts, redeem
  web/
    index.html
    manifest.webmanifest
    sw.js
    css/ tokens.css components.css screens.css app.css
    styleguide.html
    js/
      main.js state.js engine.js i18n.js api.js seed.js juice.js
      rounds/ gut.js lecture.js leak.js reel.js frames.js battery.js tower.js sniper.js
      screens/ attract.js start.js intent.js intro.js scoreboard.js reveal.js match.js compare.js finish.js handoff.js
      staff/ staff.js live.js redeem.js quickstart.js
    i18n/ en.json hinglish.json hi.json kn.json
    assets/ icons.svg laptop.svg fonts/ sfx/
  content/
    catalog.csv claims.json gut_cards.json scripts.json objections.json
    tuning.json config.json app_compat.json proof_cards.json
  tests/
    test_recommend.py test_claims.py test_scoring.py test_api.py test_copy.py test_tokens.py
```

### Data model (SQLite)

- `sessions(id, started_at, ended_at, language, mode, staff_id, completed, intent_before, intent_after, fun_rating, budget_band, priorities, rounds_played, gut_pick_card, sniper_correct, persona, claim_code, ai_points, without_engine_points)`
- `events(id, session_id, ts, name, payload_json)`; names: `start, intent_before, priorities, budget, gut_pick, round_start, pain_event, swap_tap, swap_auto, boost_used, round_end, tower_end, sniper_answer, reveal_view, match_view, compare_open, shelf_tap, whatsapp_tap, parent_card_tap, fun_rating, intent_after, passport_stamp, idle_reset`
- `leads(id, session_id, name, phone, consent_text_version, consent_at)` created only if the shopper is 18+ and ticks consent
- `alerts(id, session_id, persona, sku_list, shelf_location, created_at, claimed_by, claimed_at)`
- `redemptions(id, claim_code, staff_id, sku, sold, redeemed_at)`
- `passport_stamps(id, session_id, stamp, staff_id, stamped_at)`
- `leaderboard(day, initials, ai_points)`
- `staff(id, name, certified_at)`
- Catalog loaded from `catalog.csv` into memory; edits write back to the CSV.

### API (local only)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/config` | default language, mode, flags, reward text, EMI months |
| POST | `/api/events` | batch events (client queues when offline) |
| POST | `/api/recommend` | budget band, priorities, performance in; hero, value and stretch picks out |
| GET, POST | `/api/leaderboard` | today's top 10; add initials and score |
| POST | `/api/leads` | lead with consent |
| GET | `/api/qr?text=` | SVG QR via `segno` |
| POST | `/api/staff/login` | PIN check |
| GET | `/api/staff/dashboard` | daily metrics |
| GET | `/api/staff/live` | open alerts (polled every 5 seconds) |
| POST | `/api/staff/alerts/{id}/claim` | "I'm going" |
| POST | `/api/staff/redeem` | claim code, SKU, sold or no sale |
| POST | `/api/staff/stamp` | Proof Passport stamp |
| GET, POST | `/api/staff/catalog` | read, import CSV |
| GET | `/api/staff/export` | events, leads, redemptions CSV |

### WhatsApp share (no WhatsApp API)

S12 shows two QR codes encoding `https://wa.me/?text=<URL-encoded text>`:
- **My card:** persona, hero laptop with price, EMI per month, shelf location, the 3 ticks of the Sticker Test, store name, claim code.
- **Parent card:** "Why this laptop" in three plain lines built only from Claims Register facts (works offline, lasts longer, keeps your files on the laptop), price, EMI per month, store name, claim code.

The shopper scans, WhatsApp opens with the message prefilled, and they send it to themselves, a friend or a parent.

## 14. UI and UX specification

### 14.1 Theme: "Arcade Night"
Feels like a bright arcade cabinet in a dark store aisle: dark playfield, glowing neon, chunky sticker-style buttons. Confident and playful, never corporate, never a spec sheet. Gen Z reads it as a game first and a sales tool last.

- **Mood words:** neon, chunky, snappy, punchy, playful, honest.
- **Two-sided colour code (always paired with a text label and an icon, never colour alone):** the AI-engine side is cool cyan and Intel blue; the without-AI-engine side is warm coral. Pain moments glitch and desaturate; relief moments flash cyan.
- **Shapes:** large rounded corners (24 px cards, 999 px pill buttons), 3 px outlines on key buttons, soft outer glow on active elements, no thin hairlines, no drop shadows heavier than the glow.
- **Imagery:** all laptops are drawn in code as a generic SVG silhouette (`web/assets/laptop.svg`) with a colour fill; no brand photos or logos in gameplay. The match card may show an optional catalog image if the store provides a licensed one.
- **Brand:** Intel logo only in the fixed header slot and on the match card, using the approved asset and clear-space from Intel brand guidelines (placeholder file until supplied). Do not recolour or animate it.

### 14.2 Design tokens (`web/css/tokens.css`, the only place colours, sizes and timings are defined)

```
--bg-0: #0B0F1A;      /* app background (ink navy) */
--bg-1: #141B2D;      /* cards and panels */
--bg-2: #1E2742;      /* raised elements */
--line: #2C3858;      /* outlines */
--text: #F5F7FF;      /* primary text */
--text-dim: #A9B3D1;  /* secondary text */
--ai: #00D4FF;        /* with an AI engine (neon cyan) */
--intel: #0068B5;     /* Intel blue; confirm against Intel brand guidelines */
--without: #FF5A4D;   /* without an AI engine (coral) */
--win: #2EE59D;       /* success, correct, survived */
--combo: #FFD23F;     /* combo, boost, rewards */
--warn: #FF9F1C;      /* low battery, caution */
--glow-ai: 0 0 24px rgba(0,212,255,.55);
--glow-without: 0 0 24px rgba(255,90,77,.5);
--r-card: 24px; --r-pill: 999px;
--tap-min: 64px;
--space: 4px;         /* scale: 4, 8, 12, 16, 24, 32, 48, 64 */
--t-fast: 120ms; --t-base: 240ms; --t-slow: 480ms;
--ease-pop: cubic-bezier(.2,1.4,.4,1);   /* overshoot for rewards */
--ease-out: cubic-bezier(.16,1,.3,1);
```

Contrast: all text on `--bg-*` must reach WCAG AA (4.5:1; 7:1 for body text on a tablet in store lighting). Verified by a test that reads the tokens.

### 14.3 Typography (self-hosted, offline; all OFL licensed)
- Display and headings: **Space Grotesk** Bold (headings 48 to 96 px on tablet).
- Body and UI: **Inter** Medium (28 px minimum for body, 22 px minimum for captions and legal text).
- Numbers (scores, timers, combo): **Space Grotesk** Bold with tabular figures.
- Hindi: **Noto Sans Devanagari**. Kannada: **Noto Sans Kannada**. Both as subset `woff2` files; fallback `system-ui`.
- Fonts total under 400 KB. Text containers must tolerate 30 percent longer strings (Hinglish, Hindi, Kannada), so wrap and never fix widths on text.
- Instruction text on game screens: at most 5 words, sentence case, verb first.

### 14.4 Core components (`web/css/components.css`)
- **Button primary:** pill, `--ai` fill, dark text, 3 px outline, min height 72 px, glow on press, scale to 0.96 on press with `--t-fast`.
- **Button swap (SWAP TO INTEL AI PC):** full width of the playfield (min 120 px tall), `--ai` to `--intel` gradient, pulsing glow every 800 ms, appears with `--ease-pop`.
- **Chip:** pill selector, 64 px tall, selected = filled with outline, used for language, priorities, budget.
- **Card:** `--bg-1`, 24 px radius, 24 px padding, optional glow in `--ai` or `--without`.
- **Lane label:** small pill at top of the playfield, "WITHOUT AI ENGINE" (coral, with a cloud icon) or "WITH AI ENGINE" (cyan, with a chip icon). Switches with a flip animation on swap.
- **Meter:** horizontal bar with icon and label (Offline, Privacy, Cool, Smooth, Battery); fills with `--t-slow`.
- **Timer ring:** circular countdown top right of every round, turns `--warn` in the last 5 seconds.
- **Combo counter:** big number with "x" prefix, `--combo`, pops with `--ease-pop` on every increment.
- **Badge:** circular sticker, 96 px, icon plus label; locked state is dimmed with a lock icon and "Ask staff to show you".
- **Toast and modal:** bottom sheet style, one primary action, dismiss on outside tap.
- **Face scale:** five large emoji-free face icons (SVG) for the 1 to 5 intent question.
- **Icons:** one SVG sprite (`web/assets/icons.svg`), 2.5 px stroke, rounded caps. No emoji characters anywhere.

### 14.5 Layout system
- Design base: **1280 x 800 landscape tablet**; fully supported **800 x 1280 portrait**; phone (360 x 800) works for the staff pages and as a fallback.
- Safe margins 48 px (tablet), 24 px (phone). Primary actions in the bottom third of the screen for one-hand reach. Left-handed layout flips action buttons (staff setting).
- Persistent header (64 px): Intel logo slot (left), store reward text or leaderboard ticker (centre), language chip and sound toggle (right). Header hides during rounds to maximise the playfield.
- Persistent footer chip (small): "Skip" during rounds, "Back" on info screens.
- One idea per screen; no scrolling on any customer screen; staff pages may scroll.

### 14.6 Screen-by-screen layout

**S0 Attract.** Full-bleed dark screen. Centre: a large laptop SVG with a glitching display showing "Wi-Fi: gone. Battery: 3%". Under it, the line "Can you survive 2 minutes?" in 96 px. Bottom: pulsing primary button "Tap to play". Top-right: "Today's best: AAA 1,240" ticker. Bottom-left: store reward text in a small card. Background: slow drifting neon grid. Loops every 6 seconds.

**S1 Start.** Centre: big title "Looks vs Legs". Row of 4 language chips. Two large cards side by side: "Play solo" and "Play with a friend". Start happens on tapping a card.

**S2 Intent, priorities, budget.** Three steps in one screen, each revealing after the previous tap, never more than one question visible: (1) five face icons with the question "How much do you want an AI PC today?"; (2) six chips (Looks, Price, Battery, Speed, Privacy, Gaming), pick 2, with a progress dot row; (3) budget chips (Under Rs 60k, Rs 60k to 90k, Rs 90k to 1.3L, Above Rs 1.3L). Bottom: primary button enabled only when complete.

**S3 Gut Pick.** Four shelf-tag cards in a row (2 x 2 in portrait). Each card: colour swatch laptop silhouette, price, "thin" or "regular" tag. A 5-second countdown bar across the top. Tapping a card plays a small "got it" pulse and moves on. No right or wrong feedback.

**S4 Round intro.** Three round icons in a row on a horizontal "day" line (morning to night) with their names; the first pulses. Text: "Your day. Three problems." Auto-advance after 3 seconds, tap to skip.

**S5 Round screen (all five rounds).** Layout: top bar (round name left, timer ring right); lane label under it; large playfield in the centre; bottom HUD with combo counter (left), the round's meter (centre), BOOST button (right, appears after swap and fills with combos). On the pain event: playfield desaturates and glitches for 400 ms, coral vignette, the swap button slides up from the bottom. On swap: cyan flash wipe from the swap button outward (480 ms), lane label flips, colours return, particle burst, score pops.

**S6 Future-Proof Tower.** Two vertical lanes side by side, labelled "WITHOUT AI ENGINE" and "WITH AI ENGINE", with a year ladder on the left (Year 1 to Year 4). Feature cards (icon and 2-word name) fall down both lanes at once; one tap installs on both. Coral lane cards that need an AI engine bounce back with a "needs AI engine" tag; cyan lane cards snap into a growing tower.

**S7 Shelf Sniper.** Three shelf tags side by side styled like real price tags (colour swatch, price, chip name, memory). Top: question "Tap the real AI PC", a 6-second bar, and question dots (1 to 3). Correct tap: green pop and "+1"; wrong tap: the correct card pulses, with a one-line reason ("Look for Ultra and Series 3").

**S8 Scoreboard and badges.** Two animated horizontal bars labelled "Without AI engine" and "With AI engine", then a row of 7 badges that stamp in one by one (stagger 150 ms). Small "Is this rigged?" chip opens a modal. Primary button "See what was inside".

**S9 Reveal.** The four Gut Pick cards flip one after another (600 ms each, 200 ms stagger) to show a spec list: chip generation, AI engine (None, AI-ready or AI PC chip), memory, battery size. The card the shopper picked has an outline. Headline above: "You picked on colour and price. Here is what was inside."

**S10 Your Match.** Left 60 percent: hero card with large laptop SVG (or catalog image), persona title ("Your match, Vault Keeper"), model name, price, "From about Rs X/month", shelf location pill, and three tick rows (Sticker Test). Right 40 percent: two smaller cards (value pick, stretch pick) and a secondary button "How does this compare to other AI laptops?" (only if `compare_enabled`). Primary button "Show me on the shelf".

**S11 Compare (optional).** Five rows, one per priority, each with a plain sentence and a small bar; a final row "Intel: no weak spot". A "Check your apps" chip row below. Back button to S10.

**S12 Finish.** Top: thumbs up and thumbs down (fun rating) and the face scale again. Centre: claim code in a large dashed ticket card ("Your code: AB7K"). Two QR cards side by side ("Send to me", "Send to my parents"). Below: optional "Join the draw" lead form behind an "I am 18 or older" tick. Leaderboard initials entry (3 letters, big on-screen keys) if the score is top 10.

**S13 Handoff.** Big card "Try it for real" with a 3-stamp Proof Passport row; secondary card "Walk to Shelf B3" with the shelf location. A staff has been notified line. 20-second idle bar at the bottom, then reset to S0.

### 14.7 Motion and feedback
- Screen transitions: horizontal slide, `--t-base`, `--ease-out`. Never fade to black.
- Reward moments (combo, badge, correct answer): scale overshoot with `--ease-pop`, particle burst of 12 to 20 squares in `--combo` or `--win`.
- Pain moment: 400 ms glitch (horizontal slice offset, chromatic split), desaturate to 40 percent, red vignette, short vibration (60 ms).
- Swap moment: cyan radial wipe 480 ms, lane label flip 300 ms, vibration (30 ms).
- BOOST: playfield tint cyan, speed lines, 3-second bar draining.
- Respect `prefers-reduced-motion`: replace glitch, shake and flashes with simple fades; no flashing faster than 3 Hz at any time.
- Target 60 fps; if the frame time exceeds 20 ms for 2 seconds, `juice.js` disables particles and shake automatically.

### 14.8 Sound (optional, off by default)
Seven short effects under 20 KB each: tap, combo, pain buzz, swap whoosh, boost, badge stamp, correct. Sound toggle in the header. Never autoplay on the attract screen unless the store enables it.

### 14.9 Copy tone
Short, playful, honest, second person. Examples: "Wi-Fi gone. Still got this?" "Tap the notes!" "One tap. Problem gone." "Leave the charger at home." No exclamation stacks, no hype words (best, ultimate, revolutionary), no jargon. Hinglish copy is written by a native speaker, not machine-translated; Kannada and Hindi are reviewed by a native reader before pilot.

### 14.10 Accessibility
64 px minimum tap targets, AA contrast, icon plus label plus colour, larger-text option (scale to 125 percent), left and right handed layouts, no timing-only information (every pain event also has a text caption), captions on all sounds.

### 14.11 Style guide page
`/styleguide` (dev only) renders every token, component and state (default, pressed, disabled, locked, pain, relief) in all four languages and both orientations. It is the visual acceptance check for Phase 0 and is reviewed before round work begins.

## 15. Privacy and compliance (India)

- Follows the Digital Personal Data Protection Act, 2023: purpose-limited consent text, minimal data, deletion on request.
- Gameplay is anonymous. Only initials (leaderboard), an optional phone number (lead) and the claim code are stored.
- The lead form appears only after "I am 18 or older" is ticked; under-18 players still get the WhatsApp cards with no data capture.
- All data stays on the store device; no third-party SDKs and no outbound analytics.
- Events older than 30 days and leads past the configured retention period are purged automatically.
- Only fake sample data appears in Leak Patrol.
- Comparative content (S11) stays off in the customer flow until Intel brand and legal review has approved the wording.

## 16. Build plan (for Claude Code, in this order)

Each phase ends with an acceptance test. Do not start the next until it passes.

**Phase 0 (skeleton):** repo, `pyproject.toml`, FastAPI serving `web/`, state machine with placeholder screens S0 to S13, i18n loader, design tokens (section 14.2), self-hosted fonts, core components (section 14.4), the style guide page, `juice.js` (shake, particles, combo pop-ups, vibrate).
Acceptance: `uv run uvicorn app.main:app` runs, every screen is reachable by tap, language switch works. `/styleguide` shows all components and states in 4 languages and both orientations; the contrast test passes.

**Phase 1 (core loop):** S0 to S5, round engine with swap and BOOST, R1, R2 and R5, round selection, scoreboard.
Acceptance: Quick Mode style playthrough in about 90 seconds, works in airplane mode, scores come from real play, a new player says "I want another go" in the first 3 test shoppers.

**Phase 2 (problem-solving payload):** R6 Future-Proof Tower, R7 Shelf Sniper, Reveal, Your Match (persona, hero card, EMI, Sticker Test), recommendation engine, catalog CSV, finish screen, claim code, WhatsApp cards.
Acceptance: shortlist changes with budget and priorities; `uv run pytest tests/test_recommend.py` passes; both QR codes open a valid WhatsApp message; Shelf Sniper logs correct answers.

**Phase 3 (full game):** R3, R4, leaderboard, Duel mode with seeded rounds, badges, idle reset, Hinglish and Hindi copy, sound toggle.
Acceptance: Standard Mode runs 2:45 to 3:30; Duel runs about 3:30; no screen needs more than 5 words to read at a time.

**Phase 4 (shopkeeper layer):** staff mode, Assisted Play, certification, quick-start card, live alerts, sales assist card, claim-code redemption, objection handlers, claims viewer, dashboard, CSV export.
Acceptance: a non-technical person plays, certifies, claims an alert and redeems a code in under 10 minutes without help.

**Phase 5 (proof and polish):** Proof Passport and Live Proof with recorded fallback, Compare screen behind its flag, app compatibility data, Kannada, accessibility and performance pass, short README.
Acceptance: 60 fps on a mid-range tablet, app under 3 MB, offline cold start under 3 seconds.

Minimum demo if time is short: Phases 0, 1 and 2 (it already has the swap mechanic, Future-Proof, Shelf Sniper, the Reveal, the match and the WhatsApp cards) plus the recorded Live Proof loop.

## 17. Testing

- `test_recommend.py`: budget bands, tier rule (core3 fallback plus ultra stretch), in-stock filter, empty-match message, reason line.
- `test_claims.py`: every claim has a source URL and `verified_on`; no UI string contains a number that is not in the register.
- `test_tokens.py`: every text and background token pair in `tokens.css` meets the contrast ratios in section 14.2; no hard-coded colours outside `tokens.css`.
- `test_copy.py`: no customer-facing string contains NPU, TOPS, XeSS, Xe, x86 or Copilot, and no string on the "Without an AI engine" side or in the Reveal contains bad, slow, junk, old, cheap or a brand name.
- `test_scoring.py`: projection maths, survive thresholds, badges, persona choice, leaderboard points, seeded rounds produce identical sequences.
- `test_api.py`: event batching, lead stored only with consent flag, PIN gate, alert creation rule (intent 4 or 5 or shelf tap), claim-code redemption.
- Manual: airplane-mode full run, portrait and landscape, all languages, 3 real shoppers aged 18 to 25, 1 pair of friends in Duel mode, 2 shopkeepers who have never seen it. Pass when each completes unaided, the shopper states the Sticker Test afterwards, and the shopkeeper closes at least one alert.
