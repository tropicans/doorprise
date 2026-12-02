# Quick Plan: Boost Audio Volume & Stage Headroom

## Problem
`playCelebration()` voice gains (`0.14`) and `masterGain` max (`1.0`) are too quiet for live stage/venue speakers, especially with sine/triangle waveforms that have lower perceived loudness.

## Tasks
1. Add `MASTER_GAIN_MAX = 1.8` in `public/app.js` so 100% on `#volume-slider` delivers +5 dB stage headroom.
2. Tune `DynamicsCompressor` (`threshold: -4`, `knee: 12`, `ratio: 8`, `attack: 0.003`, `release: 0.15`) as a clean peak limiter without pumping.
3. Boost per-voice gains in `playTick()` (`0.38`), `playTada()` (`0.45`), and `playCelebration()` (`bass: 0.32`, `triangle: 0.26`).
4. Verify with `node --check public/app.js` and `npm test`.
