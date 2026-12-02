---
phase: quick-261202-ggm
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - lib/displaySync.js
  - server.js
  - test/displaySync.test.js
  - public/index.html
  - public/style.css
  - public/app.js
autonomous: true
requirements:
  - DUAL-SCREEN-SYNC
must_haves:
  truths:
    - "Operator window (/) has a 'Buka Layar Umum' button that opens /?display=1 in a new window/tab."
    - "Public display window (/?display=1 or /display) receives live state updates via SSE (GET /api/display/stream) without requiring operator PIN."
    - "POST /api/display/state requires operator PIN when ADMIN_PIN is configured and broadcasts sanitized state to all connected SSE clients."
    - "Public display hides all operator-only controls, disables draw/mode/sound/stage keyboard shortcuts, and mutes audio by default while keeping slot spin, winner reveal, and confetti animations."
    - "Single-screen Panggung: ON/OFF (H) continues to work unchanged on the operator window."
  artifacts:
    - path: "lib/displaySync.js"
      provides: "In-memory display state store, payload sanitizer, and SSE broadcaster"
      exports: ["stream", "updateState", "getState", "_resetForTest"]
    - path: "test/displaySync.test.js"
      provides: "Unit tests for displaySync SSE stream, state update, sanitization, and PIN auth"
    - path: "server.js"
      provides: "Routes for /display, /api/display/stream, /api/display/state"
    - path: "public/index.html"
      provides: "Buka Layar Umum button in operator utility controls"
    - path: "public/style.css"
      provides: "CSS rules for [data-display-mode='true'] hiding operator-only controls"
    - path: "public/app.js"
      provides: "Operator state broadcaster and Public Display EventSource subscriber"
  key_links:
    - from: "public/app.js (operator)"
      to: "POST /api/display/state"
      via: "apiFetch with x-admin-token"
      pattern: "/api/display/state"
    - from: "public/app.js (display)"
      to: "GET /api/display/stream"
      via: "EventSource('/api/display/stream')"
      pattern: "EventSource"
    - from: "server.js"
      to: "lib/displaySync.js"
      via: "Express route handlers"
      pattern: "displaySync"
---

<objective>
Implement synced dual-screen support: an Operator control window (`/`) and a Public stage display window (`/?display=1` or `/display`) synchronized in real time via Express Server-Sent Events (SSE) with zero new npm dependencies.

Purpose: Allow the operator to manage draws, VIP on-the-spot input, redraws, and PIN auth on their laptop while the audience sees a clean, muted, read-only stage display on the projector/LED screen.
Output: `lib/displaySync.js`, `test/displaySync.test.js`, updated `server.js`, `public/index.html`, `public/style.css`, `public/app.js`, passing `npm test`, and rebuilt Docker container on port 3010.
</objective>

<context>
@.planning/STATE.md
@AGENTS.md
@design.md
@server.js
@lib/auth.js
@public/index.html
@public/style.css
@public/app.js
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Create server-side SSE display sync module, routes, and unit tests</name>
  <files>lib/displaySync.js, server.js, test/displaySync.test.js</files>
  <behavior>
    - Test 1: `GET /api/display/state` returns 200 with initial default display state (`version: 0`, `session: []`, `drawMode: "auto"`, `vipState: "idle"`, `displayRatio: "auto"`, etc.) and rejects non-GET with 405.
    - Test 2: `POST /api/display/state` returns 401 when `ADMIN_PIN` is set and no valid PIN/token header is provided; returns 200 `{ ok: true, version }` when authorized or when `ADMIN_PIN` is unset; returns 400 when body is not a plain object; returns 405 on non-POST.
    - Test 3: `updateState` sanitizes incoming payload (`session` array capped/normalized, valid `drawMode`/`vipState`/`displayRatio`/`statusState` enums, numeric bounds) and increments `version`.
    - Test 4: `GET /api/display/stream` sets SSE headers (`text/event-stream`, `no-cache`), immediately emits `retry: 2000` and initial `event: state` JSON payload, receives subsequent `event: state` broadcasts on `updateState`, and removes client on `close` without requiring `ADMIN_PIN`.
  </behavior>
  <action>
    1. Create `lib/displaySync.js` (CommonJS, zero external dependencies, requiring `./auth`):
       - Maintain in-memory `displayState` with defaults:
         `version: 0`, `updatedAt: 0`, `session: []`, `phase: "idle"`, `drawMode: "auto"`, `sessionMode: null`, `vipState: "idle"`, `vipActiveIndex: -1`, `latestWinnerIndex: -1`, `isSpinning: false`, `isStopping: false`, `activeSpinIndex: -1`, `activeSpinName: ""`, `celebrate: 0`, `statusText: 'Tekan Spasi atau klik "Muat Daftar Hadiah" untuk memulai.'`, `statusState: "idle"`, `displayRatio: "auto"`, `participantsCount: null`.
       - Maintain `clients = new Set()` of active SSE `res` objects.
       - Write `sanitizeState(input, prev)` to safely normalize all fields:
         - `session`: array (max 200 items), each `{ prize: String(item.prize || "").slice(0, 200), prizeRow: Number.isInteger(item.prizeRow) ? item.prizeRow : null, winner: item.winner ? String(item.winner).slice(0, 200) : null, winnerNik: item.winnerNik ? String(item.winnerNik).slice(0, 100) : null }`.
         - `phase`: `"idle" | "ready" | "drawing" | "paused"`.
         - `drawMode`: `"auto" | "vip"`; `sessionMode`: `"auto" | "vip" | null`.
         - `vipState`: `"idle" | "ready" | "spinning" | "stopping" | "revealed"`.
         - `vipActiveIndex`, `latestWinnerIndex`, `activeSpinIndex`: integer `>= -1`.
         - `isSpinning`, `isStopping`: booleans.
         - `activeSpinName`: string (max 200 chars).
         - `celebrate`: non-negative integer.
         - `statusText`: string (max 500 chars); `statusState`: `"idle" | "loading" | "ready" | "drawing" | "paused" | "complete" | "error"`.
         - `displayRatio`: `"auto" | "3:1" | "16:9" | "4:3"`.
         - `participantsCount`: finite non-negative integer or `null`.
       - Implement `stream(req, res)`:
         - Reject non-GET with 405.
         - Set `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no`. Call `res.flushHeaders?.()`.
         - Write `retry: 2000\n` and `event: state\ndata: ${JSON.stringify(displayState)}\n\n`.
         - Add `res` to `clients`. Start a 25000ms heartbeat interval writing `: ping\n\n` (call `timer.unref?.()`). On `req.on("close", ...)` clear timer and remove `res` from `clients`.
       - Implement `updateState(req, res)`:
         - Reject non-POST with 405.
         - Enforce `if (!auth.requirePin(req, res)) return;`.
         - Validate `req.body` is a non-null non-array object (400 otherwise).
         - Update `displayState` via `sanitizeState`, increment `version`, set `updatedAt = Date.now()`.
         - Broadcast `event: state\ndata: ${JSON.stringify(displayState)}\n\n` to all `clients` (catch write errors and remove broken clients).
         - Return 200 `{ ok: true, version: displayState.version }`.
       - Implement `getState(req, res)`:
         - Reject non-GET with 405; return 200 `displayState`.
       - Export `{ stream, updateState, getState, _resetForTest }` (where `_resetForTest` resets `displayState` to defaults and clears `clients`).
    2. Update `server.js`:
       - Require `const displaySync = require("./lib/displaySync");`.
       - Add `app.get("/display", (req, res) => res.redirect(302, "/?display=1"));`.
       - Add `app.get("/api/display/stream", displaySync.stream);`.
       - Add `app.get("/api/display/state", displaySync.getState);`.
       - Add `app.post("/api/display/state", displaySync.updateState);`.
    3. Create `test/displaySync.test.js` using `node:test` and `node:assert/strict` covering all behaviors above.
  </action>
  <verify>
    <automated>node --test test/displaySync.test.js</automated>
  </verify>
  <done>All tests in `test/displaySync.test.js` pass and `server.js` exposes `/display`, `/api/display/stream`, `/api/display/state`.</done>
</task>

<task type="auto">
  <name>Task 2: Add "Buka Layar Umum" button, public display CSS, and dual-screen SSE sync in frontend</name>
  <files>public/index.html, public/style.css, public/app.js</files>
  <action>
    1. Update `public/index.html`:
       - Bump `style.css?v=1.4.4` and `app.js?v=1.4.4`.
       - In `.buttons-utility` (next to `#stage-mode-btn`), add:
         `<button id="open-display-btn" type="button" class="btn btn-outline" title="Buka Layar Panggung Umum di jendela/tab baru">Buka Layar Umum</button>`
    2. Update `public/style.css`:
       - Keep `.stage[data-stage-mode="true"]` rules intact for single-screen `Panggung: ON/OFF` (`H`).
       - Add `.stage[data-display-mode="true"]` rules:
         - Hide `.buttons`, `.redraw-btn`, `#vip-redraw-btn`, `#vip-input-row`, `#pin-modal` (`display: none !important;`).
         - Center or full-width `.status-wrap` inside `.controls` when `.buttons` is hidden so the footer status bar looks clean on projector/LED screens (following `design.md` high-contrast stage layout).
    3. Update `public/app.js`:
       - Detect `const isDisplayMode = new URLSearchParams(window.location.search).get("display") === "1";` and bind `openDisplayBtn = document.getElementById("open-display-btn")`.
       - On `openDisplayBtn` click (operator mode): `window.open("/?display=1", "doorprize-public-display", "noopener,noreferrer")`.
       - Operator state broadcasting (when `!isDisplayMode`):
         - Track `celebrateCounter`, `activeSpinIndex`, `activeSpinName`, `isSpinning`, `isStopping`, `currentStatusText`, `currentStatusState`.
         - Implement `syncDisplayState({ immediate = false } = {})` that posts the current snapshot (`session`, `phase`, `drawMode`, `sessionMode`, `vipState`, `vipActiveIndex`, `latestWinnerIndex`, `isSpinning`, `isStopping`, `activeSpinIndex`, `activeSpinName`, `celebrate`, `statusText`, `statusState`, `displayRatio: currentRatioMode`, `participantsCount: remainingParticipants`) to `POST /api/display/state` via `apiFetch`.
         - Throttle non-immediate spin-tick updates (~90ms) while sending `immediate: true` updates (session load, winner reveal, pause/resume, redraw, reset, mode switch, ratio change, status change, participant count) immediately.
         - Call `syncDisplayState` from `setStatus`, `applyRatioMode`, `updateParticipantCount`, `loadPrizeList`, `prepareVipReadyState`, `startVipSpin` (and `spinTick`), `stopVipSpin`, `runDraws` (item start, `animateReveal` ticks + final reveal, pause/resume, complete), `redrawRow`, `togglePause`, `modeBtn` click, `resetBtn` click, `submitVipCustomPrize`, and after initial `restoreSessionState()` / `checkAuthStatus()` unlock.
         - Increment `celebrateCounter` when a winner is revealed (auto or VIP or redraw) and on grand celebration (`complete`).
       - Public Display mode (when `isDisplayMode`):
         - Set `stageEl.dataset.displayMode = "true"` and `document.title = "Layar Panggung — Undian Doorprize"`.
         - Mute audio by default (`soundEnabled = false; applyAudioSettings();`) without modifying `localStorage`.
         - Do NOT call `checkAuthStatus()`, `restoreStageMode()`, or `restoreSessionState()`.
         - In `keydown` listener: if `isDisplayMode`, only allow `f`/`F` (fullscreen) and `return` early for all other keys (`Space`, `Enter`, `ArrowRight`, `PageDown`, `P`, `M`, `H`, etc.) so accidental keypresses never trigger draws.
         - Connect `new EventSource("/api/display/stream")`:
           - Listen to `"state"` event, parse JSON, and call `applyRemoteDisplayState(remote)`.
           - `applyRemoteDisplayState(remote)` updates local state (`session`, `phase`, `drawMode`, `sessionMode`, `vipState`, `vipActiveIndex`, `latestWinnerIndex`), applies `displayRatio`, `participantsCount`, `statusText`/`statusState`, calls `renderRows(remote.drawMode === "vip" ? remote.vipActiveIndex : remote.activeSpinIndex)`, updates spinning DOM classes/text for both auto-mode (`tr[data-index] .winner-name.spinning`) and VIP-mode (`vipWinnerBoxEl.is-spinning`, `vipWinnerTextEl.spinning`), and triggers `triggerConfetti()` / `.won-burst` when `remote.celebrate > lastCelebrateCounter` after initial snapshot.
  </action>
  <verify>
    <automated>node -e "const fs=require('fs'); const html=fs.readFileSync('public/index.html','utf8'); const css=fs.readFileSync('public/style.css','utf8'); const js=fs.readFileSync('public/app.js','utf8'); if(!html.includes('open-display-btn')) throw new Error('missing open-display-btn'); if(!css.includes('data-display-mode=\"true\"')) throw new Error('missing data-display-mode css'); if(!js.includes('/api/display/stream')||!js.includes('/api/display/state')) throw new Error('missing display sync endpoints'); console.log('OK');" && npm test</automated>
  </verify>
  <done>Operator window has "Buka Layar Umum", pushes state to `/api/display/state`, and `/?display=1` subscribes to `/api/display/stream` with muted audio, hidden operator controls, and disabled draw shortcuts.</done>
</task>

<task type="auto">
  <name>Task 3: Run full test suite and rebuild Docker container</name>
  <files></files>
  <action>
    1. Run `npm test` to verify all unit tests (`test/displaySync.test.js`, `test/handlers.test.js`, `test/sheets.test.js`, `test/shuffle.test.js`) pass.
    2. Run `docker compose up -d --build` per `AGENTS.md` so the `doorprize-app` container on port `3010` is rebuilt and running with the new dual-screen endpoints and frontend assets.
    3. Verify the running container responds on `http://localhost:3010/api/display/state` (200 JSON) and `http://localhost:3010/?display=1` (200 HTML).
  </action>
  <verify>
    <automated>npm test && docker compose up -d --build</automated>
  </verify>
  <done>`npm test` passes with 0 failures and `doorprize-app` Docker container is rebuilt and serving on port 3010.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Browser → `POST /api/display/state` | Operator pushes display state JSON; untrusted input if unauthenticated |
| Browser → `GET /api/display/stream` | Public display subscribes to read-only SSE stream without PIN |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261202-01 | Spoofing / Tampering | `POST /api/display/state` | high | mitigate | Enforce `auth.requirePin(req, res)` when `ADMIN_PIN` is configured and sanitize/bound all incoming state fields in `lib/displaySync.js` |
| T-261202-02 | Denial of Service | `GET /api/display/stream` | low | mitigate | Clean up SSE client `res` references and heartbeat timers on `close` event; cap `session` array size to 200 items |
| T-261202-03 | Information Disclosure | `GET /api/display/stream` | low | accept | Public stage stream intentionally broadcasts only stage-visible prize/winner state; no secrets or operator tokens are ever stored or emitted |
</threat_model>

<verification>
- `npm test` passes all unit tests including `test/displaySync.test.js`.
- `docker compose up -d --build` succeeds and `http://localhost:3010` serves both `/` and `/?display=1`.
</verification>

<success_criteria>
- Dual-screen sync works via SSE (`/api/display/stream` + `/api/display/state`) with zero new npm dependencies.
- Public display (`/?display=1` / `/display`) hides operator controls, disables draw shortcuts, mutes audio by default, and does not require operator PIN.
- Single-screen `Panggung: ON/OFF` (`H`) continues to work as before.
- `npm test` passes and Docker container on port 3010 is rebuilt.
</success_criteria>

<output>
After completion, create `.planning/quick/261202-ggm-synced-dual-screen-operator-control-and-/261202-ggm-SUMMARY.md`
</output>
