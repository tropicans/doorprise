# Architecture

**Analysis Date:** 2026-08-19

## Pattern Overview

**Overall:** Hybrid Express / Serverless Web Application with Google Sheets as Data Backend

**Key Characteristics:**
- **Dual-Runtime Architecture:** Works as a monolithic Express HTTP server locally (`server.js`) or as standalone serverless API functions on Vercel (`api/*.js`).
- **Externalized Persistence:** All state and data storage reside in Google Sheets; no local or containerized database.
- **Client-Orchestrated Sequential Execution:** The frontend UI orchestrates session initiation and step-by-step automated draw loops.
- **Atomic Slot-Machine Reveal Pattern:** The server selects a winner and returns dummy decoys for UI animation while simultaneously deleting the winner from `DATA` and appending to `MENANG`.

## Layers

**Presentation Layer (Frontend):**
- Purpose: Render visual stage, slot machine spinning animation, fullscreen toggle, and draw controls
- Files: `public/index.html`, `public/style.css`, `public/app.js`
- Depends on: Backend REST API endpoints (`/api/session/start`, `/api/draw`, `/api/participants/count`)

**API / Routing Layer:**
- Purpose: Expose HTTP endpoints to frontend, parse requests, handle responses and HTTP error status codes
- Files:
  - Local runtime: `server.js`
  - Vercel serverless runtime: `api/session/start.js`, `api/draw.js`, `api/participants/count.js`
- Depends on: Handler Layer (`lib/handlers.js`)

**Business Logic / Handler Layer:**
- Purpose: Coordinate prize sampling, random winner selection, decoy generation, and data mutations
- Files: `lib/handlers.js`, `lib/shuffle.js`
- Depends on: Data Access Layer (`sheets.js`)
- Used by: API / Routing Layer

**Data Access Layer:**
- Purpose: Direct communication with Google Sheets API v4, handling authentication, row reading, row deletion, and record appending
- Files: `sheets.js`
- Depends on: `googleapis` package and Google Sheets API

## Data Flow

**1. Session Start (`GET /api/session/start`):**
1. User clicks "Mulai Undian" in `public/app.js` (phase: `idle`).
2. Client calls `GET /api/session/start`.
3. Handler (`sessionStart` in `lib/handlers.js`) calls `getPutarPrizes()` in `sheets.js`.
4. `sheets.js` queries column A of the `PUTAR` sheet via Google Sheets API.
5. If prize count exceeds `PRIZES_PER_SESSION` (default 10), `shuffle()` selects 10 random prizes.
6. Server returns JSON `{ prizes: [...] }`.
7. Client renders table rows with prize names and placeholder winner text `?????` (phase: `ready`).

**2. Draw Execution (`POST /api/draw`):**
1. User clicks "Mulai Undian" in `public/app.js` (phase: `ready`).
2. Client iterates through each prize in `session` array sequentially:
   a. Sets row to active/spinning status.
   b. Calls `POST /api/draw` with `{ doorprize: prizeName }`.
   c. Handler (`draw` in `lib/handlers.js`) calls `getDataParticipants()` from `sheets.js`.
   d. A random participant is picked (`Math.floor(Math.random() * participants.length)`).
   e. Up to 20 random decoy names are sampled for animation.
   f. Server executes `Promise.all` in parallel:
      - `deleteDataRow(winner.row)`: Removes winner row from `DATA` sheet via `deleteDimension`.
      - `appendWinner(doorprize, winner.name)`: Appends winner details to `MENANG` sheet (creating sheet if not exists).
   g. Server responds with `{ winner: winner.name, decoys: [...], remaining: N }`.
   h. Client runs `animateReveal` easing countdown (~2s delay simulation) and displays the winner in bold red text.
   i. Client pauses for 200ms (`PAUSE_BETWEEN_DRAWS_MS`) before advancing to the next prize.
3. Session completes; UI updates status text to completed.

## Key Abstractions

**Handlers (`lib/handlers.js`):**
- Purpose: Pure Express-compatible request handlers (`(req, res) => Promise<void>`) reusable across both Express app and Vercel serverless functions.
- Functions: `sessionStart`, `draw`, `participantsCount`.

**Sheets Service (`sheets.js`):**
- Purpose: Low-level client interface for Google Sheets operations with integrated retry logic and cached sheet metadata.
- Functions: `getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`, `ensureMenangSheetExists`, `withRetry`.

**Array Shuffler (`lib/shuffle.js`):**
- Purpose: Fisher-Yates array shuffling utility for unbiased randomization.
- Functions: `shuffle(arr)`.

## Entry Points

**Local Server Entry:**
- Location: `server.js`
- Invocation: `npm start` / `node server.js`
- Responsibilities: Configure dotenv, initialize Express, attach static middleware for `public/`, mount routes, start HTTP listener on port.

**Vercel Serverless Function Entries:**
- Locations:
  - `api/session/start.js` -> `GET /api/session/start`
  - `api/draw.js` -> `POST /api/draw`
  - `api/participants/count.js` -> `GET /api/participants/count`
- Invocation: Direct HTTP request routed by Vercel platform.

**Client Web Entry:**
- Location: `public/index.html` (loaded in browser)
- Scripts: `public/app.js` executing on page load.

## Error Handling

**Backend Strategy:**
- Wrap handler logic in `try ... catch` blocks in `lib/handlers.js`.
- Log errors to server console (`console.error(err)`).
- Return standard JSON error responses: `res.status(500).json({ error: err.message })` or `res.status(400).json({ error: "..." })`.

**Google API Resilience:**
- `withRetry` wrapper in `sheets.js` retries requests up to 2 times on transient connection drops (e.g. idle socket resets).
- Dynamic fallback in `appendWinner`: if appending to `MENANG` fails because the sheet doesn't exist, `ensureMenangSheetExists()` is triggered and the append is retried.

**Frontend Strategy:**
- All async fetch calls in `public/app.js` are wrapped in `try ... catch ... finally` blocks.
- Error messages are displayed directly in the UI status indicator (`#status`).
- Buttons are re-enabled in `finally` blocks to prevent permanently locked UI states.

## Cross-Cutting Concerns

**Environment Configuration:**
- Managed via `process.env` accessed uniformly across `sheets.js`, `server.js`, and `lib/handlers.js`.

**CORS & Static Serving:**
- Static assets and APIs are served from the same origin under both local Express and Vercel hosting, avoiding cross-origin complexity.

---

*Architecture analysis: 2026-08-19*
*Update when major patterns change*
