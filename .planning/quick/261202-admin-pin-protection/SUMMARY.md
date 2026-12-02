---
status: complete
date: 2026-12-02
task: admin-pin-protection
description: Added optional ADMIN_PIN protection across Express, Vercel serverless APIs, and frontend PIN lock modal
---

# Quick Summary: Optional ADMIN_PIN Protection

- Created `lib/auth.js` with timing-safe SHA-256 PIN verification (`ADMIN_PIN` env var), `requirePin()`, `authStatus()`, and `authVerify()`.
- Protected `sessionStart`, `draw`, `redraw`, and `participantsCount` in `lib/handlers.js` when `ADMIN_PIN` is set; exposed `/api/auth/status` and `/api/auth/verify` in `server.js` and `api/auth/*.js`.
- Added `#pin-modal` lock screen in `public/index.html`, `public/style.css`, and `public/app.js` using `sessionStorage` + `x-admin-pin` header via `apiFetch()`.
- Added unit tests in `test/handlers.test.js` (`28/28` passing) and documented `ADMIN_PIN` in `.env.example`.
