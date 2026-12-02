---
phase: quick-261202-din
plan: 01
subsystem: ui, api, sheets
tags: [vip, on-the-spot, google-sheets, keyboard-guard, docker]
status: complete
requires:
  - phase: quick-261202-dea
    provides: VIP sheet separation and VIP stage UI
provides:
  - Empty VIP sheet 200 session start and on-the-spot VIP prize logging to VIP!A:B
  - On-the-spot VIP prize input bar (#vip-input-row) in #vip-stage
  - Global keyboard shortcut activeElement guard for INPUT/TEXTAREA
affects: [public/index.html, public/style.css, public/app.js, sheets.js, lib/handlers.js]
tech-stack:
  added: []
  patterns:
    - "On-the-spot VIP fallback: draw() appends [prizeName, 'SUDAH'] to VIP!A:B when no matching VIP row exists"
    - "Stage-mode & spin hiding: #vip-input-row hidden during spinning/stopping and [data-stage-mode='true']"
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
  - "GET /api/session/start?mode=vip returns 200 with empty arrays when VIP sheet is empty so operators can immediately type on-the-spot prizes"
  - "POST /api/draw falls back to appendVipPrizeDone(prizeName) when isVip is true and no matching row exists in VIP sheet"
metrics:
  duration: ~3m
  completed: "2026-12-02"
---

# Quick Task 261202-din: Operator On-the-Spot VIP Prize Input Summary

**On-the-spot VIP prize entry in `#vip-stage` with empty `VIP` sheet support, `VIP!A:B` `SUDAH` logging, and input-safe global keyboard shortcuts.**

## Performance

- **Duration:** ~3m
- **Tasks:** 3 / 3
- **Files modified:** 7

## Accomplishments

1. **Backend Empty VIP & On-the-Spot Logging (`sheets.js`, `lib/handlers.js`):**
   - Added `appendVipPrizeDone(prizeName)` in `sheets.js` to append `[[prizeName, "SUDAH"]]` to `VIP!A:B` (`RAW`, `INSERT_ROWS`) wrapped in `withRetry`.
   - Updated `sessionStart` in `lib/handlers.js` to return `200 { prizes: [], prizeItems: [], mode: "vip" }` when `mode=vip` and `getVipPrizes()` is empty (preserving `400` for empty `PUTAR` in regular mode).
   - Updated `draw` in `lib/handlers.js` to call `appendVipPrizeDone(prizeName)` when `isVip: true`, `prizeRow` is absent, and no matching row exists in `VIP`.
   - Added/updated unit tests in `test/sheets.test.js` and `test/handlers.test.js`.

2. **VIP On-the-Spot Input UI & Shortcut Guard (`public/index.html`, `public/style.css`, `public/app.js`):**
   - Added `#vip-input-row` (`#vip-custom-input` + `#vip-custom-btn`) inside `#vip-stage` below `#vip-winner-box`.
   - Styled `.vip-input-row`, `.vip-custom-input`, and `.btn-vip-add` using `design.md` tokens (`--surface-subtle`, `--border-structural`, `--text-primary`, `--accent-primary`, `--radius-control`), with `44px` minimum tap targets, visible `:focus` outline, `600px` responsive stacking, and `display: none` under `.stage[data-stage-mode="true"]`.
   - Updated `renderVipStage()`, `loadPrizeList()`, and `modeBtn` click handler so switching to `Mode: VIP` with an empty `VIP` sheet opens `#vip-stage` (`0 / 0`, `Hadiah VIP (Isi On-the-Spot)`) and focuses `#vip-custom-input`.
   - Implemented `submitVipCustomPrize()` to update the active undrawn VIP slot or append a new VIP slot and activate ready state.
   - Guarded global `document` `keydown` shortcuts with `document.activeElement?.tagName` in addition to `e.target.tagName`.

3. **Verification & Container Rebuild:**
   - `node --check public/app.js` passed.
   - `npm test` passed all 39 tests across 9 suites (`0` failures).
   - `docker compose up -d --build` rebuilt and restarted `doorprize-app` cleanly.

## Task Commits

1. **Task 1 (Backend & Tests):** `4bfadfb` — `feat(quick-261202-din): support empty VIP sheet and on-the-spot VIP prize logging`
2. **Task 2 (VIP Input UI & Shortcut Guard):** `7211c53` — `feat(quick-261202-din): add on-the-spot VIP prize input UI and shortcut guard`

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

- `sheets.js`, `lib/handlers.js`, `test/sheets.test.js`, `test/handlers.test.js`, `public/index.html`, `public/style.css`, `public/app.js` verified on disk.
- Commits `4bfadfb` and `7211c53` verified in git history.
- `npm test` (39/39 pass) and `docker compose up -d --build` verified after final edits.
