# Software Architecture

**Analysis Date:** 2026-08-19

## Architectural Pattern

**Dual Deployment Client-Server Architecture:**
- **Presentation Layer (Frontend):** Zero-dependency Vanilla HTML5/CSS3/JavaScript SPA optimized for event stage displays and TV projection (`public/index.html`, `public/app.js`, `public/style.css`).
- **Application & API Layer (Backend):** Decoupled request handlers (`lib/handlers.js`) with dual deployment entry points:
  1. *Long-running Node/Express server* (`server.js`) for local development, on-premise event laptops, and Docker environments.
  2. *Vercel Serverless Functions* (`api/draw.js`, `api/session/start.js`, `api/participants/count.js`) for serverless cloud deployment.
- **Persistence & Integration Layer:** Google Sheets API client (`sheets.js`) with connection caching and retry logic.

## System Layers & Boundaries

```mermaid
graph TD
    subgraph Frontend [Presentation Layer - Browser Kiosk/Stage]
        UI[index.html / style.css]
        AppJS[app.js Controller & State Engine]
        AudioSynth[Web Audio API Synthesizer]
        Confetti[2D Canvas Confetti Engine]
        AppJS --> UI
        AppJS --> AudioSynth
        AppJS --> Confetti
    end

    subgraph API [Backend API Layer]
        Express[server.js - Express 4]
        Vercel[api/* - Vercel Serverless Functions]
        Handlers[lib/handlers.js - Business Logic]
        Shuffle[lib/shuffle.js - Fisher-Yates Randomizer]
        Express --> Handlers
        Vercel --> Handlers
        Handlers --> Shuffle
    end

    subgraph Integration [Persistence & Google API Layer]
        Sheets[sheets.js - Google Sheets Client]
        GoogleAuth[GoogleAuth Service Account]
        GoogleAPI[Google Sheets API v4]
        Handlers --> Sheets
        Sheets --> GoogleAuth
        Sheets --> GoogleAPI
    end

    AppJS -- "HTTP / Fetch (/api/*)" --> Express
    AppJS -- "HTTP / Fetch (/api/*)" --> Vercel
```

## Data Flow & Lifecycle

### 1. Sesi Baru / Session Initialization (`GET /api/session/start`)
1. User clicks "Mulai Undian" or presses Space/Enter from idle state.
2. Frontend calls `/api/session/start`.
3. `sessionStart` handler calls `getPutarPrizes()` in `sheets.js`.
4. `getPutarPrizes()` queries Google Sheets (`PUTAR!A2:A100000`).
5. If prize count exceeds `PRIZES_PER_SESSION` (default: 10), prizes are randomly sampled using Fisher-Yates shuffle in `lib/shuffle.js`.
6. Frontend receives `{ prizes: [...] }`, initializes local state `session`, and renders the dual-pane table with rows split 5 on the left pane and 5 on the right pane.

### 2. Live Draw Cycle (`POST /api/draw`)
For each item in the session sequentially:
1. Frontend checks `isPaused` flag (pausing gracefully if operator pressed Pause or `P`/Space).
2. Frontend marks the active table row as `.active` and winner cell as `.spinning`.
3. Frontend dispatches `POST /api/draw` with `{ doorprize: "..." }`.
4. `draw` handler:
   - Queries current participants from `DATA!A2:A100000` (`getDataParticipants`).
   - Randomly picks one winner index via `Math.random()`.
   - Generates decoy pool (up to 20 random other participants) for visual slot-machine animation.
   - Executes parallel database updates via `Promise.all`:
     - `deleteDataRow(winner.row)`: Deletes participant row from `DATA` via `deleteDimension`.
     - `appendWinner(doorprize, winner.name)`: Appends record with timestamp to `MENANG`.
   - Returns `{ winner, decoys, remaining }`.
5. Frontend executes `animateReveal()`:
   - Rapidly cycles decoy names in the DOM cell with deceleration (16 ticks).
   - Generates per-tick mechanical clicking SFX via Web Audio API oscillator.
6. Final winner name settles in the cell; row highlights with gold burst animation (`.won-burst`) and plays celebration chime (`playTada()`).
7. Brief pause (`PAUSE_BETWEEN_DRAWS_MS = 300ms`) before next item.

### 3. Grand Finale Celebration
1. Upon completing all session prizes, `triggerConfetti()` initializes 160 animated 2D canvas particles with physics (velocity, gravity, drag, rotation, opacity decay).
2. Multi-chord triumphant victory fanfare plays through Web Audio API (`playCelebration()`).
3. UI resets phase to `idle` with button labeled "Sesi Baru".

## Core Abstractions & Modules

- **`lib/handlers.js`:** Pure HTTP controller handlers decoupled from Express server instances. Exported methods (`sessionStart`, `draw`, `participantsCount`) accept `(req, res)` signature compatible with both Express and Vercel serverless functions.
- **`lib/shuffle.js`:** In-place Fisher-Yates shuffle implementation creating a non-mutating copy of arrays.
- **`sheets.js`:** Encapsulated Google Sheets data layer providing retry wrappers (`withRetry`), metadata caching (`getSheetIdMap`), dimension deletion (`deleteDataRow`), and automatic schema provisioning (`ensureMenangSheetExists`).
- **`public/app.js`:** Single-file frontend application containing state machine (`phase`: idle, ready, drawing, paused), keyboard event dispatcher, zero-dependency Web Audio synthesizers (sine/triangle oscillators), and 60fps canvas confetti particle simulation.

## Entry Points

- **Local Server Entry Point:** `server.js` (`npm start` or `node server.js`)
- **Serverless API Entry Points:**
  - `api/session/start.js`
  - `api/draw.js`
  - `api/participants/count.js`
- **Frontend Entry Point:** `public/index.html` (served statically at root `/`)

---

*Architecture analysis: 2026-08-19*
*Update after structural changes*
