---
status: complete
date: 2026-12-02
task: audio-volume-boost
description: Boosted Web Audio API master headroom (1.8x) and per-voice gains with peak-limiter compressor
---

# Quick Summary: Audio Volume Boost

## Accomplishments
- Added `MASTER_GAIN_MAX = 1.8` (+5 dB headroom at 100% slider) in `public/app.js`.
- Retuned `DynamicsCompressor` (`threshold: -4dB`, `knee: 12`, `ratio: 8`, `attack: 0.003`, `release: 0.15`) to act as a clean peak limiter without pumping normal notes.
- Boosted per-voice gains in `playTick()` (`0.24` → `0.38`), `playTada()` (`0.35` → `0.45`), and `playCelebration()` (`bass: 0.18` → `0.32`, `triangle: 0.14` → `0.26`).
- Verified `node --check public/app.js` and `npm test` (25/25 passing).
