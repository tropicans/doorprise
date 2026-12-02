# Doorprize App

## What This Is

Aplikasi web mesin undian doorprize dengan Google Sheets sebagai sumber data (`PUTAR`, `DATA`, `MENANG`) dan antarmuka panggung berbasis browser. Digunakan untuk acara live (seperti acara pensiunan, gathering perusahaan, atau event organisasi) dengan dukungan proyektor, TV, maupun LED panggung.

## Core Value

Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## Current Milestone: v1.3 Live Event Usability & Stage Clarity

**Goal:** Menghilangkan seluruh friksi operasional bagi Operator/MC dan meningkatkan kejelasan visual bagi Audiens saat acara live berlangsung.

**Target features:**
- Membedakan label klik pertama (`"Muat Daftar Hadiah"`) dari klik kedua (`"Mulai Undian"`/`"Mulai Putar"`) agar mental model jelas
- Konfirmasi `Reset` tetap muncul meskipun seluruh hadiah dalam sesi sudah selesai diundi
- Kontrol operator sticky di bagian bawah pada layar kecil/mobile (`<= 760px`)
- Sorotan persisten `.is-latest-winner` pada pemenang terbaru hingga undian berikutnya
- Menghapus animasi `flicker` pada teks berputar agar nyaman di proyektor/LED
- Toggle opsional "Mode Panggung" (`H` atau tombol) untuk menyembunyikan kontrol utilitas teknis dan tombol `↻` saat acara live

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

### Active

- [ ] **UXR-01**: Tombol utama membedakan state belum memuat hadiah (`"Muat Daftar Hadiah"`) dari state siap mengundi (`"Mulai Undian"` / `"Mulai Putar"`)
- [ ] **UXR-02**: Tombol `Reset` selalu meminta konfirmasi modal selama ada pemenang di sesi (`session.some((s) => s.winner)`), termasuk setelah semua hadiah selesai diundi
- [ ] **UXR-03**: Bar `.controls` bersifat `sticky` di bagian bawah pada viewport sempit/mobile (`<= 760px`) sehingga operator tidak kehilangan akses kontrol saat menggulir daftar hadiah
- [ ] **UXR-04**: Pemenang terbaru mempertahankan sorotan visual persisten (`.is-latest-winner`) hingga hadiah berikutnya mulai diundi atau sesi direset
- [ ] **UXR-05**: Animasi `flicker` (`opacity` berkedip cepat) dihapus dari `.winner-name.spinning` agar nyaman dilihat di proyektor/LED besar
- [ ] **UXR-06**: Tersedia toggle "Mode Panggung" (tombol & shortcut `H`) yang menyembunyikan kontrol utilitas teknis dan tombol `↻` agar layar audiens tampil bersih saat acara live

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
