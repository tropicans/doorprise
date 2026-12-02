# Roadmap: Doorprize App

## Milestones

- ✅ **v1.1 Live Event & Multi-Screen Enhancements** - Phases 1-4 (shipped 2026-12-01)
- ✅ **v1.2 UI, Audio & Live UX Polish** - Phases 5-7 (shipped 2026-12-01)
- ✅ **v1.3 Live Event Usability & Stage Clarity** - Phases 8-9 (shipped 2026-12-02)
- ✅ **v1.4 Security Hardening** - Phases 10-11 (shipped 2026-12-02)

## Phases

<details>
<summary>✅ v1.1 Live Event & Multi-Screen Enhancements (Phases 1-4) - SHIPPED 2026-12-01</summary>

- [x] **Phase 1: Google Sheets Status & Atomic Draw Integrity** - Track prize status in `PUTAR` column B and record `MENANG` before deleting `DATA` with `Asia/Jakarta` timestamps (completed 2026-12-01)
- [x] **Phase 2: Multi-Screen Adaptive Layout & Live Participant Status** - Adapt layout across `3:1`, `16:9`/`4:3`, and `3:4`/`9:16` screens with ratio switcher and live remaining participant count (completed 2026-12-01)
- [x] **Phase 3: Manual / VIP Roll Mode & Presenter Controls** - Add `Otomatis` vs `Manual (VIP)` toggle, `Mulai Putar` → `Stop!` continuous spin with dramatic deceleration, and wireless presenter keys (completed 2026-12-01)
- [x] **Phase 4: Live Event Recovery, Redraw & Automated Test Suite** - Persist session in `localStorage`, support per-prize `Undi Ulang`, recover from mid-session errors + UI fixes, and verify core logic with `node --test` (completed 2026-12-01)

</details>

### 🚧 v1.2 UI, Audio & Live UX Polish (In Progress)

**Milestone Goal:** Memperbaiki seluruh temuan audit UI, Audio, aksesibilitas, dan keandalan UX panggung agar aplikasi siap digunakan tanpa hambatan saat acara live.

- [x] **Phase 5: UI, Layout & Visual Hygiene** - Accessible 44px `Undi Ulang` touch targets, full-legibility long winner names, seamless 3:4/mobile layout, honest initial state, and unused asset cleanup (completed 2026-12-01)
- [x] **Phase 6: Audio Synthesizer & Persistence** - Rich balanced `playCelebration()` stage fanfare, volume/mute `localStorage` persistence, and safe `AudioContext.resume()` on `M` shortcut (completed 2026-12-01)
- [x] **Phase 7: Live UX, Modal Confirmation & Keyboard Safety** - Dark inline `.stage` confirmation modal (Fullscreen-safe + `Escape`), `Tab`-safe keyboard handling, HiDPI `confettiCanvas`, and VIP draw loading indicator (completed 2026-12-01)

### 🚧 v1.3 Live Event Usability & Stage Clarity (In Progress)

**Milestone Goal:** Menghilangkan seluruh friksi operasional bagi Operator/MC dan meningkatkan kejelasan visual bagi Audiens saat acara live berlangsung.

- [x] **Phase 8: Operator Flow, Safety & Mobile Controls** - Distinct `"Muat Daftar Hadiah"` initial CTA, unconditional `Reset` confirmation when winners exist, and sticky `.controls` on mobile/narrow viewports (completed 2026-12-02)
- [x] **Phase 9: Stage Clarity, Winner Spotlight & Presenter Focus** - Persistent `.is-latest-winner` highlight, removal of distracting `flicker` animation, and optional "Mode Panggung" (`H`) to hide technical utility controls (completed 2026-12-02)

### 🚧 v1.4 Security Hardening (In Progress)

**Milestone Goal:** Menutup seluruh temuan keamanan Critical, High, dan Medium dari Security Audit tanpa mengubah alur operasional acara live.

- [x] **Phase 10: Dependency Audit, CSPRNG & Input/Error Hardening** - Run `npm audit fix`, switch draw/shuffle RNG to `crypto.randomInt()`, enforce input/body bounds, and sanitize HTTP 500 error responses (completed 2026-12-02)
- [x] **Phase 11: Auth Hardening, Rate Limiting & Security Headers** - Add brute-force rate limiting on `/api/auth/verify`, issue HMAC-signed session tokens, and enforce HTTP Security Headers + disable `X-Powered-By` in `server.js` & `vercel.json` (completed 2026-12-02)

## Phase Details

<details>
<summary>✅ v1.1 Phase Details (Phases 1-4)</summary>

### Phase 1: Google Sheets Status & Atomic Draw Integrity

**Goal**: Prize tracking in `PUTAR` and winner recording in `MENANG`/`DATA` operate automatically and atomically without manual spreadsheet edits
**Depends on**: Nothing (first phase)
**Requirements**: SHEET-01, SHEET-02, SHEET-03
**Success Criteria** (what must be TRUE):

  1. Starting a session (`GET /api/session/start`) loads only `PUTAR` rows whose column B (`Status`) is empty, skipping `SUDAH` and `HOLD` rows while remaining compatible with spreadsheets that have no Status column
  2. Completing a draw (`POST /api/draw`) automatically marks that specific prize row in `PUTAR` as `SUDAH` without altering remaining prizes
  3. Each draw appends the winner to `MENANG` with an `Asia/Jakarta` timestamp before deleting the participant row from `DATA`, and only auto-creates `MENANG` on specific missing-sheet or range errors

**Plans**: 1 plan

### Phase 2: Multi-Screen Adaptive Layout & Live Participant Status

**Goal**: Stage displays adapt cleanly across ultrawide LED, standard projector/TV, and portrait screens while showing live remaining participant counts
**Depends on**: Phase 1
**Requirements**: UI-01, UI-02, UI-03
**Success Criteria** (what must be TRUE):

  1. Opening the app on ultrawide (`3:1`), standard landscape (`16:9` / `4:3`), or portrait (`3:4` / `9:16`) screens renders the full stage without excessive letterboxing, clipped text, or duplicate headers
  2. Operator can switch aspect ratio modes (`auto`, `3:1`, `16:9`, `3:4`) via the UI switcher or URL query parameter to preview or override the stage layout on-site
  3. Status bar displays the current remaining participant count on load/ready state and updates it immediately after each draw completes

**Plans**: 1 plan
**UI hint**: yes

### Phase 3: Manual / VIP Roll Mode & Presenter Controls

**Goal**: Operators and VIP guests can run dramatic manual-stop draws using either on-screen controls or a wireless presenter remote
**Depends on**: Phase 2
**Requirements**: VIP-01, VIP-02, VIP-03
**Success Criteria** (what must be TRUE):

  1. Operator can toggle between `Otomatis` and `Manual (VIP)` draw modes from the control bar before or between prizes in a session
  2. In Manual/VIP mode, clicking `Mulai Putar` spins candidate names continuously until `Stop!` is pressed, then calls `/api/draw` and decelerates dramatically before revealing the winner
  3. Pressing wireless presenter keys (`ArrowRight`, `PageDown`) as well as `Space` or `Enter` triggers Start/Stop actions in both VIP and normal modes

**Plans**: 1 plan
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

**Plans**: 1 plan
**UI hint**: yes

</details>

### Phase 5: UI, Layout & Visual Hygiene

**Goal**: Stage and winner displays render cleanly with accessible 44px touch targets, full legibility for long winner names, seamless 3:4/mobile layout, honest initial state, and clean assets
**Depends on**: Phase 4
**Requirements**: UIX-01, UIX-02, UIX-03
**Success Criteria** (what must be TRUE):

  1. Operator can tap or click `Undi Ulang` with at least a `44px × 44px` hit area, clearly separated from winner text and labeled/tooltipped to indicate the previous winner is disqualified
  2. Long winner names remain readable on stage/projector screens without fatal ellipsis truncation caused by column width or inline action buttons
  3. Portrait (`3:4`) and mobile (`<= 760px`) views render seamlessly without double gaps between panes, `vipPulse` is replaced or documented per motion rules, initial state shows no fake `Doorprize 1..10` placeholders before data loads, and unused `public/background.png` is removed

**Plans**: TBD
**UI hint**: yes

### Phase 6: Audio Synthesizer & Persistence

**Goal**: Stage sound effects deliver rich, balanced celebration audio with persistent volume and mute controls
**Depends on**: Phase 5
**Requirements**: AUD-01, AUD-02
**Success Criteria** (what must be TRUE):

  1. Winning celebration audio (`playCelebration()`) plays a rich stage fanfare with balanced waveform/bass harmony and tuned gain/compressor settings free of audible pumping
  2. Operator can adjust SFX volume and mute state (`Suara: ON/OFF`), both persist across browser reloads via `localStorage`, and pressing `M` safely handles `AudioContext.resume()` without errors

**Plans**: TBD
**UI hint**: yes

### Phase 7: Live UX, Modal Confirmation & Keyboard Safety

**Goal**: Live stage interactions remain safe under Fullscreen, keyboard navigation, HiDPI displays, and VIP network latency
**Depends on**: Phase 6
**Requirements**: UX-01, UX-02
**Success Criteria** (what must be TRUE):

  1. Destructive actions (`Undi Ulang`, `Reset`) prompt through a dark inline confirmation modal inside `.stage` that supports `Escape`, traps keyboard focus, and keeps browser Fullscreen active
  2. Pressing `Space` or `Enter` while another control is focused via `Tab` activates the focused control instead of being intercepted by the global stage shortcut
  3. `confettiCanvas` scales crisply on HiDPI (`devicePixelRatio`) screens, and VIP mode displays a clear waiting/loading indicator while `/api/draw` is in flight

**Plans**: TBD
**UI hint**: yes

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Google Sheets Status & Atomic Draw Integrity | v1.1 | 1/1 | Complete | 2026-12-01 |
| 2. Multi-Screen Adaptive Layout & Live Participant Status | v1.1 | 1/1 | Complete | 2026-12-01 |
| 3. Manual / VIP Roll Mode & Presenter Controls | v1.1 | 1/1 | Complete | 2026-12-01 |
| 4. Live Event Recovery, Redraw & Automated Test Suite | v1.1 | 1/1 | Complete | 2026-12-01 |
| 5. UI, Layout & Visual Hygiene | v1.2 | 0/TBD | Not started | - |
| 6. Audio Synthesizer & Persistence | v1.2 | 0/TBD | Not started | - |
| 7. Live UX, Modal Confirmation & Keyboard Safety | v1.2 | 0/TBD | Not started | - |
