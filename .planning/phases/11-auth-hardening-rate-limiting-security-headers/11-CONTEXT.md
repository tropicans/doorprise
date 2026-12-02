# Phase 11: Auth Hardening, Rate Limiting & Security Headers - Context

**Gathered:** 2026-12-02
**Status:** Ready for planning
**Mode:** Autonomous

<domain>
## Phase Boundary

Implement `SEC-04`, `SEC-05`, and `SEC-06`: add brute-force rate limiting on `POST /api/auth/verify`, replace plaintext PIN storage in browser with HMAC-signed session tokens, and enforce HTTP Security Headers + disable `X-Powered-By` in `server.js` and `vercel.json`.
</domain>
