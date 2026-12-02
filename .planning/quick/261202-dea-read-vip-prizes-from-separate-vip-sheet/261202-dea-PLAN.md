---
phase: quick
plan: 261202-dea
type: execute
wave: 1
depends_on: []
files_modified:
  - sheets.js
  - lib/handlers.js
  - public/app.js
  - test/sheets.test.js
  - test/handlers.test.js
autonomous: true
requirements: []
must_haves:
  truths:
    - "getVipPrizes() reads VIP!A2:B100000 and returns [{ row, name, isVip: true }] for non-empty names with empty status"
    - "getPutarPrizes() reads PUTAR!A2:B100000 for regular prizes without Column C VIP marker"
    - "markVipPrizeDone(rowNumber) writes SUDAH to VIP!B{rowNumber}"
    - "GET /api/session/start?mode=vip loads sequential prizes from VIP sheet and returns 400 when empty"
    - "POST /api/draw (and /api/redraw) with isVip: true marks VIP!B{prizeRow} as SUDAH instead of PUTAR"
    - "Frontend stopVipSpin() sends isVip: true to /api/draw and VIP loading/empty messages reference sheet VIP"
  artifacts:
    - path: "sheets.js"
      provides: "VIP_SHEET_NAME, getPutarPrizes, getVipPrizes, markPutarPrizeDone, markVipPrizeDone"
    - path: "lib/handlers.js"
      provides: "sessionStart mode=vip using getVipPrizes, draw/redraw isVip handling"
    - path: "public/app.js"
      provides: "isVip: true in stopVipSpin and redrawRow, sheet VIP UI copy"
    - path: "test/sheets.test.js"
      provides: "Unit tests for getPutarPrizes, getVipPrizes, markVipPrizeDone"
    - path: "test/handlers.test.js"
      provides: "Unit tests for sessionStart?mode=vip, draw/redraw with isVip: true"
  key_links:
    - from: "public/app.js"
      to: "lib/handlers.js"
      via: "GET /api/session/start?mode=vip and POST /api/draw with { isVip: true }"
    - from: "lib/handlers.js"
      to: "sheets.js"
      via: "getVipPrizes() and markVipPrizeDone(prizeRow)"
---

<objective>
Read VIP doorprizes from a dedicated `VIP` Google Sheet (`VIP!A2:B100000`) instead of Column C of `PUTAR`, and mark drawn VIP prizes as `SUDAH` in `VIP!B{row}`.

Purpose: Decouple regular (`PUTAR`) and VIP (`VIP`) prize lists into separate sheets with identical `A` (`Nama doorprize`) / `B` (`Status`) structure.
Output: Updated `sheets.js`, `lib/handlers.js`, `public/app.js`, and passing unit tests + rebuilt Docker container.
</objective>

<execution_context>
@~/.gemini/antigravity/gsd-core/workflows/execute-plan.md
@~/.gemini/antigravity/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@AGENTS.md
@sheets.js
@lib/handlers.js
@public/app.js
@test/sheets.test.js
@test/handlers.test.js
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Add separate VIP sheet support in sheets.js and update test/sheets.test.js</name>
  <files>sheets.js, test/sheets.test.js</files>
  <behavior>
    - `VIP_SHEET_NAME` defaults to `process.env.VIP_SHEET_NAME || "VIP"`.
    - `getPutarPrizes()` requests `PUTAR!A2:B100000`, skips rows with non-empty Column B status (`SUDAH`, `HOLD`), and returns `[{ row, name, isVip: false }]`.
    - `getVipPrizes()` requests `VIP!A2:B100000`, skips rows with non-empty Column B status (`SUDAH`, `HOLD`), and returns `[{ row, name, isVip: true }]`.
    - `markPutarPrizeDone(rowNumber, sheetName = PUTAR_SHEET_NAME)` writes `[["SUDAH"]]` to `${sheetName}!B${rowNumber}`, and `markVipPrizeDone(rowNumber)` delegates to `markPutarPrizeDone(rowNumber, VIP_SHEET_NAME)`.
  </behavior>
  <action>
    In `sheets.js`:
    - Add `const VIP_SHEET_NAME = process.env.VIP_SHEET_NAME || "VIP";` alongside the other sheet name constants.
    - Extract a shared helper `readPrizeColumn(sheetName, isVip)` that fetches `${sheetName}!A2:B100000`, trims `r[0]` (name) and `r[1]` (status), and collects `{ row: i + 2, name, isVip }` where `name && !status`.
    - Update `getPutarPrizes()` to call `readPrizeColumn(PUTAR_SHEET_NAME, false)`.
    - Add `getVipPrizes()` calling `readPrizeColumn(VIP_SHEET_NAME, true)`.
    - Update `markPutarPrizeDone(rowNumber, sheetName = PUTAR_SHEET_NAME)` to write `[["SUDAH"]]` to `${sheetName}!B${rowNumber}` and add `markVipPrizeDone(rowNumber)` calling `markPutarPrizeDone(rowNumber, VIP_SHEET_NAME)`.
    - Export `getVipPrizes` and `markVipPrizeDone` in `module.exports`.

    In `test/sheets.test.js`:
    - Update the `getPutarPrizes` test to assert range `PUTAR!A2:B100000` and `isVip: false` without Column C.
    - Add a test for `getVipPrizes` asserting range `VIP!A2:B100000`, skipping `SUDAH` and `HOLD` rows, and returning `[{ row, name, isVip: true }]`.
    - Add a test for `markVipPrizeDone(3)` asserting `values.update` is called with range `VIP!B3` and `[["SUDAH"]]`.
  </action>
  <verify>
    <automated>node --test test/sheets.test.js</automated>
  </verify>
  <done>`sheets.js` reads `PUTAR!A2:B100000` and `VIP!A2:B100000` and marks `PUTAR!B{row}` / `VIP!B{row}` as `SUDAH`; all tests in `test/sheets.test.js` pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Update sessionStart, draw, and redraw in lib/handlers.js and test/handlers.test.js</name>
  <files>lib/handlers.js, test/handlers.test.js</files>
  <behavior>
    - `sessionStart`: when `mode === "vip"`, calls `getVipPrizes()`, returns all VIP prizes sequentially (`mode: "vip"`), or 400 `"Sheet VIP kosong atau semua hadiah sudah diundi"` if empty; when regular mode, calls `getPutarPrizes()`, returns sequential list capped at `PRIZES_PER_SESSION` (`mode: "auto"`), or 400 `"Sheet PUTAR kosong atau semua hadiah sudah diundi"` if empty.
    - `draw`: accepts optional `isVip` boolean in `req.body`. When `isVip === true`, marks `VIP!B{prizeRow}` via `markVipPrizeDone(prizeRow)`, or falls back to `getVipPrizes()` to find matching `prizeName` and call `markVipPrizeDone(matched.row)`. When `isVip !== true`, continues using `markPutarPrizeDone` and `getPutarPrizes()`.
    - `redraw`: accepts optional `isVip` boolean in `req.body`. When `Number.isInteger(prizeRow) && prizeRow >= 2`, calls `markVipPrizeDone(prizeRow)` if `isVip === true`, else `markPutarPrizeDone(prizeRow)`.
  </behavior>
  <action>
    In `lib/handlers.js`:
    - Import `getVipPrizes` and `markVipPrizeDone` from `../sheets`.
    - In `sessionStart`: replace the `getPutarPrizes()` + `.filter(...)` logic with `const prizes = isVipMode ? await getVipPrizes() : await getPutarPrizes();`. If `prizes.length === 0`, return 400 with `"Sheet VIP kosong atau semua hadiah sudah diundi"` when `isVipMode`, else `"Sheet PUTAR kosong atau semua hadiah sudah diundi"`.
    - In `draw`: destructure `{ doorprize, prizeRow, isVip } = req.body || {}`. Use `const vip = isVip === true;`. After `deleteDataRow(winner.row)`: if `Number.isInteger(prizeRow) && prizeRow >= 2`, call `vip ? markVipPrizeDone(prizeRow) : markPutarPrizeDone(prizeRow)`; else fetch `vip ? getVipPrizes() : getPutarPrizes()`, find by `p.name === prizeName`, and call `vip ? markVipPrizeDone(matched.row) : markPutarPrizeDone(matched.row)`.
    - In `redraw`: destructure `{ doorprize, previousWinner, prizeRow, isVip } = req.body || {}`. When `Number.isInteger(prizeRow) && prizeRow >= 2`, call `isVip === true ? markVipPrizeDone(prizeRow) : markPutarPrizeDone(prizeRow)`.

    In `test/handlers.test.js`:
    - Add `getVipPrizes` and `markVipPrizeDone` to `defaultSheets` and `sheetsProxy` in `beforeEach`.
    - Update `sessionStart` tests so regular mode tests `getPutarPrizes()`, `mode=vip` tests `getVipPrizes()` without 10-item cap, and empty `getVipPrizes()` returns 400 with `"Sheet VIP kosong atau semua hadiah sudah diundi"`.
    - Add `draw` tests for `isVip: true` (both with `prizeRow` calling `markVipPrizeDone` and without `prizeRow` falling back to `getVipPrizes` + `markVipPrizeDone`).
    - Add `redraw` test for `isVip: true` verifying `markVipPrizeDone` is called instead of `markPutarPrizeDone`.
  </action>
  <verify>
    <automated>node --test test/handlers.test.js</automated>
  </verify>
  <done>`lib/handlers.js` routes VIP sessions and draw/redraw marking to the `VIP` sheet; all tests in `test/handlers.test.js` pass.</done>
</task>

<task type="auto">
  <name>Task 3: Update public/app.js for VIP sheet requests/messages, run full test suite, and rebuild Docker</name>
  <files>public/app.js</files>
  <action>
    In `public/app.js`:
    - In `stopVipSpin()`: include `isVip: true` in the `POST /api/draw` JSON body alongside `doorprize` and `prizeRow`.
    - In `redrawRow(index)`: include `isVip: sessionMode === "vip" || drawMode === "vip"` in the `POST /api/redraw` JSON body so VIP redraws mark the `VIP` sheet rather than `PUTAR`.
    - In `loadPrizeList()`:
      - Change VIP loading status message from `"Mengambil daftar hadiah VIP dari sheet PUTAR..."` to `"Mengambil daftar hadiah VIP dari sheet VIP..."`.
      - When `session.length === 0`, use `drawMode === "vip"` to set `emptyTitleEl.textContent` (`"Belum ada hadiah VIP tersedia"` vs `"Belum ada doorprize tersedia"`), `emptyDescEl.textContent` (`"Periksa sheet VIP lalu tekan Muat Ulang untuk memuat daftar hadiah."` vs `"Periksa sheet PUTAR..."`), and `setStatus` (`"Belum ada hadiah VIP di sheet VIP."` vs `"Belum ada doorprize di sheet PUTAR."`).
    - Run `npm test` to verify the full test suite passes.
    - Run `docker compose up -d --build` per `AGENTS.md` to update the `doorprize-app` container on port `3010`.
  </action>
  <verify>
    <automated>npm test && docker compose up -d --build</automated>
  </verify>
  <done>`public/app.js` sends `isVip: true` on VIP draw/redraw and shows `sheet VIP` copy; `npm test` passes and Docker container is rebuilt.</done>
</task>

</tasks>

<verification>
- `npm test` passes with zero failures across `test/sheets.test.js`, `test/handlers.test.js`, and all existing tests.
- `docker compose up -d --build` completes cleanly.
</verification>

<success_criteria>
- `sheets.js` reads `PUTAR!A2:B100000` and `VIP!A2:B100000` and marks `SUDAH` on the matching sheet.
- `lib/handlers.js` uses `getVipPrizes()` for `mode=vip` and `markVipPrizeDone` when `isVip === true` in `draw` and `redraw`.
- `public/app.js` sends `isVip: true` in `stopVipSpin()` and `redrawRow()`, and VIP UI messages reference `sheet VIP`.
- All tests pass and Docker container is rebuilt.
</success_criteria>

<output>
After completion, create `.planning/quick/261202-dea-read-vip-prizes-from-separate-vip-sheet/261202-dea-SUMMARY.md`
</output>
