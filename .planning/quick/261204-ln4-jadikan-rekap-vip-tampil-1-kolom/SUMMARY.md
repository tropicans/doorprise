---
quick_id: 261204-ln4
status: complete
completed_at: 2026-12-04T15:35:30+07:00
---

# Quick Task 261204-ln4 Summary

- Updated `renderRows()` in `public/app.js` to toggle `is-single-col` on `#columns-wrap` and append all rows to `#prize-body-left` when `drawMode === "vip"`.
- Added `.columns-wrap.is-single-col` styling in `public/style.css` (centered single column up to `980px`, `.right-pane` hidden, scrollable `.left-pane`).
- Updated `test/vipRecapAndNoParticipantBadge.test.js`; `npm test` passed (59/59).
