---
phase: quick
plan: 261204-dbs
type: execute
wave: 1
depends_on: []
files_modified:
  - public/index.html
  - public/app.js
  - test/vipRecapAndNoParticipantBadge.test.js
autonomous: true
---

<objective>
Remove the participant count badge (`Peserta: ...`) from the stage header and add a manual `Lihat Rekap VIP` / `Kembali ke Spotlight` toggle button (`#vip-recap-btn`, shortcut `V`) once a VIP session finishes.
</objective>

<tasks>
1. Remove `#participant-count` / `.stage-meta` from `public/index.html` and remove its DOM update from `public/app.js` while keeping background participant count fetching for `decoyPoolCache`.
2. Add `#vip-recap-btn` to `.buttons-utility` in `public/index.html` and implement `updateVipRecapButtonUI()`, `toggleVipRecap()`, `vipRecapActive` persistence, and `V` keyboard shortcut in `public/app.js`.
3. Add unit tests in `test/vipRecapAndNoParticipantBadge.test.js` and run `npm test`.
</tasks>
