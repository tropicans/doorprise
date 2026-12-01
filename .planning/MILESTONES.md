# Milestones

## v1.1 Live Event & Multi-Screen Enhancements (Shipped: 2026-12-01)

**Phases completed:** 4 phases, 4 plans, 9 tasks

**Key accomplishments:**

- Automatic PUTAR column B status filtering/marking (`SUDAH`) and sequential atomic draw writes (`MENANG` -> `DATA` -> `PUTAR`) with `Asia/Jakarta` timestamps and scoped `MENANG` sheet auto-creation.
- Adaptive 3:1 / 16:9 / 3:4 stage layout with operator ratio switcher (`?ratio=` + `localStorage`) and live remaining participant count badge (`#participant-count`)
- Added `Mode: Otomatis` / `Mode: VIP` toggle, continuous `Mulai Putar` -> `Stop!` VIP spin with ~1s deceleration and deferred `/api/draw`, and wireless presenter keys (`ArrowRight`, `PageDown`, `Space`, `Enter`).
- 1. [Rule 1 - Bug] Handler mock delegation in `test/handlers.test.js`

---
