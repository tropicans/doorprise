# Technical Concerns & Considerations

**Analysis Date:** 2026-08-19

## Technical Debt & Architecture Concerns

### 1. Google Sheets Concurrency & Race Conditions
- **Issue:** Google Sheets is used as an OLTP transactional store. When multiple draws occur or if multiple users access the app concurrently, reading row numbers and deleting dimensions by row index (`deleteDimension` in `deleteDataRow`) can encounter race conditions if row indices shift between read and delete operations.
- **Current Mitigation:** The application is architected for a single stage operator running sequentially with a 300ms pause between draws.
- **Recommendation:** If multi-operator or high-frequency draws are needed in the future, consider a transactional database (e.g. SQLite, PostgreSQL/Supabase) with Google Sheets acting as an import/export sync target.

### 2. Google API Quotas & Rate Limits
- **Issue:** Google Sheets API has per-minute and per-user read/write quotas (typically 60 requests per minute per user).
- **Current Mitigation:** `withRetry` helper catches connection reset errors, and row deletion/winner appending are batched using `Promise.all` during each draw.
- **Recommendation:** Keep batch sizes modest and avoid rapid automated bursts exceeding 60 operations/minute.

### 3. Missing Automated Test Suite
- **Issue:** There are no automated unit or integration tests in `package.json`. Refactoring relies exclusively on manual stage testing with live Google credentials.
- **Recommendation:** Introduce a lightweight test runner (e.g. Vitest/Jest) to unit test `lib/shuffle.js` and controller logic in `lib/handlers.js` with mocked Google Sheets API responses.

## Security & Secrets Management

### 1. Service Account Private Keys
- **Concern:** Private keys in `credentials/service-account.json` or `.env` must never be checked into version control.
- **Status:** `.gitignore` properly includes `.env` and `credentials/`. On Vercel, the key is passed securely via `GOOGLE_SERVICE_ACCOUNT_JSON` environment variable.
- **Recommendation:** Ensure all team members copy `.env.example` to `.env` without checking in personal service accounts.

### 2. Public Unauthenticated Endpoints
- **Concern:** The API endpoints (`/api/session/start`, `/api/draw`, `/api/participants/count`) do not require authentication or API tokens. Any client on the local network or web can trigger a draw if the URL is exposed.
- **Current Context:** Designed for localized event presentation or internal event WiFi.
- **Recommendation:** If deploying to a public internet URL, add a secret header/token or basic auth gate so audience members cannot trigger draws.

## Fragile & Sensitive Areas

### 1. Sheet Header & Name Assumptions
- `readNameColumn` in `sheets.js` assumes participant and prize names are strictly located in column A starting from row 2 (`A2:A100000`). If a spreadsheet administrator reorders columns or adds leading metadata rows in `PUTAR` or `DATA`, draws will fail or read empty values.
- **Rule:** Maintain Column A as the single column for name entries in both `PUTAR` and `DATA`.

### 2. Web Audio Autoplay Policies
- Browsers require user interaction before playing audio through `AudioContext`.
- **Handling:** `getAudioContext()` is called inside user click handlers (`startBtn`, `soundBtn`) and auto-resumes suspended contexts to prevent silent failures on modern browsers.

---

*Concerns analysis: 2026-08-19*
*Update after addressing or discovering major concerns*
