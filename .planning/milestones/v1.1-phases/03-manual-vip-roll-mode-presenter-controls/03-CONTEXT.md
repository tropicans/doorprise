# Phase 3: Manual / VIP Roll Mode & Presenter Controls - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning (autonomous)

<domain>
## Phase Boundary

Enable operators and VIP guests on stage to run dramatic manual-stop draws (`Mulai Putar` -> `Stop!` -> deceleration -> reveal) with a mode toggle (`Otomatis` vs `Manual (VIP)`) and wireless presenter key support (`ArrowRight`, `PageDown`).

</domain>

<decisions>
## Implementation Decisions

### Mode Toggle (VIP-01)
- Add a mode toggle button in `.buttons` (e.g. `#mode-btn`: `Mode: Otomatis` / `Mode: VIP`) that toggles `drawMode` between `"auto"` and `"vip"`.
- Can be toggled before starting a session or between prizes (even when paused or waiting for next VIP prize).
- Visually indicate active VIP mode on the button (e.g. `.btn-vip` accent style).

### Dynamic 1-Button VIP Roll Flow (VIP-02)
- In `Manual (VIP)` mode, draws do NOT auto-loop through all 10 prizes. Instead, the operator/VIP advances one prize at a time:
  1. **Ready for prize `i`** (`vipState = "ready"`): Highlight row `i` (`.active`), status shows `Siap undi (${i+1}/${session.length}): ${prize} — Tekan "Mulai Putar"`. Main button shows `▶ Mulai Putar`.
  2. **Spinning** (`vipState = "spinning"`): Pressing `Mulai Putar` starts an infinite visual spin loop (`startContinuousSpin`) cycling candidate names (from previous decoys / placeholder pool / fetched sample if available) with rhythmic `playTick()`. Main button turns red/prominent `⏹ Stop!` (`.btn-danger` with subtle pulse animation). No Google Sheets API write happens yet!
  3. **Stopping -> Decelerate -> Reveal** (`vipState = "stopping"`): Pressing `Stop!` disables the button briefly, calls `POST /api/draw` while continuing the spin smoothly until the API response returns, then runs a dramatic deceleration (`~1s` across decelerating ticks) landing on `drawData.winner`, plays `playTada()`, adds `.won-burst`, updates `remainingParticipants`, and advances to the next undrawn prize (or finishes session with confetti + `playCelebration()` if all prizes are drawn).
- If the user switches from `auto` to `vip` while `auto` is paused, or vice versa, transitions stay clean without corrupting `session` array.

### Wireless Presenter Key Support (VIP-03)
- Extend `keydown` listener in `public/app.js` to handle `ArrowRight` and `PageDown` in addition to `Space` and `Enter` (ignoring when focus is in `INPUT`/`TEXTAREA` or when `startBtn.disabled`).
- In VIP mode: `Space`, `Enter`, `ArrowRight`, `PageDown` trigger `Mulai Putar` when `vipState === "ready"` and trigger `Stop!` when `vipState === "spinning"`.
- In Auto mode: `ArrowRight` and `PageDown` also trigger start/pause-resume just like `Space`/`Enter`.

</decisions>

<specifics>
## Specific Code Locations
- `public/index.html`: `#mode-btn` in `.buttons`
- `public/style.css`: `.btn-vip`, `.btn-danger` with pulse animation for `⏹ Stop!`
- `public/app.js`: `drawMode` (`auto` | `vip`), `vipState` (`idle` | `ready` | `spinning` | `stopping`), `startVipSpin()`, `stopVipSpin()`, `keydown` handler
</specifics>
