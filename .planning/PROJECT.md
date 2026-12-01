# Doorprize App

## What This Is

Aplikasi web mesin undian doorprize dengan Google Sheets sebagai sumber data (`PUTAR`, `DATA`, `MENANG`) dan antarmuka panggung berbasis browser. Digunakan untuk acara live (seperti acara pensiunan, gathering perusahaan, atau event organisasi) dengan dukungan proyektor, TV, maupun LED panggung.

## Core Value

Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## Current Milestone: v1.1 Live Event & Multi-Screen Enhancements

**Goal:** Membuat aplikasi Doorprize siap untuk acara live multi-sesi tanpa intervensi manual di Google Sheet, mendukung berbagai rasio layar, dan memiliki kontrol undian VIP.

**Target features:**
- Tracking status hadiah di Google Sheet `PUTAR` (kolom B `Status`, update otomatis per draw, dukung status `HOLD`)
- Layout adaptif multi-rasio (`3:1` LED panggung, `16:9` proyektor/TV, `3:4` portrait) + opsi override rasio
- Mode undian Manual / VIP (`Mulai Putar` → `Stop!` dengan perlambatan dramatis + dukungan wireless presenter)
- Keandalan & pemulihan live event (`localStorage` session persistence, sisa peserta di UI, tombol Undi Ulang/Redraw, perbaikan atomic write & timezone, serta unit test)

## Requirements

### Validated

- ✓ Pengambilan daftar hadiah per sesi dari sheet `PUTAR` — existing v1.0
- ✓ Pengundian pemenang acak dari sheet `DATA`, penghapusan baris pemenang, dan pencatatan ke sheet `MENANG` — existing v1.0
- ✓ Animasi slot-machine, Web Audio API SFX (tick, tada, celebration), confetti canvas, tombol jeda (`P`), mute (`M`), dan fullscreen (`F`) — existing v1.0

### Active

- [ ] **SHEET-01**: Sheet `PUTAR` mendukung kolom B (`Status`); hanya baris berstatus kosong yang diikutkan undian
- [ ] **SHEET-02**: Status hadiah di sheet `PUTAR` otomatis diperbarui menjadi `SUDAH` per item saat `POST /api/draw` berhasil
- [ ] **SHEET-03**: Urutan tulis `POST /api/draw` mencatat ke `MENANG` lebih dulu sebelum menghapus baris `DATA`, dengan cek error spesifik di `appendWinner` dan timezone `Asia/Jakarta`
- [ ] **UI-01**: Layout otomatis beradaptasi pada rasio layar ultrawide (`3:1`), landscape (`16:9` / `4:3`), dan portrait (`3:4` / `9:16`) tanpa letterbox berlebih atau teks terpotong
- [ ] **UI-02**: Tersedia switcher / query parameter rasio (`auto`, `3:1`, `16:9`, `3:4`) untuk kebutuhan preview dan override di lokasi acara
- [ ] **UI-03**: Bar status menampilkan jumlah peserta tersisa menggunakan endpoint `/api/participants/count` dan `drawData.remaining`
- [ ] **VIP-01**: Toggle mode undian `Otomatis` vs `Manual (VIP)` tersedia di bar kontrol dan dapat diganti kapan saja
- [ ] **VIP-02**: Mode Manual/VIP menyediakan tombol aksi dinamis `Mulai Putar` → `Stop!` dengan animasi berputar kontinu dan perlambatan dramatis sebelum reveal pemenang
- [ ] **VIP-03**: Dukungan tombol wireless presenter (`ArrowRight`, `PageDown`) selain `Space` dan `Enter` untuk kontrol Start/Stop
- [ ] **REL-01**: State sesi (`session`, `phase`, mode) tersimpan di `localStorage` dan otomatis dipulihkan saat browser refresh, dengan tombol Reset/Sesi Baru
- [ ] **REL-02**: Tersedia tombol `Undi Ulang` (Redraw) per hadiah untuk mendiskualifikasi pemenang yang tidak hadir dan mengundi penggantinya
- [ ] **REL-03**: Pemulihan error di tengah sesi (state paused/retry pada item gagal tanpa menghapus hadiah yang sudah terundi) serta perbaikan bug UI kecil (label fullscreen, decoy 1 peserta, confetti resize)
- [ ] **TEST-01**: Unit & integration test menggunakan `node --test` untuk `lib/shuffle.js`, `lib/handlers.js`, dan `sheets.js` (dengan mock Google Sheets API)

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
*Last updated: 2026-12-01 after starting Milestone v1.1*
