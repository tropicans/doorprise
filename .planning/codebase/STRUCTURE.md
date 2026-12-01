</Architecture>
<Codebase Structure>
**Analysis Date:** 2026-12-01

## Directory Layout

```
doorprize-app/
├── api/                     # Vercel serverless function entry points
│   ├── participants/
│   │   └── count.js         # GET /api/participants/count adapter
│   ├── session/
│   │   └── start.js         # GET /api/session/start adapter
│   └── draw.js              # POST /api/draw adapter
├── credentials/             # Local Google service account key directory
│   ├── .gitkeep             # Preserves directory in git
│   └── service-account.json # Local GCP credentials (gitignored)
├── lib/                     # Shared backend business logic
│   ├── handlers.js          # Express/Vercel HTTP route handlers
│   └── shuffle.js           # Fisher-Yates array shuffle utility
├── public/                  # Static frontend served at /
│   ├── app.js               # Client state machine, SFX, confetti, DOM updates
│   ├── background.png       # Stage background artwork
│   ├── index.html           # Dual-pane stage HTML shell
│   └── style.css            # 2304x768 container-query layout & animations
├── .env                     # Local environment variables (gitignored)
├── .env.example             # Environment variable template
├── .gitignore               # Ignores node_modules, .env, credentials/*.json, .vercel
├── package.json             # Dependencies & npm start script
├── package-lock.json        # Locked npm dependency tree
├── README.md                # Setup, usage, and Vercel deployment guide
├── server.js                # Local Express server entry point
├── sheets.js                # Google Sheets API v4 client & data gateway
└── vercel.json              # Vercel static output & region config
```

## Directory Purposes

**`api/`:**
- Purpose: Provides file-based routing entry points for Vercel Serverless Functions.
- Contains: Thin CommonJS modules that re-export handler functions from `lib/handlers.js`.
- Key files: `api/session/start.js`, `api/draw.js`, `api/participants/count.js`.

**`lib/`:**
- Purpose: Holds shared backend domain logic consumed by both `server.js` and `api/**/*.js`.
- Contains: HTTP request handlers and pure utility helpers.
- Key files: `lib/handlers.js`, `lib/shuffle.js`.

**`public/`:**
- Purpose: Contains all client-side static assets served directly by Express (`server.js`) and Vercel (`vercel.json` `outputDirectory`).
- Contains: Vanilla HTML, CSS, JavaScript, and background image asset.
- Key files: `public/index.html`, `public/style.css`, `public/app.js`, `public/background.png`.

**`credentials/`:**
- Purpose: Stores the local Google Cloud service account JSON key for development.
- Contains: `.gitkeep` (tracked) and `service-account.json` (gitignored).
- Key files: `credentials/.gitkeep`.

## Key File Locations

**Entry Points:**
- `server.js`: Local development/production Express server (`npm start`).
- `api/session/start.js`: Vercel serverless endpoint for `GET /api/session/start`.
- `api/draw.js`: Vercel serverless endpoint for `POST /api/draw`.
- `api/participants/count.js`: Vercel serverless endpoint for `GET /api/participants/count`.
- `public/index.html`: Browser UI entry point.

**Configuration:**
- `package.json`: Project metadata, CommonJS module mode, `start` script, and runtime dependencies (`dotenv`, `express`, `googleapis`).
- `vercel.json`: Sets `framework: null`, `outputDirectory: "public"`, and `regions: ["sin1"]`.
- `.env.example`: Documents `SPREADSHEET_ID`, `GOOGLE_APPLICATION_CREDENTIALS`, `PORT`, `PUTAR_SHEET_NAME`, `DATA_SHEET_NAME`, `MENANG_SHEET_NAME`, and `PRIZES_PER_SESSION`.

**Core Logic:**
- `lib/handlers.js`: Implements `sessionStart`, `draw`, and `participantsCount`.
- `lib/shuffle.js`: Implements `shuffle(arr)`.
- `sheets.js`: Implements Google Sheets auth, retry wrapper, and CRUD operations (`getPutarPrizes`, `getDataParticipants`, `deleteDataRow`, `appendWinner`).
- `public/app.js`: Implements presenter UI state machine, `/api/*` fetching, slot-machine reveal animation, Web Audio SFX, and Canvas confetti.

**Testing:**
- Not detected — no test runner, test directory, or `*.test.*` / `*.spec.*` files exist in the repository.

## Naming Conventions

**Files:**
- Backend modules and API routes: lowercase `kebab-case` or single-word `.js` (`server.js`, `sheets.js`, `handlers.js`, `shuffle.js`, `start.js`, `draw.js`, `count.js`).
- Frontend assets: standard lowercase (`index.html`, `style.css`, `app.js`, `background.png`).

**Directories:**
- Lowercase single-word names (`api/`, `credentials/`, `lib/`, `public/`), with `api/` subdirectories matching URL path segments (`api/session/`, `api/participants/`).

## Where to Add New Code

**New API Endpoint:**
- Handler logic: Add exported `(req, res)` async function in `lib/handlers.js`.
- Local route: Register `app.<method>("/api/...", handlers.<name>)` in `server.js`.
- Vercel route: Add matching file under `api/<path>.js` re-exporting `handlers.<name>`.

**New Backend Utility / Integration:**
- Pure helpers: Add module in `lib/` (e.g., `lib/<name>.js`) using CommonJS `module.exports`.
- Google Sheets operations: Add exported function in `sheets.js` wrapped in `withRetry()`.

**New UI Feature / Presenter Control:**
- Markup: Add elements inside `.stage` or `.controls` in `public/index.html`.
- Styling: Add rules using `--canvas-*` / `cqw` / `cqh` units in `public/style.css`.
- Behavior & shortcuts: Add logic and keyboard bindings in `public/app.js`.

## Special Directories

**`credentials/`:**
- Purpose: Holds local Google service account JSON key referenced by `GOOGLE_APPLICATION_CREDENTIALS`.
- Generated: No (manually downloaded from Google Cloud Console).
- Committed: `.gitkeep` is committed; `credentials/*.json` is excluded via `.gitignore`.

**`.planning/`:**
- Purpose: GSD planning and codebase analysis artifacts (including `.planning/quick/` task records and `.planning/codebase/`).
- Generated: Yes (created by GSD workflows).
- Committed: Tracked in project workspace.

---

*Structure analysis: 2026-12-01*
