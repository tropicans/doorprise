---
status: in-progress
date: 2026-08-19
task: canvas-2304x768
description: Configure and calibrate canvas layout for exact 2304x768 resolution
---

# Quick Plan: Canvas 2304x768 Calibration

## Objective
Calibrate canvas layout, aspect ratio, and typography for native 2304x768 px videotron resolution, supporting full-screen fit, fluid scaling, and operator keyboard shortcuts.

## Changes
1. `public/style.css`: Set exact 2304:768 aspect ratio container tokens, fluid padding & typography scaling tuned for 2304x768.
2. `public/app.js`: Add keyboard event shortcuts (`Space`/`Enter` for Start/Draw, `F` for Fullscreen).
3. Verification: Verify responsive scaling across viewport dimensions.
