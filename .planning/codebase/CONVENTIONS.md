# Coding Conventions

**Analysis Date:** 2026-08-19

## Naming Patterns

**Files:**
- lowercase/camelCase for JavaScript modules (`server.js`, `sheets.js`, `handlers.js`, `shuffle.js`)
- Standard web asset names in `public/` (`index.html`, `app.js`, `style.css`, `background.png`)
- UPPERCASE.md for documentation (`README.md`, `STACK.md`, `ARCHITECTURE.md`, etc.)

**Functions:**
- camelCase for all functions (`getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`, `sessionStart`, `draw`, `participantsCount`, `renderRows`, `loadPrizeList`, `runDraws`, `animateReveal`, `withRetry`)
- Descriptive verb prefixes for actions: `get*`, `delete*`, `append*`, `ensure*`, `load*`, `run*`, `set*`

**Variables:**
- camelCase for local variables and object properties (`winnerIndex`, `decoyPool`, `doorprizeName`, `winnerName`, `prizeBody`, `startBtn`)
- UPPER_SNAKE_CASE for module-level constants and environment variables (`SPREADSHEET_ID`, `PUTAR_SHEET_NAME`, `DATA_SHEET_NAME`, `MENANG_SHEET_NAME`, `PRIZES_PER_SESSION`, `PAUSE_BETWEEN_DRAWS_MS`)

**CSS Classes:**
- kebab-case for CSS classes (`.stage`, `.content`, `.title-row`, `.table-wrap`, `.prize-table`, `.prize-name`, `.winner-name`, `.btn`, `.btn-primary`, `.btn-outline`)
- State modifier classes appended directly (`.active`, `.won`, `.spinning`)

## Code Style

**Formatting:**
- 2-space indentation across JavaScript, HTML, CSS, and JSON
- Semicolons required at statement ends
- Double quotes (`"..."`) used predominantly in JavaScript and HTML attributes
- Template literals (`` `...` ``) used for string interpolation

**Linting / Formatting Tools:**
- No automated ESLint or Prettier configuration in repository (consistent manual formatting maintained)

## Import Organization

**Backend (CommonJS):**
- Standard `require()` statements placed at top of files
- Order:
  1. External npm dependencies (e.g. `dotenv`, `express`, `googleapis`, `path`)
  2. Internal local modules (e.g. `./lib/handlers`, `../sheets`, `./shuffle`)
- Module exports use explicit `module.exports = { ... }` object syntax or direct function assignment (`module.exports = draw`)

**Frontend:**
- Vanilla browser JS loaded via standard `<script src="app.js"></script>` tag in `public/index.html` (no bundler/ESM imports)

## Error Handling

**Backend Strategy:**
- Wrap entire controller function in `try { ... } catch (err) { ... }`
- Log errors to stderr using `console.error(err)`
- Return structured JSON responses with explicit HTTP status codes:
  - `400 Bad Request` for missing parameters or empty data sheets
  - `500 Internal Server Error` for unexpected server or API failures
- Include informative error messages in JSON payload: `{ error: err.message }`

**Google Sheets API Resilience:**
- Helper wrapper `withRetry(fn, retries = 2, delayMs = 400)` in `sheets.js` handles transient Google API connection resets (`ECONNRESET`, socket hang up)
- Fallback recovery in `appendWinner`: automatically provisions missing `MENANG` sheet on initial failure and retries write

**Frontend Strategy:**
- Async operations wrapped in `try ... catch ... finally`
- Error strings displayed directly to users via `#status` element
- Action buttons disabled during in-flight requests and re-enabled in `finally` blocks

## Logging

**Patterns:**
- `console.log` used for startup announcements in `server.js` (`Doorprize app berjalan di http://localhost:${PORT}`)
- `console.error(err)` used for capturing runtime exceptions in request handlers (`lib/handlers.js`)

## Comments

**When to Comment:**
- Comments explain rationale and architectural design decisions (e.g. why `deleteDimension` is used instead of `values.clear`, why `withRetry` handles cold connection socket resets, how credentials differ between local dev and Vercel)
- Inline comments explain timing and animation mechanics in `public/app.js`

## Function & UI State Design

**State Machine in Frontend:**
- Explicit phase tracking in `public/app.js` via `phase` variable (`"idle"` -> `"ready"` -> `"drawing"` -> `"idle"`)
- Multi-phase button handling: First click loads and displays prize pool; second click initiates sequential draws

**Decoupled Handlers:**
- Request handlers in `lib/handlers.js` accept standard Express `(req, res)` signature, making them 100% interoperable between Express routes and Vercel Serverless Functions

---

*Convention analysis: 2026-08-19*
*Update when patterns change*
