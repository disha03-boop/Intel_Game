# Looks vs Legs

Pick by looks. Survive on legs. A touch-first, offline in-store game that shows shoppers why an Intel AI PC beats a laptop chosen on colour and price.

**How it plays (about 4 minutes):** the shopper picks a laptop by looks, then lives one student day twice (bus lecture, internship interview, reel edit, game night, "2 years later"). They are the brain of the laptop: each task is routed to the Processor, Graphics, Cloud AI or the AI Engine. Day 1 runs on their pick (no AI engine: heat, battery drain, Wi-Fi stalls, files leaving the laptop). After a chip-swap cinematic, day 2 runs the same tasks on an Intel AI PC. Results compare their real numbers, then Shelf Sniper, the reveal, their personal match and the WhatsApp cards. The simulation (`web/js/sim.js`) models CPU, GPU and NPU behaviour and is covered by tests.

## Run

```
uv sync
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

If Windows blocks the `uvicorn.exe` launcher (Smart App Control), run `uv run python -m uvicorn app.main:app --host 0.0.0.0 --port 8000` instead.

Open `http://localhost:8000` on the kiosk (Chrome `--kiosk` works). After the first load a service worker caches the game, so it keeps playing in airplane mode; events queue in the browser and upload when the server is back.

- Staff mode: hold the bottom-right corner for 2 seconds, then enter the PIN (default `2580`, change it in Settings).
- Live alerts on a staff phone: `http://<kiosk-ip>:8000/staff/live` (also shown as a QR code in Staff mode > Home).
- Printable quick-start card: `/staff/quickstart`.

## Test

```
uv run pytest
```

Node.js is used by the tests to check the browser scoring code and the offline copy of the recommendation engine.

## Before a store rollout

- Replace `content/catalog.csv` with the store's real stock (Staff mode > Catalog > Import CSV). The bundled catalog is sample data.
- Verify every entry in `content/claims.json` against its source and update `verified_on`. All entries ship as `verify_before_rollout`.
- Keep `compare_enabled` off until Intel brand and legal review approves the Compare wording.
- Tick the demo-unit checklist (Staff mode > Demo unit); otherwise the Proof Passport plays the recorded demo.

## Layout

- `app/` FastAPI server, SQLite (`data/lvl.db`), recommendation engine, staff API.
- `web/` the game: plain HTML, CSS and ES modules. Rounds live in `web/js/rounds/`, screens in `web/js/screens/`, staff tools in `web/js/staff/`.
- `web/i18n/` all visible text (English, Hinglish, Hindi, Kannada).
- `content/` catalog, claims register, tuning, cards, scripts, objections and settings.
