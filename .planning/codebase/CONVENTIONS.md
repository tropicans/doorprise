</Codebase Structure>
<Coding Conventions>
**Analysis Date:** 2026-12-01

## Naming Patterns

**Files:**
- Use lowercase single words or `kebab-case` for all source and asset files: `server.js`, `sheets.js`, `lib/handlers.js`, `lib/shuffle.js`, `public/app.js`, `public/style.css`, `public/index.html`.
- Mirror URL routes in Vercel serverless wrapper paths under `api/`: `api/draw.js`, `api/session/start.js`, `api/participants/count.js`.

**Functions:**
- Use `camelCase` with verb-first naming for actions and data accessors: `getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`, `ensureMenangSheetExists`, `loadPrizeList`, `runDraws`, `togglePause`, `renderRows`, `triggerConfetti`.
- Match HTTP handler function names to their route semantics: `sessionStart`, `draw`, `participantsCount` in `lib/handlers.js`.

**Variables:**
- Use `camelCase` for local variables, DOM references, and mutable module state: `prizeBodyLeft`, `startBtn`, `audioCtx`, `masterGain`, `isPaused`, `soundEnabled`, `sheetIdCache`.
- Use `UPPER_SNAKE_CASE` for module-level environment config and timing constants: `SPREADSHEET_ID`, `PUTAR_SHEET_NAME`, `DATA_SHEET_NAME`, `MENANG_SHEET_NAME`, `PORT`, `PRIZES_PER_SESSION`, `PAUSE_BETWEEN_DRAWS_MS`.
- Use `kebab-case` for HTML IDs, CSS classes, and CSS custom properties: `#prize-body-left`, `#confetti-canvas`, `.prize-table`, `.winner-name`, `.won-burst`, `--active-highlight`.

**Types:**
- Not applicable — plain JavaScript (CommonJS on backend, vanilla browser JS on frontend) with no TypeScript or JSDoc type definitions.

## Code Style

**Formatting:**
- No formatter config (`.prettierrc`, `biome.json`, `.editorconfig`) is configured; maintain the observed style consistently:
  - 2-space indentation across JS, HTML, CSS, and JSON.
  - Double quotes (`"..."`) for all JS strings, `require()` paths, and HTML attributes.
  - Semicolons at the end of every statement.
  - Trailing commas in multiline objects, arrays, and function call arguments.
  - Parentheses around arrow function parameters (e.g., `(p) => p.name`, `(resolve) => setTimeout(resolve, ms)`).
- Keep user-facing UI text, status messages, and API error strings in **Indonesian** (`"Sheet PUTAR kosong"`, `"doorprize wajib diisi"`), while keeping code identifiers and developer comments in **English**.

**Linting:**
- No linter (`eslint.config.*`, `.eslintrc*`) is configured and `package.json` has no `lint` script or `devDependencies`.

## Import Organization

**Order:**
1. Environment initialization at the top of the entry point (`require("dotenv").config();` in `server.js`).
2. External npm packages and Node built-ins (`express`, `path`, `googleapis`).
3. Local relative modules (`./lib/handlers`, `../sheets`, `./shuffle`).

Use destructured imports for multi-export modules:
```javascript
const {
  getPutarPrizes,
  getDataParticipants,
  deleteDataRow,
  appendWinner,
} = require("../sheets");
const { shuffle } = require("./shuffle");
```

**Path Aliases:**
- None — use relative paths (`./`, `../`, `../../`) throughout `server.js`, `lib/`, and `api/`.

## Error Handling

**Patterns:**
- Wrap every backend route handler in `lib/handlers.js` with `try { ... } catch (err)` that logs the error and returns HTTP `500` with `{ error: err.message }`:
```javascript
async function participantsCount(req, res) {
  try {
    const participants = await getDataParticipants();
    res.status(200).json({ count: participants.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}
```
- Validate request inputs and empty-data preconditions early with `400` responses (`return res.status(400).json({ error: "..." });`) in `lib/handlers.js`.
- Fail fast at module load in `sheets.js` when required configuration is missing (`if (!SPREADSHEET_ID) throw new Error(...)`).
- Wrap external Google Sheets API calls in `withRetry(fn, retries = 2, delayMs = 400)` in `sheets.js` to absorb transient `ECONNRESET` / cold-connection failures.
- On the frontend (`public/app.js`), check `if (!res.ok) throw new Error(data.error || "...")` after `fetch`, surface errors in `#status` via `setStatus(\`Error: ${err.message}\`)`, and always restore button/pause state in `finally`.
- Swallow non-critical browser API errors (Web Audio `AudioContext`, `requestFullscreen`) with `catch (_) {}` or `.catch(() => {})` so audio or fullscreen failures never block a draw.

## Logging

**Framework:** Native `console`

**Patterns:**
- Log server startup address once in `server.js` with `console.log`.
- Log unexpected backend errors in `lib/handlers.js` with `console.error(err)` before sending the `500` JSON response.
- Do not use `console.log` in `public/app.js`; report runtime progress and errors to the user via `setStatus(msg)`.

## Comments

**When to Comment:**
- Add concise inline comments explaining *why* a non-obvious implementation choice was made (e.g., local keyFile vs. Vercel JSON env var in `sheets.js`, `deleteDimension` vs. `values.clear` in `sheets.js`, parallel `Promise.all` writes in `lib/handlers.js`, DynamicsCompressor setup in `public/app.js`).
- Use banner dividers (`// ---------------------------------------------------------------------------`) in `public/app.js` to separate major subsystems (Web Audio, Confetti, Rendering, Actions, Controls).

**JSDoc/TSDoc:**
- Not used. Use single-line `//` comments above functions to document parameters or return shapes when helpful (e.g., `// Read column A of a sheet, skipping header row 1. Returns [{ row, name }]` in `sheets.js`).

## Function Design

**Size:** Keep functions small and single-purpose (10–40 lines). Larger orchestration loops (`runDraws` and `triggerConfetti` in `public/app.js`) stay self-contained within ~55–75 lines.

**Parameters:**
- Use `(req, res)` signatures for all route handlers in `lib/handlers.js` so they work identically with Express (`server.js`) and Vercel Serverless Functions (`api/*.js`).
- Provide default parameter values for utility helpers (e.g., `withRetry(fn, retries = 2, delayMs = 400)` in `sheets.js`).

**Return Values:**
- Keep pure helpers non-mutating: `shuffle(arr)` in `lib/shuffle.js` clones with `[...arr]` before shuffling in place and returning the new array.
- Return typed plain objects/arrays from `sheets.js` (`string[]` from `getPutarPrizes`, `{ row, name }[]` from `getDataParticipants`).

## Module Design

**Exports:**
- Use named object exports (`module.exports = { ... };`) for shared backend modules (`sheets.js`, `lib/handlers.js`, `lib/shuffle.js`).
- Use direct function exports (`module.exports = draw;`) in `api/*.js` thin wrappers that re-export handlers from `lib/handlers.js`.

**Barrel Files:**
- None. `lib/handlers.js` acts as the shared entry point for all HTTP route logic consumed by both `server.js` and `api/*.js`.

---

*Convention analysis: 2026-12-01*
