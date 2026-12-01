<!-- refreshed: 2026-12-01 -->
</External Integrations>
<Architecture>
**Analysis Date:** 2026-12-01

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                   Browser Stage (Vanilla SPA)                │
│     `public/index.html`  ·  `public/style.css`               │
│                    `public/app.js`                           │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / JSON (/api/*)
         ┌─────────────────────┴─────────────────────┐
         ▼                                           ▼
┌─────────────────────────┐             ┌─────────────────────────┐
│   Local Express Server  │             │ Vercel Serverless Entry │
│       `server.js`       │             │  `api/session/start.js` │
│                         │             │  `api/draw.js`          │
│                         │             │  `api/participants/     │
│                         │             │   count.js`             │
└────────────┬────────────┘             └────────────┬────────────┘
             │                                       │
             └───────────────────┬───────────────────┘
                                 ▼
┌─────────────────────────────────────────────────────────────┐
│                 Shared Request Handlers                      │
│          `lib/handlers.js`  ·  `lib/shuffle.js`              │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│               Google Sheets Data Gateway                     │
│                        `sheets.js`                           │
└──────────────────────────────┬──────────────────────────────┘
                               │ Google Sheets API v4
                               ▼
┌─────────────────────────────────────────────────────────────┐
│             Google Spreadsheet (External Store)              │
│          Tabs: `PUTAR` · `DATA` · `MENANG`                   │
└─────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Browser UI & Presenter Engine | Renders 2304×768 dual-pane stage, manages draw state machine, slot-machine animation, Web Audio SFX, and Canvas confetti | `public/app.js`, `public/index.html`, `public/style.css` |
| Local HTTP Server | Loads `.env`, serves `public/` static assets, and mounts API routes on Express | `server.js` |
| Vercel Serverless Adapters | Thin CommonJS route exports delegating directly to shared handlers | `api/session/start.js`, `api/draw.js`, `api/participants/count.js` |
| API Route Handlers | Validates inputs, samples prizes/winners, builds decoy pool, and orchestrates sheet reads/writes | `lib/handlers.js` |
| Randomization Utility | Pure Fisher-Yates shuffle for prize selection and decoy name pools | `lib/shuffle.js` |
| Google Sheets Gateway | Authenticates via service account, retries transient errors, caches sheet IDs, and mutates rows | `sheets.js` |

## Pattern Overview

**Overall:** Dual-runtime (Express + Vercel Serverless) thin-handler architecture backed by Google Sheets as a live stateful datastore.

**Key Characteristics:**
- **Shared handler core:** Both `server.js` (Express) and `api/**/*.js` (Vercel serverless functions) delegate directly to `(req, res)` handlers in `lib/handlers.js`.
- **Stateless backend, stateful spreadsheet:** No local database or server-side session store exists; all prize, participant, and winner state lives in Google Sheets (`PUTAR`, `DATA`, `MENANG`), while active round state lives in browser memory (`session` array in `public/app.js`).
- **Zero-build frontend:** Static HTML/CSS/JS in `public/` uses native browser APIs (Fetch, Web Audio API, Canvas 2D, CSS Container Queries) with no bundler or framework.

## Layers

**Presentation Layer:**
- Purpose: Renders the 3:1 (2304×768) projector/LED stage, handles presenter keyboard shortcuts, and animates slot-machine draws and celebrations.
- Location: `public/index.html`, `public/style.css`, `public/app.js`
- Contains: DOM rendering (`renderRows`), state machine (`idle` → `ready` → `drawing` ↔ `paused`), Web Audio synthesizer (`playTick`, `playTada`, `playCelebration`), and particle confetti engine (`triggerConfetti`).
- Depends on: Backend HTTP endpoints (`/api/session/start`, `/api/draw`).
- Used by: End-user / event presenter in browser.

**Transport / Entry Layer:**
- Purpose: Exposes HTTP endpoints and static assets across local Node.js and Vercel serverless environments.
- Location: `server.js`, `api/session/start.js`, `api/draw.js`, `api/participants/count.js`
- Contains: Express app configuration (`server.js`) and 3-line Vercel function re-exports (`api/**/*.js`).
- Depends on: `lib/handlers.js` (and `dotenv` in `server.js`).
- Used by: Browser `fetch` calls and external HTTP clients.

**Application / Domain Layer:**
- Purpose: Implements doorprize session initialization, uniform random winner selection, decoy generation, and participant counting.
- Location: `lib/handlers.js`, `lib/shuffle.js`
- Contains: `sessionStart`, `draw`, `participantsCount`, and `shuffle`.
- Depends on: `sheets.js` and `PRIZES_PER_SESSION` env var.
- Used by: `server.js` and `api/**/*.js`.

**Data Access Layer:**
- Purpose: Encapsulates all Google Sheets API v4 communication, auth configuration, transient retry logic, and sheet schema management.
- Location: `sheets.js`
- Contains: `getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`, `withRetry`, `getSheetIdMap`, `ensureMenangSheetExists`.
- Depends on: `googleapis`, `SPREADSHEET_ID`, and either `GOOGLE_SERVICE_ACCOUNT_JSON` or `GOOGLE_APPLICATION_CREDENTIALS`.
- Used by: `lib/handlers.js`.

## Data Flow

### Primary Request Path (Session Start & Winner Draw)

1. Presenter clicks `#start-btn` (or presses Space/Enter) in `idle` phase (`public/app.js:247`).
2. `loadPrizeList()` calls `GET /api/session/start` (`public/app.js:261`), routed to `sessionStart` (`lib/handlers.js:12`).
3. `sessionStart` calls `getPutarPrizes()` (`sheets.js:99`), shuffles if total exceeds `PRIZES_PER_SESSION` (default `10`), and returns `{ prizes }`.
4. Presenter triggers the second click in `ready` phase (`public/app.js:251`), invoking `runDraws()` (`public/app.js:293`).
5. For each prize sequentially, `runDraws()` calls `POST /api/draw` with `{ doorprize }` (`public/app.js:318`), routed to `draw` (`lib/handlers.js:30`).
6. `draw` fetches all rows from `DATA` via `getDataParticipants()` (`lib/handlers.js:37`), picks a random winner, selects up to 20 shuffled decoy names, and executes `deleteDataRow(winner.row)` and `appendWinner(doorprize, winner.name)` in parallel via `Promise.all` (`lib/handlers.js:51`).
7. On HTTP 200, `animateReveal()` cycles through `decoys` with decelerating `playTick()` audio before revealing `winner` (`public/app.js:369`), followed by `playTada()`.
8. After all prizes are drawn, `triggerConfetti()` and `playCelebration()` run (`public/app.js:356`).

### Secondary Flow: Pause / Resume During Draw

1. Presenter clicks `#pause-btn` or presses `P` / `Space` / `Enter` while `phase` is `drawing` or `paused` (`public/app.js:278`, `public/app.js:426`).
2. `togglePause()` flips `isPaused` and updates `phase` between `"drawing"` and `"paused"`.
3. `runDraws()` polls `isPaused` every 100ms before and after each prize draw (`public/app.js:306`, `public/app.js:341`), suspending progression without aborting in-flight API calls.

**State Management:**
- **Client state:** Module-level variables in `public/app.js` (`session`, `phase`, `isPaused`, `soundEnabled`, `audioCtx`, `particles`).
- **Server state:** Stateless per request except `sheetIdCache` in `sheets.js:42`, which caches `{ sheetTitle: sheetId }` for the lifetime of the Node.js process/warm serverless instance.
- **Persistent state:** Google Sheets tabs `PUTAR` (prizes), `DATA` (remaining eligible participants, rows physically deleted on win), and `MENANG` (append-only winner log, auto-created on first win).

## Key Abstractions

**Sheet Data Gateway (`sheets.js`):**
- Purpose: Abstracts Google Sheets API v4 `values` and `batchUpdate` calls behind domain-named functions (`getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`).
- Pattern: Module-level singleton client (`google.sheets`) wrapped with `withRetry()` for transient socket/connection errors.

**Dual-Environment Handler Contract (`lib/handlers.js`):**
- Purpose: Provides Express-compatible `(req, res)` async handlers that also satisfy Vercel Node.js serverless function signatures (`res.status(code).json(payload)`).
- Examples: `api/draw.js`, `api/session/start.js`, `api/participants/count.js`, and `server.js`.

## Entry Points

**Local Express Server (`server.js`):**
- Location: `server.js`
- Triggers: `npm start` (`node server.js`)
- Responsibilities: Loads `.env` via `dotenv`, serves `public/`, mounts `/api/session/start`, `/api/draw`, and `/api/participants/count`, and listens on `PORT` (default `3000`).

**Vercel Serverless Functions (`api/**/*.js`):**
- Location: `api/session/start.js`, `api/draw.js`, `api/participants/count.js`
- Triggers: HTTP requests to `/api/session/start`, `/api/draw`, `/api/participants/count` on Vercel.
- Responsibilities: Re-export the corresponding handler from `lib/handlers.js`; static files are served directly from `public/` per `vercel.json`.

**Browser Application (`public/index.html` + `public/app.js`):**
- Location: `public/index.html`
- Triggers: Page load at `/`.
- Responsibilities: Renders initial 10-row placeholder table and binds UI/keyboard event listeners.

## Architectural Constraints

- **Threading:** Single-threaded Node.js event loop on backend; single-threaded browser UI loop with `requestAnimationFrame` for confetti and Web Audio API clock for synthesized SFX.
- **Global state:** `sheets.js:42` holds module-level `sheetIdCache` and `auth`/`sheets` singletons; `public/app.js` holds module-level UI/audio/confetti state (`session`, `phase`, `isPaused`, `audioCtx`, `particles`).
- **Circular imports:** None. Dependency graph is strictly acyclic: `server.js` / `api/**` → `lib/handlers.js` → `sheets.js` & `lib/shuffle.js`.
- **Sheet row-index coupling:** `deleteDataRow(winner.row)` (`sheets.js:110`) deletes by 1-based row index read during `getDataParticipants()`. Concurrent `/api/draw` calls will shift row indices and delete wrong participants.
- **Range cap:** `readNameColumn` (`sheets.js:87`) reads fixed range `${sheetName}!A2:A100000`, capping participant/prize lists at 99,999 rows.

## Anti-Patterns

### Concurrent Draw Race Condition

**What happens:** Calling `POST /api/draw` concurrently (e.g., from two browser tabs) reads overlapping `DATA` snapshots and deletes rows by positional index (`sheets.js:110`).
**Why it's wrong:** Deleting a row shifts all subsequent rows up by 1, causing the second concurrent `deleteDataRow(winner.row)` to delete a different participant than the one recorded in `MENANG`.
**Do this instead:** Keep draws strictly sequential from a single presenter client (as `runDraws()` in `public/app.js:302` enforces), or add server-side locking/optimistic verification before deleting.

### Unauthenticated State-Mutating Endpoints

**What happens:** `POST /api/draw` (`lib/handlers.js:30`) has no authentication, CSRF, or session token check.
**Why it's wrong:** Any client that can reach the URL can trigger draws that permanently delete rows from `DATA` and append to `MENANG`.
**Do this instead:** Restrict deployment access or add a shared presenter token/header check in `lib/handlers.js` before mutating Google Sheets.

## Error Handling

**Strategy:** Try/catch at handler and UI action boundaries, returning structured JSON errors (`{ error: message }`) from API handlers and displaying them in `#status`.

**Patterns:**
- **Transient API retries:** `withRetry(fn, retries = 2, delayMs = 400)` in `sheets.js:29` retries failed Google Sheets API calls to absorb cold-start `ECONNRESET` / socket hang-ups.
- **Lazy sheet creation fallback:** `appendWinner` (`sheets.js:140`) attempts `values.append` directly with `retries = 0`; on failure, it calls `ensureMenangSheetExists()` (`sheets.js:57`) to create `MENANG` and its header row, then retries the append.
- **Startup fail-fast:** `sheets.js:8` throws immediately at module load if `SPREADSHEET_ID` is unset.
- **Silent audio fallback:** All Web Audio synthesizer functions (`playTick`, `playTada`, `playCelebration` in `public/app.js:55-126`) wrap execution in `try { ... } catch (_) {}` so blocked autoplay or unsupported browsers never break the draw loop.

## Cross-Cutting Concerns

**Logging:** `console.log` on server startup (`server.js:17`) and `console.error(err)` in `lib/handlers.js` catch blocks. No structured logger or log aggregator.
**Validation:** Minimal manual checks in `lib/handlers.js` (`!doorprize` returns 400, empty `PUTAR` or `DATA` returns 400).
**Authentication:** Service-to-service only (Google Service Account via `GOOGLE_APPLICATION_CREDENTIALS` file path locally or `GOOGLE_SERVICE_ACCOUNT_JSON` env var on Vercel in `sheets.js:15-20`). No end-user authentication.

---

*Architecture analysis: 2026-12-01*
