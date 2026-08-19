# Codebase Structure

**Analysis Date:** 2026-08-19

## Directory Layout

```
doorprize-app/
├── .agents/                        # Agent workflows and skills
├── .planning/                      # Project state, plans, and codebase documentation
│   ├── codebase/                   # Codebase intelligence & maps (7 standard docs)
│   │   ├── ARCHITECTURE.md
│   │   ├── CONCERNS.md
│   │   ├── CONVENTIONS.md
│   │   ├── INTEGRATIONS.md
│   │   ├── STACK.md
│   │   ├── STRUCTURE.md
│   │   └── TESTING.md
│   └── quick/                      # Fast-track execution logs and plans
├── api/                            # Vercel Serverless Function entry points
│   ├── participants/
│   │   └── count.js                # GET /api/participants/count -> handlers.participantsCount
│   ├── session/
│   │   └── start.js                # GET /api/session/start -> handlers.sessionStart
│   └── draw.js                     # POST /api/draw -> handlers.draw
├── credentials/                    # Local credentials (ignored in git)
│   └── service-account.json        # Google Cloud Service Account private key
├── lib/                            # Reusable application modules & controllers
│   ├── handlers.js                 # Unified HTTP route handler logic
│   └── shuffle.js                  # Fisher-Yates array shuffling utility
├── public/                         # Static frontend web assets
│   ├── app.js                      # Main frontend UI logic, audio synthesis, animations
│   ├── background.png              # Stage backdrop graphic
│   ├── index.html                  # Main presentation HTML markup (dual panes, controls)
│   └── style.css                   # Custom presentation styling, grid, typography, animations
├── .env.example                    # Environment variable template
├── .gitignore                      # Git ignore patterns (node_modules, .env, credentials)
├── package.json                    # Project metadata, dependencies, start script
├── package-lock.json               # NPM dependency lockfile
├── README.md                       # Setup and deployment documentation
├── server.js                       # Express application server for local / Node execution
├── sheets.js                       # Google Sheets API client and data access layer
└── vercel.json                     # Vercel deployment configuration
```

## Directory & Component Breakdown

### Root Directory
- **`server.js`:** Express server bootstrapping static middleware and routing endpoints to `lib/handlers.js`.
- **`sheets.js`:** Encapsulated Google Sheets v4 API operations, retry wrappers, and schema setup.
- **`package.json`:** Node project definition specifying `"type": "commonjs"` and dependencies.
- **`vercel.json`:** Vercel deployment descriptor specifying `outputDirectory: "public"`.
- **`.env.example`:** Documentation of all required and optional environment variables.

### `lib/` (Application Core)
- **`lib/handlers.js`:** Platform-agnostic request handlers for `/api/session/start`, `/api/draw`, and `/api/participants/count`.
- **`lib/shuffle.js`:** Deterministic Fisher-Yates shuffle implementation.

### `api/` (Serverless Wrappers)
- Minimal delegators exporting handlers from `lib/handlers.js` mapped to Vercel's file-based routing convention.

### `public/` (Frontend Presentation)
- **`public/index.html`:** Dual-pane layout structure (`left-pane`, `right-pane`), stage canvas, and action controls (Mulai, Jeda, Layar Penuh, Suara).
- **`public/app.js`:** Frontend event handling, state machine, audio synthesizer, slot-machine reveal, and canvas particle confetti.
- **`public/style.css`:** Custom responsive CSS designed for high-resolution projection screens (16:9 / 2304x768 stage target) with glow effects, neon highlights, and keyframe animations.
- **`public/background.png`:** Visual stage backdrop image.

## Key Locations & File Placement Rules

| Type | Directory | Rule |
| :--- | :--- | :--- |
| **New API Endpoints** | `lib/handlers.js` + `api/<route>.js` + `server.js` | Write logic in `lib/handlers.js`, register in `server.js` for Express and add entry in `api/` for Vercel. |
| **Shared Helpers** | `lib/` | Pure JavaScript modules with standard CommonJS exports. |
| **Google Sheets Queries** | `sheets.js` | All Google API communication must go through `sheets.js` with `withRetry` protection. |
| **Frontend UI / Styles** | `public/` | Direct vanilla JS, HTML, and CSS assets served without a build step. |
| **Private Keys & Config** | `credentials/` or `.env` | Never commit files in `credentials/` or `.env` to Git. |

## Naming Conventions

- **JavaScript Files:** lowercase with hyphens or camelCase (`server.js`, `sheets.js`, `lib/handlers.js`, `lib/shuffle.js`).
- **CSS Classes:** lowercase kebab-case (`.stage`, `.pane`, `.prize-table`, `.winner-name`, `.won-burst`, `.btn-primary`).
- **DOM Element IDs:** lowercase kebab-case (`#start-btn`, `#pause-btn`, `#sound-btn`, `#fullscreen-btn`, `#confetti-canvas`).
- **Environment Variables:** UPPERCASE_SNAKE_CASE (`SPREADSHEET_ID`, `PUTAR_SHEET_NAME`, `GOOGLE_SERVICE_ACCOUNT_JSON`).

---

*Structure analysis: 2026-08-19*
*Update after directory reorganizations*
