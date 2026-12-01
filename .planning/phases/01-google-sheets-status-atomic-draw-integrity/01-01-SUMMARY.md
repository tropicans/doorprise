---
phase: 01-google-sheets-status-atomic-draw-integrity
plan: 01
subsystem: api
tags: [google-sheets, express, serverless, atomic-draw, status-tracking]
requires: []
provides:
  - PUTAR column B status filtering and SUDAH marking in sheets.js
  - Sequential MENANG -> DATA -> PUTAR write ordering and method guards in lib/handlers.js
  - prizeRow tracking and payload propagation in public/app.js
affects:
  - phase-02-admin-ui
  - phase-03-testing
tech-stack:
  added: []
  patterns:
    - "Sequential atomic Google Sheets writes (appendWinner -> deleteDataRow -> markPutarPrizeDone)"
    - "Scoped error handling in appendWinner (only auto-create MENANG on HTTP 400 or missing-sheet/range errors)"
    - "Backward-compatible API payload ({ prizes: string[], prizeItems: [{ row, name }] })"
key-files:
  created: []
  modified:
    - sheets.js
    - lib/handlers.js
    - public/app.js
key-decisions:
  - "Return both prizes (string[]) and prizeItems ([{ row, name }]) from GET /api/session/start for backward compatibility while enabling row-based PUTAR updates"
  - "Fallback to matching prize name in PUTAR when prizeRow is omitted or invalid in POST /api/draw"
patterns-established:
  - "HTTP method guards (GET/POST 405) at handler top for Express and Vercel parity"
requirements-completed: [SHEET-01, SHEET-02, SHEET-03]
status: complete
commits: 3
plan_head_before: eb7b8b9c7c43b187e2db28438af8573fe66c7525
plan_head_after: a50b3c22f493bcfb7b219d2b6ebf0185f71261b2
duration: ~2m
completed: 2026-12-01
---

# Phase 1 Plan 01: Google Sheets Status & Atomic Draw Integrity Summary

**Automatic PUTAR column B status filtering/marking (`SUDAH`) and sequential atomic draw writes (`MENANG` -> `DATA` -> `PUTAR`) with `Asia/Jakarta` timestamps and scoped `MENANG` sheet auto-creation.**

## Performance

- **Duration:** ~2m
- **Completed:** 2026-12-01
- **Tasks:** 3 / 3
- **Files modified:** 3

## Accomplishments

1. **`sheets.js` (`6323358`)**:
   - Updated `getPutarPrizes()` to read `PUTAR!A2:B100000`, skip rows with non-empty column B (`SUDAH`, `HOLD`, etc.) while keeping rows with missing column B eligible, and return `[{ row, name }]`.
   - Added and exported `markPutarPrizeDone(rowNumber)` to write `"SUDAH"` to `PUTAR!B{rowNumber}` using `withRetry`.
   - Updated `appendWinner(doorprizeName, winnerName)` to format timestamps with `{ timeZone: process.env.TZ || "Asia/Jakarta" }` and only invoke `ensureMenangSheetExists()` + retry on HTTP `400` or `/unable to parse range|not found/i` errors, rethrowing transient errors (`429`, `500`, network).

2. **`lib/handlers.js` (`6dd34ce`)**:
   - Added `req.method` guards (`405 Method Not Allowed`) to `sessionStart` (`GET`), `draw` (`POST`), and `participantsCount` (`GET`).
   - Updated `sessionStart` to return `{ prizes, prizeItems }` and a clear `400` message when all prizes are drawn or `PUTAR` is empty.
   - Updated `draw` to validate `typeof doorprize === "string" && doorprize.trim().length > 0`, execute `appendWinner` -> `deleteDataRow` -> `markPutarPrizeDone` sequentially, and fall back to name matching in `PUTAR` when `prizeRow` is absent or invalid.

3. **`public/app.js` (`a50b3c2`)**:
   - Updated `loadPrizeList()` to map `data.prizeItems` (with fallback to `data.prizes`) into `{ prize, prizeRow, winner }`.
   - Updated `runDraws()` to include `prizeRow: session[i].prizeRow` in the `POST /api/draw` request body.

## Verification Results

- `node -c sheets.js` — PASSED
- `node -c lib/handlers.js` — PASSED
- `node -c public/app.js` — PASSED
- Module export check (`SPREADSHEET_ID=test`): verified `getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`, `markPutarPrizeDone` on `sheets.js` and `sessionStart`, `draw`, `participantsCount` on `lib/handlers.js` — PASSED (`ALL VERIFICATIONS OK`)
- `public/app.js` check: verified `prizeItems` and `prizeRow` presence — PASSED

## Deviations from Plan

None - plan executed as written.

## Self-Check: PASSED

- [x] `sheets.js` exists and committed (`6323358`)
- [x] `lib/handlers.js` exists and committed (`6dd34ce`)
- [x] `public/app.js` exists and committed (`a50b3c2`)
- [x] All verification commands passed after final edits
