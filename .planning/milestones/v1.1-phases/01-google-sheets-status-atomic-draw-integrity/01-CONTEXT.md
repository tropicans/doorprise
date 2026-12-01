# Phase 1: Google Sheets Status & Atomic Draw Integrity - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning (autonomous)

<domain>
## Phase Boundary

Ensure prize tracking in `PUTAR` (column B `Status`) and winner recording in `MENANG`/`DATA` operate automatically and atomically without manual spreadsheet cut-paste edits.

</domain>

<decisions>
## Implementation Decisions

### Sheet `PUTAR` Status Tracking (SHEET-01, SHEET-02)
- Read `PUTAR!A2:B100000` (columns A and B).
- A row is eligible for drawing if column B (`Status`) is empty/whitespace. Any non-empty status (e.g., `SUDAH`, `HOLD`) is skipped.
- Backward-compatible: spreadsheets without a column B (`row[1]` undefined) treat all non-empty column A rows as eligible.
- `GET /api/session/start` returns `{ prizes }` where each item or prize list includes `{ row, name }` or preserves backward compatibility — check `public/app.js` so `app.js` can send `prizeRow` (or `doorprize` + `prizeRow`) to `POST /api/draw`. Specifically: returning `prizes` as strings OR adding `prizeItems: [{ row, name }]` alongside `prizes: string[]` keeps any existing consumers working while allowing `app.js` to pass `prizeRow` to `POST /api/draw`.
- When `POST /api/draw` succeeds, update `PUTAR!B{prizeRow}` to `"SUDAH"` (if `prizeRow` is provided, or by matching prize name in `PUTAR` if `prizeRow` is omitted).

### Atomic Draw & Error Handling (SHEET-03)
- In `POST /api/draw`, execute `appendWinner(doorprize, winner.name)` BEFORE `deleteDataRow(winner.row)` so a participant is never deleted from `DATA` without being recorded in `MENANG`.
- In `appendWinner`, only call `ensureMenangSheetExists()` and retry when the error specifically indicates a missing sheet / invalid range (HTTP 400 or message matching `Unable to parse range` / `not found`). Transient 429/500/network errors should not trigger `addSheet` or duplicate appends.
- Format `MENANG` `Waktu` timestamp with explicit `{ timeZone: process.env.TZ || "Asia/Jakarta" }`.
- Validate `typeof doorprize === "string" && doorprize.trim().length > 0` in `draw` handler, and add `req.method` checks (`GET` for `sessionStart`/`participantsCount`, `POST` for `draw`) so Vercel serverless functions behave identically to Express.

</decisions>

<specifics>
## Specific Code Locations
- `sheets.js`: `readNameColumn`, `getPutarPrizes`, `markPutarPrizeDone`, `appendWinner`, `deleteDataRow`
- `lib/handlers.js`: `sessionStart`, `draw`, `participantsCount`
- `public/app.js`: `loadPrizeList`, `runDraws` (pass `prizeRow` in `/api/draw` payload)
</specifics>
