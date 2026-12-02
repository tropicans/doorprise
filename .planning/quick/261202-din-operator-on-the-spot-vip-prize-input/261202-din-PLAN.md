---
phase: quick-261202-din
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - sheets.js
  - lib/handlers.js
  - public/index.html
  - public/style.css
  - public/app.js
  - test/sheets.test.js
  - test/handlers.test.js
autonomous: true
requirements:
  - QUICK-VIP-ON-THE-SPOT
must_haves:
  truths:
    - "GET /api/session/start?mode=vip returns 200 { prizes: [], prizeItems: [], mode: 'vip' } when VIP sheet is empty"
    - "POST /api/draw with isVip: true and an on-the-spot prize (no matching row in VIP sheet) appends [prizeName, 'SUDAH'] to VIP!A:B via appendVipPrizeDone"
    - "Switching to Mode: VIP when VIP sheet is empty opens #vip-stage with 'Hadiah VIP (Isi On-the-Spot)' and focuses #vip-custom-input"
    - "Submitting a prize name in #vip-custom-input either updates the current ready undrawn VIP slot or appends a new VIP slot and activates ready state"
    - "#vip-input-row is hidden during VIP spinning/stopping and when data-stage-mode='true'"
    - "Global keyboard shortcuts (Space, Enter, H, M, F, P) ignore keystrokes when focus is in an INPUT or TEXTAREA"
  artifacts:
    - path: "sheets.js"
      provides: "appendVipPrizeDone(prizeName) helper appending [prizeName, 'SUDAH'] to VIP!A:B"
    - path: "lib/handlers.js"
      provides: "Empty VIP sessionStart 200 response and draw fallback to appendVipPrizeDone"
    - path: "public/index.html"
      provides: "#vip-input-row with #vip-custom-input and #vip-custom-btn inside #vip-stage"
    - path: "public/style.css"
      provides: "Styling for .vip-input-row, .vip-custom-input, .btn-vip-add and stage-mode hiding"
    - path: "public/app.js"
      provides: "VIP on-the-spot input submission, empty VIP stage rendering, and activeElement input guard"
  key_links:
    - from: "public/app.js"
      to: "/api/session/start?mode=vip"
      via: "loadPrizeList() handling empty session in VIP mode"
    - from: "public/app.js"
      to: "/api/draw"
      via: "stopVipSpin() sending isVip: true, prizeRow: null"
    - from: "lib/handlers.js"
      to: "sheets.js"
      via: "draw() calling appendVipPrizeDone(prizeName) when vip && !prizeRow && !matched"
---

<objective>
Enable operators to enter VIP prizes on-the-spot directly in the VIP stage UI, allow VIP mode to start seamlessly even when the `VIP` Google Sheet is empty, and record on-the-spot VIP prizes to the `VIP` sheet when drawn.

Purpose: During live events, VIP/doorprize additions frequently happen on-the-spot without pre-editing the spreadsheet.
Output: Updated backend (`sheets.js`, `lib/handlers.js`), VIP stage input UI (`public/index.html`, `public/style.css`, `public/app.js`), unit tests (`test/sheets.test.js`, `test/handlers.test.js`), and rebuilt Docker container.
</objective>

<execution_context>
@~/.gemini/antigravity/gsd-core/workflows/execute-plan.md
@~/.gemini/antigravity/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@AGENTS.md
@design.md
@sheets.js
@lib/handlers.js
@public/index.html
@public/style.css
@public/app.js
@test/sheets.test.js
@test/handlers.test.js
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Backend support for empty VIP sheet and recording on-the-spot VIP prizes</name>
  <files>sheets.js, lib/handlers.js, test/sheets.test.js, test/handlers.test.js</files>
  <behavior>
    - `appendVipPrizeDone(prizeName)` appends `[[prizeName, "SUDAH"]]` to `VIP!A:B` with `valueInputOption: "RAW"` and `insertDataOption: "INSERT_ROWS"` wrapped in `withRetry`.
    - `sessionStart` with `mode=vip` returns `200` with `{ prizes: [], prizeItems: [], mode: "vip" }` when `getVipPrizes()` returns `[]`.
    - `sessionStart` without `mode=vip` still returns `400` when `getPutarPrizes()` returns `[]`.
    - `draw` with `isVip: true` and no `prizeRow`: if `getVipPrizes()` has a matching prize name, calls `markVipPrizeDone(matched.row)`; if no matching prize exists, calls `appendVipPrizeDone(prizeName)`.
  </behavior>
  <action>
    1. In `sheets.js`, add `appendVipPrizeDone(prizeName)` using `withRetry` and `sheets.spreadsheets.values.append` on `${VIP_SHEET_NAME}!A:B` with `valueInputOption: "RAW"`, `insertDataOption: "INSERT_ROWS"`, and `requestBody: { values: [[prizeName, "SUDAH"]] }`. Export `appendVipPrizeDone` in `module.exports`.
    2. In `lib/handlers.js`:
       - Import `appendVipPrizeDone` from `../sheets`.
       - In `sessionStart`: when `prizes.length === 0`, if `isVipMode`, return `res.status(200).json({ prizes: [], prizeItems: [], mode: "vip" })`; otherwise keep returning `400` with `"Sheet PUTAR kosong atau semua hadiah sudah diundi"`.
       - In `draw`: in the `else` branch (when `prizeRow` is not a valid integer >= 2), after checking `matched` in `remainingPrizes`, if `matched` is found call `markVipPrizeDone`/`markPutarPrizeDone`; else if `vip` is true, `await appendVipPrizeDone(prizeName);`.
    3. Update `test/sheets.test.js` with a test for `appendVipPrizeDone`.
    4. Update `test/handlers.test.js`:
       - Add `appendVipPrizeDone` to `defaultSheets` and `sheetsProxy`.
       - Update the empty VIP `sessionStart` test to assert `200` and `{ prizes: [], prizeItems: [], mode: "vip" }`.
       - Add a `draw` test where `isVip: true`, `prizeRow` is omitted, and `getVipPrizes` returns `[]`, asserting `appendVipPrizeDone` is called with the prize name.
  </action>
  <verify>
    <automated>npm test</automated>
  </verify>
  <done>All tests in `test/sheets.test.js` and `test/handlers.test.js` pass, covering `appendVipPrizeDone`, empty VIP `sessionStart`, and on-the-spot VIP `draw` logging.</done>
</task>

<task type="auto">
  <name>Task 2: On-the-spot VIP prize input UI, stage behavior, and keyboard shortcut guard</name>
  <files>public/index.html, public/style.css, public/app.js</files>
  <action>
    1. In `public/index.html` inside `#vip-stage` (below `#vip-winner-box`), add `#vip-input-row.vip-input-row` containing:
       - `<input id="vip-custom-input" type="text" class="vip-custom-input" maxlength="200" placeholder="Ketik nama hadiah VIP on-the-spot..." aria-label="Nama hadiah VIP on-the-spot" autocomplete="off" />`
       - `<button id="vip-custom-btn" type="button" class="btn btn-vip-add">Siapkan Hadiah</button>`
    2. In `public/style.css` following `design.md` tokens (`--surface-subtle` `#1E2430`, `--border-structural` `#2B3344`, `--text-primary` `#F8FAFC`, `--accent-primary` `#F59E0B`, `--radius-control` `6px`):
       - Style `.vip-input-row`, `.vip-custom-input` (with `:focus` using `--accent-primary`), and `.btn-vip-add`.
       - Hide `.vip-input-row` when `.stage[data-stage-mode="true"]` is active.
       - Add responsive wrap in `@media (max-width: 600px)` so the input and button stack cleanly without horizontal overflow.
    3. In `public/app.js`:
       - Cache `vipInputRowEl`, `vipCustomInputEl`, `vipCustomBtn`.
       - Update `renderVipStage()` so that when `drawMode === "vip"` and `session.length === 0` (empty VIP sheet or fresh VIP mode), `#vip-stage` is shown (hiding `#empty-state` and `#columns-wrap`) with `#vip-counter` = `"0 / 0"`, `#vip-prize-name` = `"Hadiah VIP (Isi On-the-Spot)"`, `#vip-winner-text` = `"?????"` (`is-pending`), `#vip-winner-box` without `is-spinning`/`is-revealed`, `#vip-winner-lock-badge` hidden, and `#vip-redraw-btn` hidden.
       - Hide `#vip-input-row` (`vipInputRowEl.hidden = isSpinningNow`) whenever `vipState === "spinning" || vipState === "stopping"`.
       - In `loadPrizeList()`: when `drawMode === "vip"` and `session.length === 0`, keep `phase = "idle"`, `vipState = "idle"`, `vipActiveIndex = -1`, call `renderRows(-1)`, set button `"Muat Ulang"`, set status `"Sheet VIP kosong. Ketik nama hadiah di bawah untuk undian on-the-spot."`, update mode/reset UI, and focus `vipCustomInputEl` if visible.
       - In `modeBtn` click handler: when switching to `drawMode === "vip"` and `sessionMode !== drawMode`, call `await loadPrizeList()` even when `session.length === 0 && phase === "idle"`, so switching to VIP mode immediately loads VIP prizes or opens the on-the-spot VIP input.
       - Add `submitVipCustomPrize()`: trims `vipCustomInputEl.value` (no-op if empty, capped to 200 chars), ignores while `phase === "drawing" || vipState === "spinning" || vipState === "stopping"`. If `vipState === "ready"` and `vipActiveIndex >= 0 && vipActiveIndex < session.length && !session[vipActiveIndex].winner`, updates `session[vipActiveIndex].prize = name` and `session[vipActiveIndex].prizeRow = null`, re-renders, updates status, and saves state. Otherwise (`session` empty, `idle`, `revealed`, or current slot already has winner), sets `sessionMode = "vip"`, appends `{ prize: name, prizeRow: null, winner: null }` to `session`, and calls `prepareVipReadyState()` + `saveSessionState()`. Clear `#vip-custom-input` after submitting.
       - Wire `#vip-custom-btn` click and `#vip-custom-input` `keydown` (`Enter` -> `e.preventDefault(); submitVipCustomPrize()`).
       - In the global `document` `keydown` handler, check `document.activeElement?.tagName` in addition to `e.target.tagName` for `"INPUT"` or `"TEXTAREA"` so `Space`, `Enter`, `H`, `M`, `F`, `P` never trigger while typing in an input.
  </action>
  <verify>
    <automated>node --check public/app.js && npm test</automated>
  </verify>
  <done>VIP on-the-spot input bar renders in `#vip-stage`, hides during spin and Stage Mode, focuses on empty VIP sheet, updates/appends VIP prizes cleanly, and does not trigger global shortcuts while typing.</done>
</task>

<task type="auto">
  <name>Task 3: Rebuild Docker container and verify full test suite</name>
  <files></files>
  <action>
    Run `npm test` to confirm all unit tests pass, then run `docker compose up -d --build` per `AGENTS.md` so the `doorprize-app` container on port `3010` is updated with the new code.
  </action>
  <verify>
    <automated>npm test && docker compose up -d --build</automated>
  </verify>
  <done>`npm test` passes with 0 failures and `docker compose up -d --build` succeeds cleanly.</done>
</task>

</tasks>

<verification>
- `npm test` passes all tests in `test/sheets.test.js`, `test/handlers.test.js`, and `test/shuffle.test.js`.
- `node --check public/app.js` reports no syntax errors.
- `docker compose up -d --build` completes without errors.
</verification>

<success_criteria>
- Empty `VIP` sheet no longer blocks VIP mode; operators can type and queue on-the-spot VIP prizes directly on `#vip-stage`.
- On-the-spot VIP draws record winners to `MENANG`, remove participants from `DATA`, and append `[prizeName, "SUDAH"]` to `VIP!A:B`.
- Stage Mode and active VIP spins keep `#vip-input-row` hidden from the audience.
</success_criteria>

<output>
After completion, create `.planning/quick/261202-din-operator-on-the-spot-vip-prize-input/261202-din-SUMMARY.md`
</output>
