# External Integrations

**Analysis Date:** 2026-12-01

## APIs & External Services

**Productivity / Spreadsheet Backend:**
- Google Sheets API v4 - Serves as the sole data store for prize lists (`PUTAR`), active participant pool (`DATA`), and winner audit log (`MENANG`) (`sheets.js`)
  - SDK/Client: `googleapis` `^140.0.1` (`google.sheets({ version: "v4", auth })` in `sheets.js`)
  - Auth: Service Account OAuth2 scope `https://www.googleapis.com/auth/spreadsheets`, configured via `GOOGLE_APPLICATION_CREDENTIALS` (file path) or `GOOGLE_SERVICE_ACCOUNT_JSON` (inline JSON env var)
  - Operations used in `sheets.js`:
    - `spreadsheets.get` - Fetches spreadsheet metadata and caches sheet title-to-`sheetId` mappings (`getSheetIdMap`)
    - `spreadsheets.values.get` - Reads column A (`A2:A100000`) from `PUTAR` and `DATA` sheets (`readNameColumn`)
    - `spreadsheets.batchUpdate` - Creates the `MENANG` sheet (`addSheet`) if missing (`ensureMenangSheetExists`), and deletes winner rows (`deleteDimension`) from `DATA` so participants cannot win twice (`deleteDataRow`)
    - `spreadsheets.values.update` - Writes header row `["Doorprize", "Nama Pemenang", "Waktu"]` to `MENANG!A1:C1` when auto-creating the sheet
    - `spreadsheets.values.append` - Appends `[doorprizeName, winnerName, timestamp]` (`id-ID` locale string) to `MENANG!A:C` (`appendWinner`)
  - Resilience: Custom `withRetry` wrapper in `sheets.js` retries transient connection errors (`ECONNRESET`, socket hang up) up to 2 times with a 400ms delay

**Frontend External Services:**
- None (no external CDNs, font APIs, analytics, or third-party scripts in `public/index.html`, `public/style.css`, or `public/app.js`)

## Data Storage

**Databases:**
- Google Sheets (used as primary database; no SQL/NoSQL database)
  - Connection: `SPREADSHEET_ID` env var (`sheets.js`)
  - Client: `googleapis` v4 client (`sheets.js`)

**File Storage:**
- Local filesystem only for static assets (`public/background.png`) and optional local Service Account key (`credentials/*.json`)

**Caching:**
- In-memory module-level cache `sheetIdCache` in `sheets.js` storing `{ [sheetTitle]: sheetId }` for the lifetime of the Node.js process / warm serverless instance

## Authentication & Identity

**Auth Provider:**
- Google Cloud Service Account (`google.auth.GoogleAuth` in `sheets.js`) for server-to-Google-Sheets API authentication
  - Implementation: Dual-mode credential loading in `sheets.js` — reads `GOOGLE_SERVICE_ACCOUNT_JSON` (parsed JSON) in serverless environments or `GOOGLE_APPLICATION_CREDENTIALS` (key file path) locally
- End-user / UI authentication: None (publicly accessible endpoints and UI without login/PIN, as noted in `README.md`)

## Monitoring & Observability

**Error Tracking:**
- None (no Sentry, Datadog, or external APM)

**Logs:**
- Standard `console.log` (`server.js`) and `console.error` (`lib/handlers.js`)

## CI/CD & Deployment

**Hosting:**
- Vercel (`vercel.json` configured with `"framework": null`, `"outputDirectory": "public"`, `"regions": ["sin1"]`, and serverless endpoints under `api/`)
- Local/self-hosted Node.js Express server supported via `server.js`

**CI Pipeline:**
- None in repository (GitHub-to-Vercel automatic deployment documented in `README.md`)

## Environment Configuration

**Required env vars:**
- `SPREADSHEET_ID` - Google Spreadsheet ID (required; `sheets.js` throws on startup if unset)
- `GOOGLE_APPLICATION_CREDENTIALS` - Path to local service account JSON key (local dev)
- `GOOGLE_SERVICE_ACCOUNT_JSON` - Stringified service account JSON key (Vercel/serverless)
- Optional overrides: `PORT`, `PUTAR_SHEET_NAME`, `DATA_SHEET_NAME`, `MENANG_SHEET_NAME`, `PRIZES_PER_SESSION` (`.env.example`, `sheets.js`, `lib/handlers.js`)

**Secrets location:**
- Local development: `.env` file and `credentials/*.json` (both excluded from git in `.gitignore`)
- Production (Vercel): Environment variables configured in Vercel project settings (`SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`)

## Webhooks & Callbacks

**Incoming:**
- None (only internal frontend-to-backend REST endpoints: `GET /api/session/start`, `POST /api/draw`, `GET /api/participants/count`)

**Outgoing:**
- None

---

*Integration audit: 2026-12-01*
