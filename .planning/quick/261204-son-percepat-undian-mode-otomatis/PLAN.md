---
phase: quick
plan: 261204-son
type: execute
wave: 1
depends_on: []
files_modified:
  - public/app.js
autonomous: true
---

<objective>
Speed up Auto mode draw loop by reducing `animateReveal` per-item animation from 16 ticks (~2.16s) to 6 ticks (~0.39s) and `PAUSE_BETWEEN_DRAWS_MS` from 300ms to 100ms.
</objective>
