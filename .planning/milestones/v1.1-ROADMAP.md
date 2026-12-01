# Roadmap: Doorprize App

## v1.1 — Live Event & Multi-Screen Enhancements

**Goal:** Membuat aplikasi Doorprize siap untuk acara live multi-sesi tanpa intervensi manual di Google Sheet, mendukung berbagai rasio layar, dan memiliki kontrol undian VIP.

## Phases

- [x] **Phase 1: Google Sheets Status & Atomic Draw Integrity** - Track prize status in `PUTAR` column B and record `MENANG` before deleting `DATA` with `Asia/Jakarta` timestamps (completed 2026-12-01)
- [x] **Phase 2: Multi-Screen Adaptive Layout & Live Participant Status** - Adapt layout across `3:1`, `16:9`/`4:3`, and `3:4`/`9:16` screens with ratio switcher and live remaining participant count (completed 2026-12-01)
- [x] **Phase 3: Manual / VIP Roll Mode & Presenter Controls** - Add `Otomatis` vs `Manual (VIP)` toggle, `Mulai Putar` → `Stop!` continuous spin with dramatic deceleration, and wireless presenter keys (completed 2026-12-01)
- [x] **Phase 4: Live Event Recovery, Redraw & Automated Test Suite** - Persist session in `localStorage`, support per-prize `Undi Ulang`, recover from mid-session errors + UI fixes, and verify core logic with `node --test` (completed 2026-12-01)

## Phase Details

### Phase 1: Google Sheets Status & Atomic Draw Integrity

**Goal**: Prize tracking in `PUTAR` and winner recording in `MENANG`/`DATA` operate automatically and atomically without manual spreadsheet edits
**Depends on**: Nothing (first phase)
**Requirements**: SHEET-01, SHEET-02, SHEET-03
**Success Criteria** (what must be TRUE):

  1. Starting a session (`GET /api/session/start`) loads only `PUTAR` rows whose column B (`Status`) is empty, skipping `SUDAH` and `HOLD` rows while remaining compatible with spreadsheets that have no Status column
  2. Completing a draw (`POST /api/draw`) automatically marks that specific prize row in `PUTAR` as `SUDAH` without altering remaining prizes
  3. Each draw appends the winner to `MENANG` with an `Asia/Jakarta` timestamp before deleting the participant row from `DATA`, and only auto-creates `MENANG` on specific missing-sheet or range errors

**Plans**: TBD

### Phase 2: Multi-Screen Adaptive Layout & Live Participant Status

**Goal**: Stage displays adapt cleanly across ultrawide LED, standard projector/TV, and portrait screens while showing live remaining participant counts
**Depends on**: Phase 1
**Requirements**: UI-01, UI-02, UI-03
**Success Criteria** (what must be TRUE):

  1. Opening the app on ultrawide (`3:1`), standard landscape (`16:9` / `4:3`), or portrait (`3:4` / `9:16`) screens renders the full stage without excessive letterboxing, clipped text, or duplicate headers
  2. Operator can switch aspect ratio modes (`auto`, `3:1`, `16:9`, `3:4`) via the UI switcher or URL query parameter to preview or override the stage layout on-site
  3. Status bar displays the current remaining participant count on load/ready state and updates it immediately after each draw completes

**Plans**: TBD
**UI hint**: yes

### Phase 3: Manual / VIP Roll Mode & Presenter Controls

**Goal**: Operators and VIP guests can run dramatic manual-stop draws using either on-screen controls or a wireless presenter remote
**Depends on**: Phase 2
**Requirements**: VIP-01, VIP-02, VIP-03
**Success Criteria** (what must be TRUE):

  1. Operator can toggle between `Otomatis` and `Manual (VIP)` draw modes from the control bar before or between prizes in a session
  2. In Manual/VIP mode, clicking `Mulai Putar` spins candidate names continuously until `Stop!` is pressed, then calls `/api/draw` and decelerates dramatically before revealing the winner
  3. Pressing wireless presenter keys (`ArrowRight`, `PageDown`) as well as `Space` or `Enter` triggers Start/Stop actions in both VIP and normal modes

**Plans**: TBD
**UI hint**: yes

### Phase 4: Live Event Recovery, Redraw & Automated Test Suite

**Goal**: Live sessions survive browser refreshes, mid-session API errors, and absent winners cleanly, backed by automated `node --test` verification
**Depends on**: Phase 3
**Requirements**: REL-01, REL-02, REL-03, TEST-01
**Success Criteria** (what must be TRUE):

  1. Refreshing the browser mid-session automatically restores session, phase, and draw mode from `localStorage`, and the operator can clear it anytime with the Reset / Sesi Baru button
  2. Operator can click `Undi Ulang` on any drawn prize row to mark the absent winner as disqualified in `MENANG` and draw a replacement winner
  3. When a draw fails mid-session, the session pauses on the failed item for retry without losing already-drawn prizes, and fullscreen label sync, 1-participant decoy fallback, and confetti resize all behave cleanly
  4. Running `node --test` executes unit and integration tests covering `lib/shuffle.js`, `lib/handlers.js`, and mocked `sheets.js` flows with all assertions passing

**Plans**: TBD
**UI hint**: yes

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Google Sheets Status & Atomic Draw Integrity | 1/1 | Complete    | 2026-12-01 |
| 2. Multi-Screen Adaptive Layout & Live Participant Status | 1/1 | Complete    | 2026-12-01 |
| 3. Manual / VIP Roll Mode & Presenter Controls | 1/1 | Complete    | 2026-12-01 |
| 4. Live Event Recovery, Redraw & Automated Test Suite | 1/1 | Complete    | 2026-12-01 |
