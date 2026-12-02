# Summary 11-01: Auth Hardening, Rate Limiting & Security Headers

- **SEC-04**: Added per-IP sliding-window rate limiter on `POST /api/auth/verify` in `lib/auth.js` (max 5 failed attempts / 60s, returns HTTP 429 with `retryAfterSeconds`).
- **SEC-05**: Added HMAC-SHA256 signed session tokens (`issueSessionToken()`, `verifySessionToken()`, 12h TTL) in `lib/auth.js` and updated `public/app.js` to store/send `x-admin-token` in `sessionStorage` instead of plaintext PIN.
- **SEC-06**: Disabled `X-Powered-By` in `server.js` and added HTTP Security Headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) in both `server.js` and `vercel.json`.
- **Verification**: `node --check public/app.js` and `npm test` passed (30/30 tests).
