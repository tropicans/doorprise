# Coding Conventions & Patterns

**Analysis Date:** 2026-08-19

## Code Style & Formatting

**Module System:**
- CommonJS (`require` / `module.exports`) across all backend files (`server.js`, `sheets.js`, `lib/*.js`, `api/**/*.js`).
- Standard ES6+ in the browser (`public/app.js`) using native DOM APIs, Web Audio API, Canvas 2D, async/await, and arrow functions without transpilers.

**Formatting Conventions:**
- Indentation: 2 spaces.
- Quotes: Double quotes (`"..."`) preferred for strings; template literals (`` `...` ``) for interpolation.
- Semicolons: Explicitly used throughout JavaScript files.

## Naming Conventions

- **Variables & Functions:** `camelCase` (e.g. `sessionStart`, `getDataParticipants`, `animateReveal`, `isPaused`).
- **Constants & Environment Variables:** `UPPER_SNAKE_CASE` (e.g. `SPREADSHEET_ID`, `PRIZES_PER_SESSION`, `PAUSE_BETWEEN_DRAWS_MS`).
- **DOM Element References:** Suffix or camelCase representing role (e.g. `startBtn`, `pauseBtn`, `statusEl`, `confettiCanvas`).
- **CSS Selectors:** `kebab-case` (e.g. `.prize-table`, `.winner-name`, `.won-burst`, `.btn-outline`).

## Error Handling & Resilience Patterns

### Backend
1. **Controller-Level Try/Catch:** Every endpoint handler in `lib/handlers.js` wraps logic in `try { ... } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }`.
2. **Input Validation:** Required inputs (like `doorprize` name or non-empty participant list) check preconditions early and respond with HTTP 400 (`res.status(400).json({ error: "..." })`).
3. **Transparent Retries on API Flakes:** Google API calls in `sheets.js` are wrapped in `withRetry(fn, retries = 2, delayMs = 400)` to survive transient network issues like `ECONNRESET` or socket hang-ups after cold idle periods.
4. **Lazy Initialization:** The `MENANG` sheet is checked upon appending winners; if not found, it is automatically created with headers (`ensureMenangSheetExists`).

### Frontend
1. **User Status Feedback:** Errors caught during `fetch` requests are displayed directly to the operator in the `#status` banner (`setStatus("Error: " + err.message)`).
2. **Button State Management:** Action buttons are disabled (`startBtn.disabled = true`) during active fetch and animation cycles to prevent double-clicking and race conditions.
3. **Safe Audio Execution:** Audio context resumption and oscillator creation are wrapped in `try/catch` to avoid crashes on browsers with restrictive autoplay policies.

## Frontend Patterns

1. **State Machine (`phase` & `isPaused`):**
   - States: `idle` -> `ready` -> `drawing` (can transition to `paused` and back) -> `idle`.
   - Polling loop with `await sleep(100)` during pause checks allows instant resumption without breaking loop indexing.
2. **Dual-Pane Grid Division:**
   - Table rows are automatically partitioned: indices `< total/2` render in `prizeBodyLeft`, remaining in `prizeBodyRight`.
3. **Keyboard & Remote Presenter Shortcuts:**
   - Global `keydown` listener binds:
     - `Space` / `Enter`: Start draw or toggle pause.
     - `P`: Toggle pause / resume.
     - `F`: Toggle fullscreen mode.
     - `M`: Toggle audio sound effects.
4. **Zero-Dependency Synthesizer:**
   - Built with native `AudioContext`, `OscillatorNode`, and `GainNode` with exponential decay envelopes, avoiding audio asset loading latency.

---

*Conventions analysis: 2026-08-19*
*Update after establishing new patterns*
