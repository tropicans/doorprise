# Phase 4: Live Event Recovery, Redraw & Automated Test Suite - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning (autonomous)

<domain>
## Phase Boundary

Ensure live sessions survive browser refreshes, mid-session API errors, and absent winners cleanly (session persistence, redraw/disqualify, mid-session error recovery, small UI bug fixes), backed by an automated `node --test` verification suite.

</domain>

<decisions>
## Implementation Decisions

### Session Persistence (REL-01)
- Persist `{ session, phase, drawMode, remainingParticipants }` in `localStorage` (`doorprize_session_state`) whenever `session` is loaded, updated after a draw/redraw, or reset.
- On page load, if `localStorage` has a saved session with at least 1 prize (and either `phase === "ready"` or some winners already drawn), restore `session`, `drawMode`, `phase` (if it was `drawing`, restore safely to `ready` or `paused` so it doesn't hang), and render the table immediately.
- Add a compact `#reset-btn` (`Sesi Baru` / `Reset`) in `.buttons` (visible when a session is active or completed) that clears `localStorage` and resets to `idle` placeholder state so the operator can start fresh anytime.

### Winner Redraw / Disqualify (REL-02)
- Backend (`sheets.js` & `lib/handlers.js`):
  - Add `disqualifyWinnerInMenang(doorprizeName, winnerName)` in `sheets.js` that finds the matching row in `MENANG!A2:C100000` (searching from bottom to top for the latest matching `doorprizeName` + `winnerName`) and marks/appends status or updates column D (`Status`) to `"DISKUALIFIKASI"` (and ensures header `D1` is `"Status"` if needed, or updates `MENANG!D{row}`).
  - Add `POST /api/redraw` endpoint in `server.js`, `api/redraw.js`, and `lib/handlers.js` (`redraw` handler): accepts `{ doorprize, previousWinner, prizeRow }`, marks `previousWinner` as `"DISKUALIFIKASI"` in `MENANG`, draws a new winner from `DATA`, appends new winner to `MENANG`, deletes new winner from `DATA`, and returns `{ winner, decoys, remaining }`.
- Frontend (`public/app.js`, `public/style.css`):
  - For any row with a revealed `winner` (when not actively spinning), render a small subtle `↻` (`Undi Ulang`) button inside `.winner-name` (or right-aligned action icon that does not clutter the stage when idle/fullscreen, e.g. visible on hover or cleanly styled `.redraw-btn`).
  - Clicking `Undi Ulang` asks for quick confirmation (`confirm(...)` or 2-click safety) or immediately calls `POST /api/redraw` with spin animation + `playTada()` + updates `session[i].winner`, `remainingParticipants`, and `localStorage`.

### Mid-Session Error Recovery & UI Bug Fixes (REL-03)
- In `runDraws()` (`public/app.js`): if `fetch("/api/draw")` throws an error mid-session, DO NOT reset `phase = "idle"` or wipe `session`. Instead, set `isPaused = true`, `phase = "paused"`, keep already-drawn winners intact, show `Error pada item ke-${i+1}: ${err.message}. Klik "Lanjut" untuk mengulang item ini.`, and retry the failed index `i` when resumed (`i--` or retry loop).
- Fullscreen button label fix: remove optimistic `fullscreenBtn.textContent = "Keluar Layar Penuh"` in `fullscreenBtn` click handler; rely exclusively on `fullscreenchange` event.
- 1-participant decoy fallback: in `lib/handlers.js` (`draw` and `redraw`), if `decoyPool` is empty (`participants.length === 1`), provide fallback decoys (e.g. `["...", winner.name]`) or in `animateReveal` ensure it still spins smoothly without instant-stopping on tick 0.
- Confetti resize fix: in `resizeConfettiCanvas()`, avoid clearing active confetti particles mid-animation if dimensions didn't actually change, or preserve particles cleanly.

### Automated Test Suite (TEST-01)
- Use built-in `node --test` (`node:test` and `node:assert/strict`) — zero new npm dependencies.
- Add `"test": "node --test"` script in `package.json`.
- Create `test/shuffle.test.js`, `test/handlers.test.js` (mocking `sheets.js` exports via `require.cache` or dependency injection), and `test/sheets.test.js` (testing `readNameColumn`, `getPutarPrizes`, `deleteDataRow`, `appendWinner` error handling & timezone, `markPutarPrizeDone`, `disqualifyWinnerInMenang` with mocked `googleapis` sheets client).

</decisions>

<specifics>
## Specific Code Locations
- `sheets.js`: `disqualifyWinnerInMenang`, `ensureMenangSheetExists`
- `lib/handlers.js`: `redraw` handler, `draw` 1-participant decoy fallback
- `server.js` & `api/redraw.js`: `POST /api/redraw` route
- `public/index.html`, `public/style.css`, `public/app.js`: `localStorage` persistence, `#reset-btn`, `.redraw-btn`, mid-session error pause/retry, fullscreen/confetti fixes
- `package.json` & `test/*.test.js`: `node --test` suite
</specifics>
