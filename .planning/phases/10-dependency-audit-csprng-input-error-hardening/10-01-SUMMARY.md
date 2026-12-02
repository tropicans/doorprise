# Summary 10-01: Dependency Audit, CSPRNG & Input/Error Hardening

- **SEC-01**: Ran `npm audit fix`, eliminating Critical (`proxy-addr`) and High (`body-parser`) vulnerabilities in `package-lock.json` (remaining 6 moderate advisories are upstream `express@4` `qs` and `googleapis` `uuid`).
- **SEC-02**: Replaced `Math.random()` with `crypto.randomInt()` in `lib/shuffle.js` and `lib/handlers.js` (`draw`, `redraw`).
- **SEC-03**: Enforced `MAX_INPUT_LENGTH = 200` on `doorprize` / `previousWinner`, set `express.json({ limit: "16kb" })` in `server.js`, and replaced raw `err.message` in HTTP 500 responses with generic Indonesian messages.
- **Verification**: `npm test` passed (30/30 tests).
