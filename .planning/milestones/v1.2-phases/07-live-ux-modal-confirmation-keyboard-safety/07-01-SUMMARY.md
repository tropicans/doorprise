# Summary 07-01: Live UX, Modal Confirmation & Keyboard Safety

- **UX-01**: Added `#confirm-modal` inside `.stage` (`public/index.html`, `public/style.css`, `public/app.js`) with `openConfirmModal()` supporting `Escape`, backdrop click, focus trapping (`Tab`/`Shift+Tab`), focus restoration, and zero Fullscreen exit; replaced `window.confirm()` in `redrawRow()` and `resetBtn`.
- **UX-02**: Fixed global `keydown` handler so `Space`/`Enter` on focused controls other than `#start-btn` are not intercepted, and stage shortcuts are suppressed while `#confirm-modal` is open; added `devicePixelRatio` HiDPI scaling to `resizeConfettiCanvas()` and `triggerConfetti()`; added `"Menyimpan..."` (`loading` state) indicator in `stopVipSpin()` while awaiting `/api/draw`.
- **Verification**: `node --check public/app.js` and `npm test` passed (25/25 tests).
