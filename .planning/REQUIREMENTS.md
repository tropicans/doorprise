# Requirements: Doorprize App

**Defined:** 2026-12-02
**Core Value:** Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## v1.4 Requirements

Requirements for Milestone v1.4 (Security Hardening: Critical to Medium). Each maps to roadmap phases.

### Dependency, RNG & Input Hardening

- [x] **SEC-01**: Kerentanan dependensi produksi (`proxy-addr`, `body-parser`, `qs`) diperbaiki melalui `npm audit fix` tanpa breaking changes
- [x] **SEC-02**: Seluruh pengundian pemenang dan pengacakan decoy/hadiah di `lib/handlers.js` dan `lib/shuffle.js` menggunakan CSPRNG `crypto.randomInt()`
- [x] **SEC-03**: Input API (`doorprize`, `previousWinner`) dibatasi panjangnya (`<= 200` karakter), payload Express JSON dibatasi `16kb`, dan error HTTP 500 mengembalikan pesan generik tanpa membocorkan detail internal ke client

### Auth Hardening, Rate Limiting & Security Headers

- [x] **SEC-04**: Endpoint `POST /api/auth/verify` dilindungi rate limiter per IP (maksimal 5 percobaan gagal per menit dengan lockout sementara) untuk mencegah brute-force `ADMIN_PIN`
- [x] **SEC-05**: Verifikasi `ADMIN_PIN` menerbitkan HMAC-signed session token (berlaku 12 jam) sehingga browser tidak menyimpan atau mengirim PIN mentah di setiap request
- [x] **SEC-06**: `server.js` dan `vercel.json` menerapkan HTTP Security Headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) dan menonaktifkan header `X-Powered-By`

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SEC-01 | Phase 10 | Complete |
| SEC-02 | Phase 10 | Complete |
| SEC-03 | Phase 10 | Complete |
| SEC-04 | Phase 11 | Complete |
| SEC-05 | Phase 11 | Complete |
| SEC-06 | Phase 11 | Complete |

**Coverage:**

- v1.4 requirements: 6 total
- Mapped to phases: 6
- Unmapped: 0

---
*Requirements defined: 2026-12-02*
*Last updated: 2026-12-02 after Milestone v1.4 initialization*
