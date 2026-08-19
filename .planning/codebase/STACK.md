# Technology Stack

**Analysis Date:** 2026-08-19

## Languages

**Primary:**
- JavaScript (Node.js CommonJS & Browser ES6+) - All backend logic, server handlers, Google Sheets API integration, and frontend UI logic

**Secondary:**
- HTML5 / CSS3 - Frontend presentation and styling (`public/index.html`, `public/style.css`)
- JSON - Configuration manifests (`package.json`, `vercel.json`)

## Runtime

**Environment:**
- Node.js (v18.x / v20.x LTS recommended)
- Browser environment for frontend (`public/app.js`) supporting standard DOM APIs, Web Audio API, Canvas 2D API, Fetch API, Fullscreen API, and Promises

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Express 4.19.2 - Web server and local HTTP routing (`server.js`)
- Vercel Serverless Functions - Cloud runtime for serverless deployments (`api/draw.js`, `api/session/start.js`, `api/participants/count.js`)
- Vanilla DOM / CSS - Frontend user interface without frontend frameworks (`public/app.js`, `public/style.css`)

**Testing:**
- None configured (No test framework or test runner present in `package.json`)

**Build/Dev:**
- None (Direct execution of vanilla JavaScript and static assets; no compiler, bundler, or transpiler required)

## Key Dependencies

**Critical:**
- `googleapis` (^140.0.1) - Google Sheets API v4 integration and Service Account authentication (`sheets.js`)
- `express` (^4.19.2) - Local development web server and static asset serving (`server.js`)
- `dotenv` (^16.4.5) - Loading environment variables from `.env` in local development (`server.js`)

**Infrastructure:**
- Node.js built-in modules: `path` (`server.js`), standard HTTP primitives

## Configuration

**Environment:**
- Local: `.env` file (loaded via `dotenv`)
- Production (Vercel): Environment variables configured in Vercel project dashboard
- Example template: `.env.example` defining `SPREADSHEET_ID`, `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `PORT`, `PUTAR_SHEET_NAME`, `DATA_SHEET_NAME`, `MENANG_SHEET_NAME`, and `PRIZES_PER_SESSION`

**Build:**
- `vercel.json` - Vercel deployment configuration specifying `framework: null`, `outputDirectory: "public"`, and region `sin1`

## Platform Requirements

**Development:**
- Cross-platform: Windows, macOS, Linux with Node.js installed
- Google Cloud Project with Google Sheets API enabled and Service Account key (`credentials/service-account.json` or `GOOGLE_SERVICE_ACCOUNT_JSON`)

**Production:**
- Vercel Serverless Platform (using `api/` serverless functions and `public/` static hosting)
- Node.js Server host (Docker, VPS, or PaaS running `npm start`)

---

*Stack analysis: 2026-08-19*
*Update after major dependency changes*
