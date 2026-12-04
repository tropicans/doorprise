---
quick_id: 261204-fkk
status: complete
completed_at: 2026-12-04T11:13:15+07:00
---

# Quick Task 261204-fkk Summary

- Added immediate visual deceleration (`110ms` vs `55ms`) in `spinTick()` while `vipState === "stopping"` during `/api/draw`.
- Parameterized `animateReveal(cell, decoys, finalName, spinIndex, options)` and configured VIP `stopVipSpin()` to use `{ totalTicks: 8, startDelay: 70, delayStep: 18 }` (~1.06s instead of ~2.16s).
- Added unit test in `test/vipRecapAndNoParticipantBadge.test.js`; `npm test` passed.
