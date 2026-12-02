# Doorprize App

## What This Is

Aplikasi web mesin undian doorprize dengan Google Sheets sebagai sumber data (`PUTAR`, `DATA`, `MENANG`) dan antarmuka panggung berbasis browser. Digunakan untuk acara live (seperti acara pensiunan, gathering perusahaan, atau event organisasi) dengan dukungan proyektor, TV, maupun LED panggung.

## Core Value

Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## Current Milestone: v1.2 UI, Audio & Live UX Polish

**Goal:** Memperbaiki seluruh temuan audit UI, Audio, aksesibilitas, dan keandalan UX panggung agar aplikasi siap digunakan tanpa hambatan saat acara live.

**Target features:**
- Perbaikan UI & Aksesibilitas (touch target tombol Undi Ulang min 44px, penanganan nama pemenang panjang di proyektor, perbaikan celah layout 3:4/mobile, state awal jujur tanpa placeholder `Doorprize 1..10`, evaluasi animasi `vipPulse`, pembersihan `public/background.png`)
- Peningkatan Audio Synthesizer (harmoni & bobot `playCelebration()`, penyelarasan gain/compressor, kontrol volume + persistensi status suara di `localStorage`, dan penanganan autoplay pada shortcut `M`)
- Live UX & Keyboard Safety (modal konfirmasi inline gelap pengganti `window.confirm()` dengan dukungan `Escape` tanpa memutus Fullscreen, perbaikan intercept `Space`/`Enter` pada tombol non-utama, dan HiDPI scaling untuk `confettiCanvas`)

## Requirements

### Validated

- ✓ Pengambilan daftar hadiah per sesi dari sheet `PUTAR` — existing v1.0
- ✓ Pengundian pemenang acak dari sheet `DATA`, penghapusan baris pemenang, dan pencatatan ke sheet `MENANG` — existing v1.0
- ✓ Animasi slot-machine, Web Audio API SFX (tick, tada, celebration), confetti canvas, tombol jeda (`P`), mute (`M`), dan fullscreen (`F`) — existing v1.0
- ✓ **SHEET-01..03**: Tracking status kolom B di `PUTAR`, update `SUDAH` per draw, dan urutan tulis atomik `MENANG` -> `DATA` -> `PUTAR` (`Asia/Jakarta`) — v1.1
- ✓ **UI-01..03**: Layout adaptif `3:1` / `16:9` / `3:4`, switcher rasio (`auto`, `3:1`, `16:9`, `3:4`), dan counter peserta tersisa live — v1.1
- ✓ **VIP-01..03**: Mode undian `Otomatis` vs `Manual (VIP)`, `Mulai Putar` -> `Stop!`, dan shortcut wireless presenter (`ArrowRight`, `PageDown`, `Space`, `Enter`) — v1.1
- ✓ **REL-01..03 & TEST-01**: Persistensi sesi `localStorage`, tombol `Undi Ulang` (Redraw), pemulihan error mid-session, dan unit test `node --test` — v1.1

### Active

- [ ] **UIX-01**: Tombol `Undi Ulang` (`.redraw-btn`) memenuhi minimum tap target `44px × 44px` dengan keterbacaan jelas dan tanpa menimpa teks pemenang
- [ ] **UIX-02**: Nama pemenang panjang tampil terbaca di layar panggung tanpa terpotong fatal (`ellipsis`) oleh lebar kolom atau tombol inline
- [ ] **UIX-03**: Layout `3:4` dan mobile (`<= 760px`) tampil menyatu tanpa celah ganda antar-pane, tanpa `vipPulse` tanpa alasan tertulis, state awal jujur tanpa placeholder `Doorprize 1..10`, dan aset tak terpakai (`public/background.png`) dibersihkan
- [ ] **AUD-01**: `playCelebration()` memiliki harmoni & bobot suara panggung yang kaya dengan penyelarasan gain/compressor agar tidak mengalami *pumping*
- [ ] **AUD-02**: Status mute (`Suara: ON/OFF`) dan kontrol volume tersimpan di `localStorage` serta menangani `AudioContext.resume()` saat shortcut `M` ditekan
- [ ] **UX-01**: Seluruh konfirmasi destruktif (`Undi Ulang`, `Reset`) menggunakan modal konfirmasi inline gelap di dalam `.stage` (mendukung `Escape`, trap focus, dan tidak memutus Fullscreen)
- [ ] **UX-02**: Handler keyboard global (`Space`/`Enter`) tidak mencegat aktivasi tombol lain yang sedang difokuskan (`Tab`), dan `confettiCanvas` mendukung HiDPI (`devicePixelRatio`) serta indikator loading VIP saat menunggu `/api/draw`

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
