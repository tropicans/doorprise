# External Integrations

**Analysis Date:** 2026-08-19

## External APIs & Services

### Google Sheets API v4
- **Provider:** Google Cloud Platform (`googleapis` npm package v140.0.1)
- **Implementation:** `sheets.js`
- **Authentication:** Google Service Account (OAuth 2.0 / JWT)
  - Local Dev: Service Account JSON file specified via `GOOGLE_APPLICATION_CREDENTIALS` (e.g. `credentials/service-account.json`)
  - Serverless / Vercel: Stringified JSON credentials passed via `GOOGLE_SERVICE_ACCOUNT_JSON`
  - Scopes: `https://www.googleapis.com/auth/spreadsheets` (Read/Write access)
- **Operations:**
  - `spreadsheets.get`: Retrieves sheet metadata and sheetId mapping (`getSheetIdMap`)
  - `spreadsheets.values.get`: Reads prize items and participant rows from column A (`readNameColumn`)
  - `spreadsheets.values.append`: Inserts winner records into the `MENANG` sheet (`appendWinner`)
  - `spreadsheets.batchUpdate` (deleteDimension): Atomically deletes winner row from `DATA` sheet (`deleteDataRow`)
  - `spreadsheets.batchUpdate` (addSheet): Automatically creates `MENANG` sheet if missing (`ensureMenangSheetExists`)
  - `spreadsheets.values.update`: Writes headers `["Doorprize", "Nama Pemenang", "Waktu"]` on `MENANG` sheet creation
- **Resilience:** Wrapped in `withRetry` helper (up to 2 retries with 400ms delay) to gracefully handle idle connection drops (`ECONNRESET`, socket hang up).

## Data Stores & Sheets Schema

The application uses Google Sheets as its primary database. The spreadsheet ID is configured via `SPREADSHEET_ID`.

### 1. Sheet `PUTAR` (Configurable via `PUTAR_SHEET_NAME`, default: "PUTAR")
- **Purpose:** Master catalog of doorprizes available to draw.
- **Format:**
  - Row 1: Header (e.g. "Doorprize")
  - Column A (Rows 2+): Prize names (e.g. "Sepeda Lipat", "Smart TV 43 Inch", "Voucher Belanja").
- **Access:** Read-only (`getPutarPrizes`).

### 2. Sheet `DATA` (Configurable via `DATA_SHEET_NAME`, default: "DATA")
- **Purpose:** Active pool of participants eligible to win.
- **Format:**
  - Row 1: Header (e.g. "Nama Peserta")
  - Column A (Rows 2+): Participant names (e.g. "Budi Santoso", "Siti Rahma").
- **Access:** Read & Delete (`getDataParticipants`, `deleteDataRow`). When a winner is drawn, their row is deleted via `deleteDimension` (shifting subsequent rows up to prevent empty gaps).

### 3. Sheet `MENANG` (Configurable via `MENANG_SHEET_NAME`, default: "MENANG")
- **Purpose:** Audit log and record of winners.
- **Format:**
  - Row 1: `["Doorprize", "Nama Pemenang", "Waktu"]`
  - Columns:
    - Col A: Prize name
    - Col B: Winner name
    - Col C: Timestamp (Indonesian locale format `DD/MM/YYYY, HH.mm.ss` via `toLocaleString("id-ID")`)
- **Access:** Append-only (`appendWinner`). Automatically created with headers on first draw if it does not exist.

## Webhooks & Events
- None configured. Communication is synchronous HTTP pull/push via client-to-server REST endpoints (`/api/session/start`, `/api/draw`, `/api/participants/count`).

## Authentication & Authorization
- **App User Auth:** Public / Open access within the hosting network (no user login or session tokens required for frontend users; intended for event stage operator / kiosk screen).
- **Backend-to-Google Auth:** Google Cloud Service Account with spreadsheet editor permissions.

---

*Integrations analysis: 2026-08-19*
*Update after changing external integrations or schemas*
