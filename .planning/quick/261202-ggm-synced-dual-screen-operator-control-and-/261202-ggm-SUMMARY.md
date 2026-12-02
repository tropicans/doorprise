---
phase: quick-261202-ggm
plan: 01
subsystem: ui, api
tags: [sse, dual-screen, express, vanilla-js]
requires: []
provides:
  - In-memory SSE display state store and broadcaster (`lib/displaySync.js`)
  - Dual-screen routes (`/display`, `/api/display/stream`, `/api/display/state`)
  - Operator state broadcaster and Public Display (`/?display=1`) SSE subscriber
affects:
  - public/index.html
  - public/style.css
  - public/app.js
  - server.js
tech-stack:
  added: []
  patterns:
    - Server-Sent Events (SSE) with 25s heartbeat and automatic client cleanup on close
    - Throttled (~90ms) spin-tick broadcasting and immediate state transition sync
    - Read-only public display mode via `[data-display-mode="true"]`
key-files:
  created:
    - lib/displaySync.js
    - test/displaySync.test.js
  modified:
    - server.js
    - public/index.html
    - public/style.css
    - public/app.js
decisions:
  - Used Express SSE (`/api/display/stream`) with zero new npm dependencies instead of WebSockets.
  - Protected `POST /api/display/state` with `auth.requirePin` while keeping `GET /api/display/stream` and `GET /api/display/state` open for the public stage screen.
  - Muted audio by default on `/?display=1` without writing to `localStorage` so operator audio preferences stay intact.
metrics:
  duration: ~5m
  completed: 2026-12-02
status: complete
commits: 2
plan_head_before: fbea98003a445c7b606a4dbfa71dc39a89142ec6
plan_head_after: 8a60333
---

# Quick Task 261202-ggm: Synced Dual-Screen Operator Control & Public Display Summary

**Real-time dual-screen synchronization between the Operator window (`/`) and Public stage display (`/?display=1` or `/display`) using Express SSE (`GET /api/display/stream`, `POST /api/display/state`) with zero new dependencies.**

## What Was Built

1. **Server-Side SSE Display Sync (`lib/displaySync.js`, `server.js`, `test/displaySync.test.js`)**
   - Implemented in-memory `displayState` store with strict input sanitization (`sanitizeState`), 200-item `session` cap, enum/bounds validation, and monotonic `version` counter.
   - `GET /api/display/stream`: Sets `text/event-stream` headers, emits `retry: 2000` and initial `event: state`, sends 25s `: ping` heartbeats, and cleans up closed clients without requiring `ADMIN_PIN`.
   - `POST /api/display/state`: Enforces `auth.requirePin(req, res)` when `ADMIN_PIN` is set, sanitizes payload, and broadcasts `event: state` to all connected SSE clients.
   - `GET /api/display/state`: Returns current sanitized display state JSON.
   - `GET /display`: Redirects (302) to `/?display=1`.
   - Added 9 unit tests in `test/displaySync.test.js` covering state defaults, 405/401/400 handling, sanitization, and SSE stream broadcast/cleanup.

2. **Frontend Dual-Screen Support (`public/index.html`, `public/style.css`, `public/app.js`)**
   - Added `Buka Layar Umum` (`#open-display-btn`) in `.buttons-utility` to open `/?display=1` in a new window/tab, and bumped asset versions to `v=1.4.4`.
   - Added `.stage[data-display-mode="true"]` CSS rules hiding `.buttons`, `.redraw-btn`, `#vip-redraw-btn`, `#vip-input-row`, and `#pin-modal`, while centering `.status-wrap` in `.controls`. Preserved existing `.stage[data-stage-mode="true"]` (`H`) behavior.
   - Added operator-side `syncDisplayState` (throttled ~90ms for spin ticks, immediate for status/phase/reveal/mode/reset/ratio/participant updates) in `public/app.js`.
   - Added public display mode (`isDisplayMode`) in `public/app.js`: mutes audio by default without touching `localStorage`, disables all keyboard shortcuts except `F` (fullscreen), skips PIN/session restore, and subscribes to `/api/display/stream` via `EventSource` to mirror slot spins, VIP spins, winner reveals, NIKs, and confetti.

## Deviations from Plan

None - plan executed as written.

## Verification

- `node --check public/app.js` passed.
- `npm test` passed: 49 tests across 13 suites, 0 failures (including 9 new tests in `test/displaySync.test.js`).
- `docker compose up -d --build` succeeded; verified `http://localhost:3010/api/display/state` (200 JSON) and `http://localhost:3010/?display=1` (200 HTML).

## Commits

- `405c308`: `feat(quick-261202-ggm): add server-side SSE display sync module and routes`
- `8a60333`: `feat(quick-261202-ggm): add dual-screen operator broadcaster and public display SSE subscriber`

## Self-Check: PASSED
