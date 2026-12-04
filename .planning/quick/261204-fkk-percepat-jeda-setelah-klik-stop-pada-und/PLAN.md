---
phase: quick
plan: 261204-fkk
type: execute
wave: 1
depends_on: []
files_modified:
  - public/app.js
  - test/vipRecapAndNoParticipantBadge.test.js
autonomous: true
---

<objective>
Reduce the delay after clicking Stop in VIP mode by slowing spin immediately during API call and cutting VIP reveal animation from 16 ticks (~2.2s) to 8 ticks (~1.06s).
</objective>
