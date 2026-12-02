# Quick Plan: Optional ADMIN_PIN Protection

## Tasks
1. Create `lib/auth.js` with `isPinEnabled()`, `verifyPinValue()`, `requirePin()`, `authStatus()`, and `authVerify()`.
2. Enforce `requirePin(req, res)` in `lib/handlers.js` (`sessionStart`, `draw`, `redraw`, `participantsCount`).
3. Expose `/api/auth/status` and `/api/auth/verify` in `server.js` and `api/auth/*.js`.
4. Add dark `#pin-modal` lock screen and `apiFetch()` (`x-admin-pin` + `sessionStorage`) in `public/index.html`, `public/style.css`, and `public/app.js`.
5. Document `ADMIN_PIN` in `.env.example`, add unit tests in `test/handlers.test.js`, run `npm test`, and rebuild Docker container.
