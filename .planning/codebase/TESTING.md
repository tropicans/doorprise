</Coding Conventions>
<Testing Patterns>
**Analysis Date:** 2026-12-01

## Test Framework

**Runner:**
- Not detected — no test runner (`jest`, `vitest`, `mocha`, or `node:test` script) is installed or configured in `package.json`.
- Config: None present.

**Assertion Library:**
- Not detected (no `devDependencies` in `package.json`).

**Run Commands:**
```bash
# No test scripts are defined in package.json (only "start": "node server.js")
```

## Test File Organization

**Location:**
- Not applicable — no test files (`*.test.js`, `*.spec.js`) exist in the repository.

**Naming:**
- Not established.

**Structure:**
```
# No test directories exist; source lives in:
server.js
sheets.js
lib/
api/
public/
```

## Test Structure

**Suite Organization:**
- Not established. When adding tests, use Node's built-in test runner (`node --test` with `node:test` and `node:assert/strict`) to avoid adding external dependencies, or introduce a dedicated runner if browser DOM testing is required.

**Patterns:**
- No existing setup, teardown, or assertion patterns exist in the codebase.

## Mocking

**Framework:** Not detected.

**Patterns:**
- Not established. Note that `sheets.js` initializes `SPREADSHEET_ID` check and `google.auth.GoogleAuth` at module load time (`sheets.js:8-24`), which will throw if `SPREADSHEET_ID` is unset in `process.env` when `sheets.js` or `lib/handlers.js` is required without env setup or module mocking.

**What to Mock:**
- `googleapis` (`sheets.spreadsheets.get`, `batchUpdate`, `values.get`, `values.update`, `values.append`) when unit-testing `sheets.js` or `lib/handlers.js`.
- `fetch`, `AudioContext`, `requestAnimationFrame`, and `document.documentElement.requestFullscreen` when testing `public/app.js`.

**What NOT to Mock:**
- Pure utility logic such as `shuffle` in `lib/shuffle.js`.

## Fixtures and Factories

**Test Data:**
- Not detected.

**Location:**
- Not established.

## Coverage

**Requirements:** None enforced.

**View Coverage:**
```bash
# Not configured
```

## Test Types

**Unit Tests:**
- Not implemented. Pure candidates for unit testing: `shuffle()` in `lib/shuffle.js`, `readNameColumn()` / `withRetry()` in `sheets.js`, and handler validation/response shaping in `lib/handlers.js`.

**Integration Tests:**
- Not implemented. Express routes in `server.js` (`/api/session/start`, `/api/draw`, `/api/participants/count`) and Vercel wrappers in `api/` are verified manually against a live Google Sheet.

**E2E Tests:**
- Not used. Browser UI (`public/index.html`, `public/app.js`, `public/style.css`) is verified manually.

## Common Patterns

**Async Testing:**
- Not established. All backend functions (`sheets.js`, `lib/handlers.js`) and frontend draw loops (`loadPrizeList`, `runDraws`, `animateReveal` in `public/app.js`) are `async` or `Promise`-based.

**Error Testing:**
- Not established. Key error paths to cover: missing `SPREADSHEET_ID` at startup (`sheets.js:8-10`), missing `doorprize` body (`400` in `lib/handlers.js:33-35`), empty `PUTAR` or `DATA` sheets (`400` in `lib/handlers.js:15-17, 38-40`), and `withRetry` exhaustion (`sheets.js:29-40`).

---

*Testing analysis: 2026-12-01*
