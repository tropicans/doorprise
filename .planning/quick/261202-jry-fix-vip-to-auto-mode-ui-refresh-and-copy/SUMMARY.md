---
id: 261202-jry
slug: fix-vip-to-auto-mode-ui-refresh-and-copy
status: complete
date: 2026-12-02
---

# Quick Task: Fix VIP-to-Auto UI Refresh & Copy Winner NIK to MENANG Sheet

## Changes
1. **`public/app.js`**:
   - Fixed `modeBtn` click handler so switching from VIP mode back to Automatic mode (`drawMode = "auto"`) always resets `vipState = "idle"` and `vipActiveIndex = -1`, loads the automatic prize list when `sessionMode !== drawMode`, and re-renders the stage/columns in all fallback paths.
   - Added plain-object fallback for `Headers` in `apiFetch()`.
2. **`sheets.js` & `lib/handlers.js`**:
   - Updated `MENANG` sheet schema to 5 columns: `Doorprize | Nama Pemenang | NIK | Waktu | Status` (`A1:E1`).
   - Updated `appendWinner(doorprizeName, winnerName, winnerNik = "")` to write `[doorprizeName, winnerName, winnerNik || "", timestamp]` to `MENANG!A:D`.
   - Updated `disqualifyWinnerInMenang` to read `A2:E100000` and write `Status` / `DISKUALIFIKASI` in column `E`.
   - Updated `draw` and `redraw` in `lib/handlers.js` to pass `winner.nik || ""` to `appendWinner`.
3. **Tests**:
   - Added `test/vipToAutoAndMenangNik.test.js` reproducing both bugs.
   - Updated `test/sheets.test.js` for the 5-column `MENANG` layout.
   - Verified `npm test`: 54/54 passing.
