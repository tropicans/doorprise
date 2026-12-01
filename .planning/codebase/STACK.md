# Technology Stack

**Analysis Date:** 2026-12-01

## Languages

**Primary:**
- JavaScript (CommonJS / ES2020+) - Backend server (`server.js`), serverless functions (`api/`), shared handlers (`lib/`), Google Sheets client (`sheets.js`), and browser frontend (`public/app.js`)

**Secondary:**
- HTML5 - Single-page UI markup (`public/index.html`)
- CSS3 - Layout, responsive/projector styling, and slot-machine/confetti visual styling (`public/style.css`)

## Runtime

**Environment:**
- Node.js `v26.12.1` (local environment; CommonJS module system specified via `"type": "commonjs"` in `package.json`)
- Web Browser (vanilla DOM, Canvas API for confetti, Web Audio API / browser Fullscreen API in `public/app.js`)

**Package Manager:**
- npm `11.20.0`
- Lockfile: `package-lock.json` (present)

## Frameworks

**Core:**
- Express `^4.19.2` (`package.json`) - Local HTTP server and static file serving in `server.js`
- Vanilla JS / HTML / CSS (`public/`) - Zero-framework browser frontend (no bundler, no React/Vue/Vite)

**Testing:**
- Not detected (no test runner or test files in repository)

**Build/Dev:**
- None (no build step; `"framework": null` in `vercel.json`, static assets served directly from `public/`)

## Key Dependencies

**Critical:**
- `googleapis` `^140.0.1` (`package.json`) - Official Google APIs Node.js client used in `sheets.js` to authenticate via Service Account and read/write Google Sheets API v4
- `express` `^4.19.2` (`package.json`) - Powers local development/self-hosted HTTP server in `server.js` (`GET /api/session/start`, `POST /api/draw`, `GET /api/participants/count`, and static `public/` hosting)
- `dotenv` `^16.4.5` (`package.json`) - Loads `.env` environment variables at startup in `server.js`

**Infrastructure:**
- Vercel Serverless Functions (`api/session/start.js`, `api/draw.js`, `api/participants/count.js`) - Thin wrappers exporting handler functions from `lib/handlers.js` for serverless deployment configured via `vercel.json`

## Configuration

**Environment:**
- `.env` file present (loaded by `dotenv` in `server.js`; template documented in `.env.example`, excluded from git via `.gitignore`)
- Key configs required:
  - `SPREADSHEET_ID` - Target Google Spreadsheet ID (required; `sheets.js` throws if missing)
  - `GOOGLE_APPLICATION_CREDENTIALS` - Path to service account JSON key file for local dev (e.g. `./credentials/service-account.json`)
  - `GOOGLE_SERVICE_ACCOUNT_JSON` - Raw JSON string of service account credentials for serverless/Vercel deployment where disk key files are absent (`sheets.js`)
  - `PORT` - Local Express server port (defaults to `3000` in `server.js`)
  - `PUTAR_SHEET_NAME` - Prize list sheet tab name (defaults to `PUTAR` in `sheets.js`)
  - `DATA_SHEET_NAME` - Participant list sheet tab name (defaults to `DATA` in `sheets.js`)
  - `MENANG_SHEET_NAME` - Winner log sheet tab name (defaults to `MENANG` in `sheets.js`)
  - `PRIZES_PER_SESSION` - Number of prizes drawn per session (defaults to `10` in `lib/handlers.js`)

**Build:**
- `package.json` - Defines `"main": "server.js"`, `"type": "commonjs"`, and `"start": "node server.js"`
- `vercel.json` - Configures Vercel deployment with `"framework": null`, `"outputDirectory": "public"`, and `"regions": ["sin1"]` (Singapore)

## Platform Requirements

**Development:**
- Node.js runtime + npm
- `.env` configured with `SPREADSHEET_ID` and a Google Cloud Service Account JSON key placed in `credentials/` (folder present; `credentials/*.json` is gitignored via `.gitignore`)
- Start locally with `npm start` (`node server.js`)

**Production:**
- Vercel (configured via `vercel.json` in region `sin1`, serving `public/` statically and `api/*.js` as Node.js serverless functions)
- Can also run as a standalone Node.js/Express process via `npm start` (`server.js`)

---

*Stack analysis: 2026-12-01*
