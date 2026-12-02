---
phase: quick
plan: 261202-gd0
subsystem: api, ui, sheets
tags: [google-sheets, nik, winner-display, vip-stage, tdd]
requires: []
provides:
  - "getDataParticipants() reading DATA!A2:B100000 with trimmed nik"
  - "winnerNik field in POST /api/draw and POST /api/redraw JSON responses"
  - "NIK display below winner name in regular dual-pane table and VIP 1-by-1 stage"
affects: []
tech-stack:
  added: []
  patterns:
    - "Safe DOM textContent rendering for sheet-derived winnerNik values"
    - "JetBrains Mono + tabular-nums metadata typography below winner names"
key-files:
  created: []
  modified:
    - sheets.js
    - lib/handlers.js
    - test/sheets.test.js
    - test/handlers.test.js
    - public/index.html
    - public/style.css
    - public/app.js
decisions:
  - "Keep item.winner as the pure participant name and store winnerNik separately so MENANG sheet columns and redraw matching remain unchanged"
  - "Hide/omit NIK row when winnerNik is empty string or null"
metrics:
  duration: ~3m
  completed: 2026-12-02
status: complete
---

# Quick Task 261202-gd0: Display Winner NIK from DATA Sheet Summary

**Read participant NIK from Column B of the `DATA` sheet and render `NIK: {winnerNik}` below the winner name in both the regular winner table and VIP 1-by-1 stage without altering `MENANG` sheet columns or `redraw` matching.**

## Performance

- **Duration:** ~3m
- **Completed:** 2026-12-02
- **Tasks:** 2/2
- **Files modified:** 7

## Accomplishments

1. **Backend & Sheets (`b6949da`)**:
   - Updated `getDataParticipants()` in `sheets.js` to query `DATA!A2:B100000`, skip blank-name rows, and return `{ row, name, nik }` with trimmed `nik` defaulting to `""`.
   - Updated `draw()` and `redraw()` in `lib/handlers.js` to return `winnerNik: winner.nik || ""` alongside `winner: winner.name`.
   - Updated unit tests in `test/sheets.test.js` and `test/handlers.test.js` (TDD RED → GREEN) covering `DATA!A2:B100000` range, `nik` trimming/defaulting, and `winnerNik` in `draw`/`redraw` responses.
2. **Frontend & Container (`e93cf31`)**:
   - Added `#vip-winner-nik` below `#vip-winner-text` in `public/index.html` and bumped asset cache-busters to `?v=1.4.3`.
   - Added `.winner-identity`, `.winner-nik`, and `.vip-winner-nik` styles in `public/style.css` using `JetBrains Mono`, `tabular-nums`, and `--text-muted` (`#94A3B8`) per `design.md`.
   - Updated `public/app.js` to persist `winnerNik` in `session` state (including `restoreSessionState`, `loadPrizeList`, `submitVipCustomPrize`, `runDraws`, `stopVipSpin`, `redrawRow`), render `NIK: ${nik}` via `textContent` when non-empty, and hide it during pending/spinning states or when empty.
   - Rebuilt and restarted `doorprize-app` container on port `3010` via `docker compose up -d --build`.

## Task Commits

1. **Task 1 (TDD):** `b6949da` — `feat(quick-261202-gd0): read NIK from DATA sheet and return winnerNik in draw/redraw API`
2. **Task 2:** `e93cf31` — `feat(quick-261202-gd0): display winner NIK in regular table and VIP stage`

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- `npm test`: 40/40 tests passed across 9 suites (`lib/handlers.js`, `sheets.js`, `lib/shuffle.js`).
- `docker compose up -d --build`: Image built and container `doorprize-app` recreated and running (`0.0.0.0:3010->3000/tcp`).

## Self-Check: PASSED
