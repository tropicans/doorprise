# Doorprize App

## What This Is

Aplikasi web mesin undian doorprize dengan Google Sheets sebagai sumber data (`PUTAR`, `DATA`, `MENANG`) dan antarmuka panggung berbasis browser. Digunakan untuk acara live (seperti acara pensiunan, gathering perusahaan, atau event organisasi) dengan dukungan proyektor, TV, maupun LED panggung.

## Core Value

Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## Current Milestone: v1.4 Security Hardening

**Goal:** Menutup seluruh temuan keamanan Critical, High, dan Medium dari Security Audit tanpa mengubah alur operasional acara live.

**Target features:**
- Menutup kerentanan dependensi (`npm audit fix`: `proxy-addr`, `body-parser`, `qs`)
- Mengganti RNG undian (`Math.random()`) ke CSPRNG (`crypto.randomInt()`) di `lib/handlers.js` & `lib/shuffle.js`
- Validasi batas panjang input (`<= 200` char), payload limit `16kb`, dan error message generik pada HTTP 500
- Rate limiting brute-force protection pada `POST /api/auth/verify`
- HMAC-signed session token menggantikan penyimpanan PIN mentah di `sessionStorage`
- HTTP Security Headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) & `app.disable("x-powered-by")` di `server.js` dan `vercel.json`

## Requirements

### Validated

- ✓ Pengambilan daftar hadiah per sesi dari sheet `PUTAR` — existing v1.0
- ✓ Pengundian pemenang acak dari sheet `DATA`, penghapusan baris pemenang, dan pencatatan ke sheet `MENANG` — existing v1.0
- ✓ Animasi slot-machine, Web Audio API SFX (tick, tada, celebration), confetti canvas, tombol jeda (`P`), mute (`M`), dan fullscreen (`F`) — existing v1.0
- ✓ **SHEET-01..03**: Tracking status kolom B di `PUTAR`, update `SUDAH` per draw, dan urutan tulis atomik `MENANG` -> `DATA` -> `PUTAR` (`Asia/Jakarta`) — v1.1
- ✓ **UI-01..03**: Layout adaptif `3:1` / `16:9` / `3:4`, switcher rasio (`auto`, `3:1`, `16:9`, `3:4`), dan counter peserta tersisa live — v1.1
- ✓ **VIP-01..03**: Mode undian `Otomatis` vs `Manual (VIP)`, `Mulai Putar` -> `Stop!`, dan shortcut wireless presenter (`ArrowRight`, `PageDown`, `Space`, `Enter`) — v1.1
- ✓ **REL-01..03 & TEST-01**: Persistensi sesi `localStorage`, tombol `Undi Ulang` (Redraw), pemulihan error mid-session, dan unit test `node --test` — v1.1
- ✓ **UIX-01..03, AUD-01..02, UX-01..02**: Touch target 44px, multi-line winner names, seamless layout, audio fanfare + volume persistence, modal konfirmasi Fullscreen-safe, HiDPI confetti, dan Tab-safe keys — v1.2
- ✓ **UXR-01..06**: Distinct `"Muat Daftar Hadiah"` CTA, completed-session Reset guard, sticky mobile controls, `.is-latest-winner` spotlight, no `flicker`, dan Mode Panggung (`H`) — v1.3

### Active

- [ ] **SEC-01**: Menutup kerentanan dependensi Critical/High/Moderate via `npm audit fix`
- [ ] **SEC-02**: Menggunakan CSPRNG `crypto.randomInt()` untuk seluruh pengundian dan pengacakan di `lib/handlers.js` dan `lib/shuffle.js`
- [ ] **SEC-03**: Membatasi panjang input API (`<= 200` char), batas JSON body (`16kb`), dan mengembalikan error generik pada HTTP 500 tanpa membocorkan stack/detail internal
- [ ] **SEC-04**: Menerapkan rate limiting pada `POST /api/auth/verify` untuk mencegah brute-force `ADMIN_PIN`
- [ ] **SEC-05**: Menerbitkan HMAC-signed session token saat verifikasi PIN berhasil sehingga browser tidak menyimpan/mengirim PIN mentah berulang kali
- [ ] **SEC-06**: Menambahkan HTTP Security Headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) dan menonaktifkan `X-Powered-By` di `server.js` dan `vercel.json`

### Out of Scope

- Migrasi database ke SQL/PostgreSQL — Google Sheets tetap dipertahankan agar panitia non-teknis dapat mengelola data peserta dan hadiah secara langsung
- Sistem login/multi-tenant kompleks — aplikasi cukup dijalankan sebagai single-operator event tool (opsional PIN proteksi bisa ditambahkan kemudian)

## Context

- Stack: Node.js, Express (`server.js`), Vercel serverless wrappers (`api/*.js`), `googleapis` v4 (`sheets.js`), Vanilla JS/CSS (`public/`).
- Deployment mendukung lokal (`npm start`), Docker, dan Vercel (`vercel.json`, region `sin1`).
- Analisis codebase sebelumnya terdokumentasi di `.planning/codebase/`.

## Constraints

- **Compatibility**: Harus tetap berjalan baik di Express lokal maupun Vercel serverless (`api/*.js`).
- **Zero Build Step**: Frontend tetap menggunakan Vanilla HTML/CSS/JS di `public/` tanpa bundler agar mudah di-deploy dan diedit.
- **Backward Compatibility**: Spreadsheet lama yang belum memiliki kolom `Status` di `PUTAR` harus tetap bisa dibaca (seluruh baris kosong di kolom B dianggap siap diundi).
- **Post-Fix Container Rebuild**: Selalu jalankan `docker compose up -d --build` setelah melakukan fixing/perubahan kode aplikasi.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Kolom B `Status` di `PUTAR` (kosong = siap, `SUDAH` = selesai, `HOLD` = ditahan) | Menghindari cut-paste manual saat acara live dan menjaga audit trail | — Pending |
| Update status `PUTAR` per item saat `draw`, bukan sekaligus di `sessionStart` | Mencegah hadiah sisa hangus jika sesi berhenti di tengah jalan | — Pending |
| Mode VIP memanggil `/api/draw` saat tombol `STOP!` ditekan | Menjamin data Google Sheets tidak berubah sebelum pejabat benar-benar menekan Stop | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-01 after starting Milestone v1.2*
