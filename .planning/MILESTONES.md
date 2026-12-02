# Milestones

## v1.4 Security Hardening (Shipped: 2026-12-02)

**Phases completed:** 2 phases (Phases 10–11), 2 plans

**Key accomplishments:**

- Patched Critical (`proxy-addr`) and High (`body-parser`) dependency advisories via `npm audit fix`, switched draw/shuffle RNG to `crypto.randomInt()`, bounded API inputs (`<= 200` chars) & JSON body (`16kb`), and sanitized HTTP 500 responses.
- Added per-IP brute-force rate limiting on `POST /api/auth/verify`, replaced plaintext PIN storage in browser with 12h HMAC-signed session tokens, and configured strict HTTP Security Headers + disabled `X-Powered-By` in `server.js` and `vercel.json`.

---

## v1.3 Live Event Usability & Stage Clarity (Shipped: 2026-12-02)

**Phases completed:** 2 phases (Phases 8–9), 2 plans

**Key accomplishments:**

- Distinct `"Muat Daftar Hadiah"` initial CTA, completed-session `Reset` confirmation guard, and sticky `.controls` on mobile/narrow screens.
- Persistent `.is-latest-winner` highlight on the newest winner, removal of distracting `flicker` opacity animation on LED/projectors, and "Mode Panggung" (`H`) toggle to hide technical utility controls.

---

## v1.2 UI, Audio & Live UX Polish (Shipped: 2026-12-01)

**Phases completed:** 3 phases (Phases 5–7), 3 plans

**Key accomplishments:**

- Accessible `44px × 44px` `Undi Ulang` touch targets, full-legibility multi-line long winner names, seamless `3:4`/mobile single-column pane layout, static `.btn-danger` ring, honest initial idle state, and removal of unused `public/background.png`.
- Upgraded `playCelebration()` with layered sine bass + triangle fanfare, tuned `DynamicsCompressor` to prevent pumping, persistent mute & volume slider in `localStorage`, and safe `AudioContext.resume()` on `M` shortcut.
- Dark inline `.stage` confirmation modal replacing `window.confirm()` (Fullscreen-safe, `Escape`, focus trap), `Tab`-safe `Space`/`Enter` keyboard handling, HiDPI `confettiCanvas`, and VIP `"Menyimpan..."` loading state.

---

## v1.1 Live Event & Multi-Screen Enhancements (Shipped: 2026-12-01)

**Phases completed:** 4 phases, 4 plans, 9 tasks

**Key accomplishments:**

- Automatic PUTAR column B status filtering/marking (`SUDAH`) and sequential atomic draw writes (`MENANG` -> `DATA` -> `PUTAR`) with `Asia/Jakarta` timestamps and scoped `MENANG` sheet auto-creation.
- Adaptive 3:1 / 16:9 / 3:4 stage layout with operator ratio switcher (`?ratio=` + `localStorage`) and live remaining participant count badge (`#participant-count`)
- Added `Mode: Otomatis` / `Mode: VIP` toggle, continuous `Mulai Putar` -> `Stop!` VIP spin with ~1s deceleration and deferred `/api/draw`, and wireless presenter keys (`ArrowRight`, `PageDown`, `Space`, `Enter`).
- 1. [Rule 1 - Bug] Handler mock delegation in `test/handlers.test.js`

---
