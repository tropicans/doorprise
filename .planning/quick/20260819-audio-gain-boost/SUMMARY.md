---
status: complete
date: 2026-08-19
task: audio-gain-boost
description: Increased Web Audio API gain and added DynamicsCompressor bus to prevent distortion
---

# Quick Summary: Boost Audio Gain

## Accomplishments
- Added Web Audio API `DynamicsCompressorNode` and `masterGain` audio routing bus to prevent audio clipping or crackling at loud levels.
- Raised `playTick()` amplitude from `0.06` to `0.24` (~4x boost).
- Raised `playTada()` amplitude from `0.12` to `0.35` (~3x boost).
- Raised `playCelebration()` chord amplitude from `0.08` to `0.25` (~3x boost).

## Files Modified
- `public/app.js`
