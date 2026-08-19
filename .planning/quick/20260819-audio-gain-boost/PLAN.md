---
status: in-progress
date: 2026-08-19
task: audio-gain-boost
description: Increase Web Audio API sound effect gain with master bus and compressor
---

# Quick Plan: Boost Audio Gain

## Objective
Increase the volume / gain of all synthesized sound effects (`playTick`, `playTada`, `playCelebration`) to make them clearly audible on auditorium/event speakers while preventing clipping/distortion via DynamicsCompressor.

## Changes
1. `public/app.js`:
   - Initialize a Master Gain and DynamicsCompressor bus on the `AudioContext`.
   - Boost `playTick` volume (~3x-4x increase from 0.06 to 0.22).
   - Boost `playTada` volume (~3x increase from 0.12 to 0.35).
   - Boost `playCelebration` volume (~3x increase from 0.08 to 0.26 per oscillator voice).
