# Codebase Structure

**Analysis Date:** 2026-08-19

## Directory Layout

```
doorprize-app/
├── api/                        # Vercel Serverless Function entry points
│   ├── participants/
│   │   └── count.js            # GET /api/participants/count serverless handler
│   ├── session/
│   │   └── start.js            # GET /api/session/start serverless handler
│   └── draw.js                 # POST /api/draw serverless handler
├── credentials/                # Local Google Cloud service account keys (gitignored)
│   └── .gitkeep                # Git tracking placeholder for credentials directory
├── lib/                        # Shared business logic and utility helpers
│   ├── handlers.js             # HTTP request handlers used by both Express and Vercel
│   └── shuffle.js              # Fisher-Yates array shuffling algorithm
├── public/                     # Static frontend client assets
│   ├── app.js                  # Frontend client application logic and animation
│   ├── background.png          # Stage background and decorative graphics
│   ├── index.html              # Main HTML user interface
│   └── style.css               # Stage styling, responsive typography, and animations
├── .agents/                    # GSD workflows, templates, and agent resources
├── .planning/                  # Project planning and codebase documentation
│   └── codebase/               # Codebase mapping documents
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore definitions (secrets, node_modules)
├── package.json                # Project dependencies and script manifest
├── package-lock.json           # Exact dependency lockfile
├── README.md                   # Setup guide, Google Cloud instructions, and usage docs
├── server.js                   # Local Express server entry point
├── sheets.js                   # Google Sheets API v4 integration and data layer
└── vercel.json                 # Vercel deployment configuration
```

## Directory Purposes

**api/**
- Purpose: Vercel serverless function entry routes matching the `/api/*` path
- Contains: Single-export CommonJS modules wrapping `lib/handlers.js`
- Key files: `api/draw.js`, `api/session/start.js`, `api/participants/count.js`
- Subdirectories: `participants/`, `session/`

**credentials/**
- Purpose: Local storage for Google Service Account JSON keys
- Contains: `.gitkeep` (actual `.json` keys are gitignored)
- Key files: `credentials/service-account.json` (user-created)

**lib/**
- Purpose: Core application business logic and utilities shared across runtimes
- Contains: CommonJS modules
- Key files:
  - `lib/handlers.js`: Endpoint controller handlers (`sessionStart`, `draw`, `participantsCount`)
  - `lib/shuffle.js`: Fisher-Yates randomization utility

**public/**
- Purpose: Static web client assets served by Express (`server.js`) or Vercel static hosting
- Contains: HTML, CSS, JavaScript, and image assets
- Key files:
  - `public/index.html`: Web layout and stage container
  - `public/app.js`: Draw flow state machine, DOM rendering, and slot machine animation
  - `public/style.css`: Stage CSS, responsive grid, and flicker animations
  - `public/background.png`: Background image asset

**.planning/codebase/**
- Purpose: GSD codebase intelligence and structural documentation
- Contains: Markdown reference documents (`STACK.md`, `ARCHITECTURE.md`, `STRUCTURE.md`, `CONVENTIONS.md`, `TESTING.md`, `INTEGRATIONS.md`, `CONCERNS.md`)

## Key File Locations

**Entry Points:**
- `server.js` - Local Express server startup (`npm start`)
- `api/draw.js`, `api/session/start.js`, `api/participants/count.js` - Vercel serverless endpoints
- `public/index.html` - Web client browser entry point

**Configuration:**
- `package.json` - Node.js project manifest & scripts
- `vercel.json` - Vercel output directory and region configuration
- `.env.example` - Environment variable specifications
- `.gitignore` - Git ignore rules

**Core Logic:**
- `sheets.js` - Google Sheets API client, connection retry logic, sheet creation, row deletion, and record appending
- `lib/handlers.js` - Request handlers for session initialization and random winner draws
- `lib/shuffle.js` - Array randomization helper

**Frontend Client:**
- `public/app.js` - Client event handling, API communication, table row rendering, and reveal animation
- `public/style.css` - Visual styling and responsive design
- `public/index.html` - HTML markup

**Documentation:**
- `README.md` - Complete project setup, Google Cloud credentials guide, and operational instructions

## Naming Conventions

**Files:**
- kebab-case.js / kebab-case.json: Configuration and credentials (`service-account.json`, `package-lock.json`)
- camelCase.js / lowercase.js: Backend source files (`server.js`, `sheets.js`, `handlers.js`, `shuffle.js`, `draw.js`, `start.js`, `count.js`)
- UPPERCASE.md: Project root documentation (`README.md`) and planning files

**Directories:**
- kebab-case: Top-level feature/planning folders (`doorprize-app`, `codebase`)
- lowercase: Source and asset directories (`api`, `credentials`, `lib`, `public`, `session`, `participants`)

## Where to Add New Code

**New API Endpoint:**
- Handler implementation: Add new handler function in `lib/handlers.js`
- Local Express route: Register route in `server.js` (e.g. `app.get("/api/...", handlers.newHandler)`)
- Vercel Serverless route: Create matching file path under `api/...js` and export the handler

**New Sheets Operation:**
- Implementation: Add exported async function in `sheets.js` using `withRetry()`
- Consumption: Import and call in `lib/handlers.js`

**New Frontend Feature / UI Control:**
- Markup: Add buttons/containers in `public/index.html`
- Styling: Add CSS classes/variables in `public/style.css`
- Behavior: Add event listeners and state management in `public/app.js`

**Utilities:**
- Shared backend helpers: Create module in `lib/` (e.g., `lib/validator.js`)

## Special Directories

**credentials/**
- Purpose: Stores sensitive Google Cloud Service Account JSON keys
- Source: Downloaded from Google Cloud Console by operator
- Committed: No (specifically excluded in `.gitignore` except `.gitkeep`)

**.planning/**
- Purpose: GSD workflow planning, milestone tracking, and codebase documentation
- Source: Generated by GSD tooling
- Committed: Yes

---

*Structure analysis: 2026-08-19*
*Update when directory structure changes*
