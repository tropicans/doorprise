# External Integrations

**Analysis Date:** 2026-08-19

## APIs & External Services

**Google Sheets API:**
- Google Sheets API v4 - Primary data source for prizes (`PUTAR`), participants (`DATA`), and recorded winners (`MENANG`)
  - SDK/Client: `googleapis` npm package v140.0.1 (`sheets.js`)
  - Auth: Google Service Account OAuth2 with scope `https://www.googleapis.com/auth/spreadsheets`
  - Auth Implementation: Dual-mode authentication via `google.auth.GoogleAuth`:
    - Local: Key file path from `GOOGLE_APPLICATION_CREDENTIALS` (e.g. `./credentials/service-account.json`)
    - Cloud/Vercel: Raw JSON parsed from `GOOGLE_SERVICE_ACCOUNT_JSON`
  - Operations used:
    - `spreadsheets.get`: Spreadsheet metadata and sheetId mappings
    - `spreadsheets.batchUpdate`: Dynamically adding `MENANG` sheet and deleting participant rows via `deleteDimension`
    - `spreadsheets.values.get`: Reading column A names from `PUTAR` and `DATA`
    - `spreadsheets.values.update`: Setting headers on newly created `MENANG` sheet
    - `spreadsheets.values.append`: Appending winning records (`Doorprize`, `Nama Pemenang`, `Waktu`)
  - Connection Resiliency: Custom exponential/retry helper `withRetry()` wrapping API calls to handle transient socket hang-ups / `ECONNRESET` on cold connections

## Data Storage

**Databases / Spreadsheets:**
- Google Sheets (Cloud Spreadsheet) - Central database
  - Connection: `SPREADSHEET_ID` environment variable
  - Tabs / Sheets used:
    - `PUTAR`: Pool of doorprizes (read-only per draw, default name configurable via `PUTAR_SHEET_NAME`)
    - `DATA`: Pool of participants (read & deleted on win, default name configurable via `DATA_SHEET_NAME`)
    - `MENANG`: Log of winners with timestamp (created on-demand if missing, default name configurable via `MENANG_SHEET_NAME`)

**File Storage:**
- Static assets stored locally in `public/` (e.g., `public/background.png`, `public/style.css`, `public/app.js`)

**Caching:**
- In-memory `sheetIdCache` in `sheets.js` for mapping sheet titles to integer `sheetId`s during runtime

## Authentication & Identity

**Auth Provider:**
- No end-user authentication or authorization implemented. The UI and API endpoints are public and open to anyone who can reach the host URL.
- Backend-to-Google authentication: Service Account credentials (`GOOGLE_APPLICATION_CREDENTIALS` or `GOOGLE_SERVICE_ACCOUNT_JSON`).

## Monitoring & Observability

**Error Tracking:**
- None configured (Errors logged to stderr via `console.error` in `lib/handlers.js`)

**Analytics:**
- None

**Logs:**
- Standard output/error: Express console output (`server.js`) or Vercel Function execution logs

## CI/CD & Deployment

**Hosting:**
- Vercel: Serverless deployment via `vercel.json` (deployed to `sin1` region with static directory `public`)
- Self-hosted / Local: Node.js server via `node server.js`

**CI Pipeline:**
- None configured in repository (relies on Vercel Git integration upon pushing to `main`)

## Environment Configuration

**Development:**
- Required env vars:
  - `SPREADSHEET_ID`: Google Spreadsheet ID
  - `GOOGLE_APPLICATION_CREDENTIALS`: Path to service account JSON (e.g. `./credentials/service-account.json`)
- Optional env vars:
  - `PORT`: Local server port (default: 3000)
  - `PUTAR_SHEET_NAME`: Sheet name for doorprizes (default: "PUTAR")
  - `DATA_SHEET_NAME`: Sheet name for participants (default: "DATA")
  - `MENANG_SHEET_NAME`: Sheet name for winners (default: "MENANG")
  - `PRIZES_PER_SESSION`: Number of doorprizes drawn per session (default: 10)

**Production (Vercel):**
- Required env vars:
  - `SPREADSHEET_ID`: Google Spreadsheet ID
  - `GOOGLE_SERVICE_ACCOUNT_JSON`: Complete raw JSON content of the service account key
- Optional env vars:
  - `PUTAR_SHEET_NAME`, `DATA_SHEET_NAME`, `MENANG_SHEET_NAME`, `PRIZES_PER_SESSION`

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None

---

*Integration audit: 2026-08-19*
*Update when adding/removing external services*
