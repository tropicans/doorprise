---
status: in-progress
date: 2026-08-19
task: pause-button
description: Add pause and resume button with keyboard shortcut during draw loop
---

# Quick Plan: Pause / Resume Button

## Objective
Add a Pause/Resume feature with UI button and keyboard shortcut (`P` / `Space`) so the presenter/operator can pause between draws during a session and resume seamlessly.

## Changes
1. `public/index.html`: Add `#pause-btn` to controls bar.
2. `public/style.css`: Add styles for pause button and paused highlight state.
3. `public/app.js`: Implement `isPaused` state, pause check in `runDraws` loop, toggle handler, and `P` / `Space` shortcut support.
