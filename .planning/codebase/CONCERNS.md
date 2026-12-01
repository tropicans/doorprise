</Testing Patterns>
<Codebase Concerns>
**Analysis Date:** 2026-12-01

## Tech Debt

**Non-Atomic Dual Writes During Draw:**
- Issue: `draw` executes `deleteDataRow(winner.row)` and `appendWinner(doorprize, winner.name)` in parallel via `Promise.all` without transaction or rollback semantics.
- Files: `lib/handlers.js:50-54`, `sheets.js:110-157`
- Impact: If one Google Sheets API call succeeds and the other fails, a participant is permanently removed from `DATA` without being recorded in `MENANG`, or recorded in `MENANG` while remaining eligible to win again in `DATA`.
- Fix approach: Execute `appendWinner` first (or log failure with compensating action), validate `MENANG` existence before the draw loop, and surface partial-failure state clearly rather than masking it.

**Over-Broad Error Catching in `appendWinner`:**
- Issue: `appendWinner` catches any error on its first `doAppend` attempt (`withRetry(doAppend, 0)`) and unconditionally assumes the `MENANG` sheet is missing, calling `ensureMenangSheetExists()` and retrying `doAppend`.
- Files: `sheets.js:140-157`
- Impact: Transient network timeouts, HTTP 429 rate limits, or permission errors trigger unnecessary `spreadsheets.get` / `addSheet` calls and can append duplicate winner rows if the initial request succeeded on Google's side before timing out.
- Fix approach: Inspect the HTTP status / error message (only create `MENANG` on `400` "Unable to parse range" / missing sheet errors) and pass other errors through to standard retry/error handling.

**Eager Top-Level Initialization and Unhandled JSON Parse:**
- Issue: `sheets.js` throws synchronously at module load if `SPREADSHEET_ID` is unset and calls `JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON)` without a `try/catch`.
- Files: `sheets.js:8-24`
- Impact: Misconfigured environment variables crash Vercel serverless cold starts (`api/draw.js`, `api/session/start.js`, `api/participants/count.js`) before request handlers can return a structured JSON error.
- Fix approach: Lazily initialize and validate configuration inside a helper function so handlers can return clear `500` JSON diagnostics.

**HTTP Method Enforcement Mismatch Between Local Express and Vercel:**
- Issue: `server.js` binds explicit HTTP verbs (`app.get`, `app.post`), whereas `api/draw.js`, `api/session/start.js`, and `api/participants/count.js` export handler functions directly without checking `req.method`.
- Files: `server.js:12-14`, `api/draw.js:1-3`, `api/session/start.js:1-3`, `api/participants/count.js:1-3`, `lib/handlers.js:12-75`
- Impact: On Vercel deployments, `POST /api/session/start` or `GET /api/draw` are accepted by the serverless runtime instead of returning `405 Method Not Allowed`.
- Fix approach: Add `req.method` guards inside `lib/handlers.js` (or in each `api/*.js` wrapper).

**Unused API Endpoint:**
- Issue: `GET /api/participants/count` is registered in `server.js` and deployed as `api/participants/count.js`, but is never called by `public/app.js`.
- Files: `server.js:14`, `api/participants/count.js:1-3`, `lib/handlers.js:67-75`
- Impact: Dead code surface area that still exposes participant count without authentication.
- Fix approach: Either wire it into the frontend status bar (e.g., showing remaining participants before/during a session) or remove the route.

**Locale-Only Timestamp Without Explicit Timezone:**
- Issue: `appendWinner` formats the `Waktu` column using `new Date().toLocaleString("id-ID")` without a `timeZone` option.
- Files: `sheets.js:141`
- Impact: Local runs use the host machine's timezone, while Vercel (`regions: ["sin1"]` in `vercel.json:4`) defaults to UTC, causing 7–9 hour timestamp discrepancies in `MENANG`.
- Fix approach: Pass `{ timeZone: process.env.TZ || "Asia/Jakarta" }` (or ISO-8601) to `toLocaleString`.

## Known Bugs

**Fullscreen Button Label Desync on Rejection:**
- Symptoms: Clicking "Layar Penuh" sets `fullscreenBtn.textContent = "Keluar Layar Penuh"` immediately, even if `document.documentElement.requestFullscreen()` rejects.
- Files: `public/app.js:408-422`
- Trigger: Browser blocks fullscreen (e.g., missing user gesture or iframe restriction), causing `.catch(() => {})` to swallow the error without reverting the button text.
- Workaround: Remove the optimistic text assignment in the click handler and rely solely on the `fullscreenchange` event listener (`public/app.js:417-422`).

**Mid-Session Draw Error Discards Remaining Prizes:**
- Symptoms: If any single `POST /api/draw` request fails during a 10-prize run, the `catch` block resets `phase = "idle"` and changes the button to `"Ulangi Undian"`.
- Files: `public/app.js:358-366`
- Trigger: Network drop, Google Sheets API 429/500, or `DATA` sheet running out of participants mid-session.
- Workaround: None; clicking `"Ulangi Undian"` restarts from `loadPrizeList()`, which fetches a fresh random set from `PUTAR` and wipes the partial session display.

**No Decoy Spin When Only 1 Participant Remains:**
- Symptoms: When `participants.length === 1`, `decoyPool` is empty (`[]`), and `animateReveal` falls back to `[finalName]`.
- Files: `lib/handlers.js:45-48`, `public/app.js:371`
- Trigger: Drawing the final remaining participant in `DATA`.
- Workaround: None; the final winner's name is displayed immediately on the first tick instead of spinning.

**Confetti Canvas Clears on Window Resize:**
- Symptoms: Resizing the browser or toggling fullscreen calls `resizeConfettiCanvas()`, which reassigns `confettiCanvas.width` and `confettiCanvas.height`.
- Files: `public/app.js:134-140`, `public/app.js:421`
- Trigger: Pressing `F` (fullscreen) or resizing the window while the celebration confetti animation is active.
- Workaround: Avoid resizing during the celebration animation.

## Security Considerations

**Unauthenticated Public Endpoints With Destructive Mutations:**
- Risk: No login, PIN, API key, or session token protects `/api/session/start`, `/api/draw`, or `/api/participants/count`. Any client that discovers the Vercel URL can trigger draws, deleting rows from `DATA` and writing to `MENANG`.
- Files: `server.js:12-14`, `api/draw.js`, `api/session/start.js`, `README.md:102-104`
- Current mitigation: Relies solely on URL obscurity and manual project teardown after the event (documented in `README.md:104`).
- Recommendations: Add a simple shared-secret header/PIN check (e.g., `ADMIN_PIN` env var) on `/api/draw` and `/api/session/start`, plus basic rate limiting.

**Internal Error Message Exposure:**
- Risk: Catch blocks in all three handlers return `res.status(500).json({ error: err.message })` directly to the browser.
- Files: `lib/handlers.js:23-26`, `lib/handlers.js:61-64`, `lib/handlers.js:71-74`
- Current mitigation: None.
- Recommendations: Log `err` server-side and return a generic error message to clients for unexpected `500` errors.

**Unvalidated `doorprize` Request Body Type:**
- Risk: `draw` only checks `if (!doorprize)` (`lib/handlers.js:33`) without verifying `typeof doorprize === "string"` or length bounds.
- Files: `lib/handlers.js:32-35`, `sheets.js:148`
- Current mitigation: `valueInputOption: "RAW"` (`sheets.js:146`) prevents Google Sheets formula injection (`=CMD(...)`).
- Recommendations: Enforce `typeof doorprize === "string" && doorprize.trim().length > 0` before calling Google Sheets.

## Performance Bottlenecks

**Full `DATA` Column Scan on Every Single Draw:**
- Problem: Every `POST /api/draw` request reads `DATA!A2:A100000` over the Google Sheets API, parses all participants into memory, picks one winner, and deletes one row.
- Files: `sheets.js:83-97`, `lib/handlers.js:37`
- Cause: Stateless request design with Google Sheets as the sole backing store.
- Improvement path: For large participant lists, cache participants briefly or batch-select winners per session (if single-operator) with a single sheet read and batch row deletion.

**Serial Draw Execution and Network-Before-Animation Latency:**
- Problem: `runDraws` awaits `fetch("/api/draw")` before starting `animateReveal` (~2.1s across 16 decelerating ticks) for each of the 10 prizes sequentially.
- Files: `public/app.js:302-349`, `public/app.js:369-393`
- Cause: Winner and decoys are fetched synchronously per prize inside the loop.
- Improvement path: Start a visual spinning animation immediately while `fetch("/api/draw")` is in flight, then transition into the deceleration ticks once the response arrives.

**Heavy `googleapis` Dependency Cold Starts:**
- Problem: `googleapis` (`^140.0.1`) bundles hundreds of Google APIs even though only `sheets` v4 and `GoogleAuth` are used.
- Files: `package.json:11-15`, `sheets.js:1`
- Cause: Importing the full `googleapis` metapackage instead of `@googleapis/sheets` and `google-auth-library`.
- Improvement path: Replace `googleapis` with `@googleapis/sheets` + `google-auth-library` to reduce bundle size and Vercel cold-start latency.

## Fragile Areas

**Row-Number Coupling and Concurrent Draw Race Conditions:**
- Files: `sheets.js:83-97`, `sheets.js:110-135`, `lib/handlers.js:37-54`
- Why fragile: `readNameColumn` records physical row indices (`row: i + 2`), and `deleteDataRow` deletes that row index via `deleteDimension`, shifting all subsequent rows up. Concurrent `/api/draw` calls or manual edits to the `DATA` sheet between read and delete will delete the wrong participant row.
- Safe modification: Verify the target row value before deletion or serialize draws with a lock/queue; never run two browser tabs against the same spreadsheet simultaneously.
- Test coverage: None.

**Module-Level `sheetIdCache` Staleness:**
- Files: `sheets.js:42-55`, `sheets.js:69`
- Why fragile: `sheetIdCache` is cached indefinitely in process memory and only cleared inside `ensureMenangSheetExists()`. Renaming or recreating `PUTAR` or `DATA` in Google Sheets while the Node server or a warm Vercel instance is active causes `deleteDataRow` to fail with an invalid `sheetId`.
- Safe modification: Invalidate `sheetIdCache` on `batchUpdate` errors before retrying, or add a TTL.
- Test coverage: None.

**Fixed 2304x768 (3:1) Aspect Ratio and 10-Row Split Layout:**
- Files: `public/style.css:36-50`, `public/style.css:71-137`, `public/app.js:204-234`
- Why fragile: `.stage` enforces `aspect-ratio: 2304 / 768` with `overflow: hidden` on `body` and splits `session` evenly across left/right tables. Setting `PRIZES_PER_SESSION` significantly higher than 10 will compress or clip table rows.
- Safe modification: Keep `PRIZES_PER_SESSION` at `10` (or test visually at target LED/projector resolutions if changed).
- Test coverage: None.

## Scaling Limits

**Google Sheets API Rate Limits and Fixed Retry Backoff:**
- Current capacity: `withRetry` retries at most 2 times with a fixed `400ms` delay (`sheets.js:29-40`). A 10-prize session issues ~21–24 Google Sheets API calls over ~25–30 seconds.
- Limit: Google Sheets API default write quota (60 write requests/minute per user/service account) will return HTTP 429 if multiple sessions run back-to-back or if `PRIZES_PER_SESSION` is large.
- Scaling path: Implement exponential backoff specifically for `429`/`503` responses and consider batching `MENANG` appends / `DATA` deletions.

**100,000-Row Hardcoded Read Range:**
- Current capacity: `readNameColumn` queries `${sheetName}!A2:A100000` (`sheets.js:87`).
- Limit: Participants beyond row 100,000 are silently ignored; large sheets (tens of thousands of rows) increase JSON payload size and risk exceeding Vercel's serverless execution timeout.
- Scaling path: Use unbounded column range `A2:A` and migrate to a database (e.g., SQLite/Postgres) if participant counts exceed a few thousand.

## Dependencies at Risk

**`googleapis` (`^140.0.1`):**
- Risk: Large bundle footprint (`package-lock.json` is 1,140 lines) for a single-API use case, increasing serverless cold-start time and install size.
- Impact: Slower cold starts on `api/*.js` in Vercel.
- Migration plan: Swap to `@googleapis/sheets` and `google-auth-library` (API-compatible `sheets` v4 client).

**Missing Node.js Engine Constraint:**
- Risk: `package.json` does not declare an `"engines"` field.
- Impact: Behavior across Node versions (e.g., `fetch`, `toLocaleString`, or Vercel default runtime upgrades) is unpinned.
- Migration plan: Add `"engines": { "node": ">=18" }` to `package.json`.

## Missing Critical Features

**Winner Redraw / Disqualify / Undo Flow:**
- Problem: Winners are permanently deleted from `DATA` and written to `MENANG` before the slot animation even reveals their name (`public/app.js:318-326`). If an announced winner is absent or ineligible at a live event, there is no way in the UI to disqualify and redraw that prize.
- Blocks: Live-event operator recovery without manually editing Google Sheets.

**Client-Side Session Persistence:**
- Problem: `session` state lives only in memory (`public/app.js:13`). Refreshing the browser tab clears all displayed prizes and winners, even though `MENANG` has already been updated.
- Blocks: Recovering the projector display after an accidental page reload.

**`PUTAR` Prize Consumption Tracking:**
- Problem: `getPutarPrizes` (`sheets.js:99-102`) reads `PUTAR` without marking drawn prizes or removing them.
- Blocks: Running consecutive multi-round sessions without duplicate prizes being re-selected from `PUTAR`.

## Test Coverage Gaps

**Entire Backend and Frontend Untested (0% Automated Coverage):**
- What's not tested:
  - `lib/shuffle.js`: Fisher-Yates distribution and immutability of input array.
  - `lib/handlers.js`: `sessionStart`, `draw`, `participantsCount` request validation, decoy generation, error responses, and parallel write behavior.
  - `sheets.js`: `withRetry`, `getSheetIdMap` caching, `ensureMenangSheetExists`, `readNameColumn` blank-row filtering, `deleteDataRow` 0-based index math, and `appendWinner` fallback logic.
  - `public/app.js`: `phase` state machine (`idle -> ready -> drawing -> paused`), pause/resume polling, keyboard shortcuts (`Space`, `Enter`, `P`, `F`, `M`), and error recovery.
- Files: `lib/shuffle.js`, `lib/handlers.js`, `sheets.js`, `public/app.js`
- Risk: Regressions in row-deletion indexing, error handling, or draw state transitions go undetected until a live event.
- Priority: High

---

*Concerns audit: 2026-12-01*
