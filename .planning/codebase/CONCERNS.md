# Codebase Concerns

**Analysis Date:** 2026-08-19

## Tech Debt

**Lack of Session Lock or Concurrency Control:**
- Issue: No backend session locking mechanism exists. If two browser tabs or two users trigger `/api/draw` simultaneously, both requests fetch `getDataParticipants()` at the same time and attempt to delete rows by row index.
- Files: `lib/handlers.js` (lines 30–65), `sheets.js` (lines 110–135)
- Impact: Row indexes shift when a row is deleted. If two requests execute in parallel, the second `deleteDataRow` could delete the wrong participant row if not synchronized.
- Fix approach: Implement a simple mutex/lock in memory or a transactional state check before row deletion, or verify participant name at target row before deleting.

**Direct Google API Calls on Every Draw:**
- Issue: For every doorprize drawn, the app makes multiple roundtrips to Google Sheets API (`getDataParticipants` via `values.get`, followed by `Promise.all([deleteDataRow, appendWinner])`).
- Files: `lib/handlers.js` (lines 37–55), `sheets.js` (lines 82–157)
- Impact: Network latency per draw (~500ms–1500ms depending on Google API latency and geography), and risk of hitting Google Sheets API rate limits (quota is 300 write requests per minute per project).
- Fix approach: Cache participant list in memory during an active session, batch delete/write operations if multiple prizes are drawn, or sync state asynchronously.

## Known Bugs & Edge Cases

**Shift in Row Number Indexing During Sequential Draws:**
- Symptoms: If `getDataParticipants()` is called once or if an external user edits the spreadsheet while a draw is running, row indices calculated at `row = i + 2` will be stale.
- Trigger: Multiple rapid draws or external sheet edits.
- Files: `sheets.js` (`readNameColumn`, line 94) and `lib/handlers.js` (`draw`, lines 37–54)
- Workaround: In current implementation, `getDataParticipants()` is re-queried on every single `draw()` request, which refreshes row positions between draws, but introduces latency.
- Root cause: Spreadsheet row numbers are transient and change when rows above are deleted.
- Fix approach: Query row index immediately before deletion or delete by filtering criteria if supported.

**Vercel Serverless Stateless In-Memory Cache:**
- Symptoms: `sheetIdCache` in `sheets.js` is lost between serverless function cold starts on Vercel.
- Files: `sheets.js` (lines 42–55)
- Impact: Each cold-started lambda makes an extra `spreadsheets.get` call to resolve `sheetId` for row deletion.
- Fix approach: Allow providing explicit `DATA_SHEET_ID` in environment variables if desired, or rely on fast memoization.

## Security Considerations

**Unprotected Public API Endpoints:**
- Risk: The API endpoints (`/api/session/start`, `/api/draw`, `/api/participants/count`) have no authentication, rate limiting, or CSRF protection.
- Files: `server.js` (lines 12–14), `api/draw.js`, `lib/handlers.js`
- Current mitigation: Relies on secrecy of the deployed URL (as noted in `README.md`).
- Recommendations: Add simple PIN or admin passphrase protection (e.g. `X-Admin-Pin` header or session cookie) to prevent unauthorized triggers.

**Sensitive Key Management:**
- Risk: `GOOGLE_APPLICATION_CREDENTIALS` points to a local file (`credentials/service-account.json`). If accidentally committed, it exposes Google Cloud credentials.
- Files: `.gitignore`, `sheets.js`, `credentials/`
- Current mitigation: `credentials/*.json` is ignored in `.gitignore`, and Vercel uses `GOOGLE_SERVICE_ACCOUNT_JSON` env var.
- Recommendations: Ensure `.gitignore` remains intact and verify repo commits with secret scanning.

## Performance Bottlenecks

**Sequential API Latency During Draw Loop:**
- Problem: The draw loop runs each prize sequentially (`for (let i = 0; i < session.length; i++)`). Each draw waits for HTTP POST `/api/draw`, which in turn waits for Google Sheets reads and writes before triggering the slot animation.
- File: `public/app.js` (lines 86–123)
- Measurement: ~1.5s–3.0s per doorprize draw.
- Cause: Synchronous roundtrip to Google Sheets API on every draw.
- Improvement path: Pre-fetch or stream draw results, or run optimistic UI animation while the backend mutation completes in the background.

## Fragile Areas

**Sheet Name and Schema Dependencies:**
- Files: `sheets.js` (lines 3–6, 82–97, 140–157)
- Why fragile: Expects specific sheet layout (Column A contains names, Row 1 is header). If a user adds extra columns, modifies headers, or renames tabs without updating `.env`, queries fail or return empty arrays.
- Safe modification: Add input validation for sheet names and structure checks on startup.

## Missing Critical Features

**Audit Log / Revert Capabilities:**
- Problem: Once a participant is deleted from `DATA` via `deleteDimension`, the deletion is permanent in Google Sheets (unless restored via version history).
- Current workaround: `MENANG` tab logs the winner name and timestamp.
- Implementation complexity: Low (add an archive sheet or status column instead of physical deletion).

**Automated Test Suite:**
- Problem: Zero automated tests in repo.
- Risk: Changes to `sheets.js` or `lib/handlers.js` could break draw logic unnoticed.
- Priority: High.

---

*Concerns audit: 2026-08-19*
*Update as issues are fixed or new ones discovered*
