# Requirements: Doorprize App

**Defined:** 2026-12-01
**Core Value:** Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## v1.1 Requirements

Requirements for Milestone v1.1 (Live Event & Multi-Screen Enhancements). Each maps to roadmap phases.

### Google Sheets & Data Integrity

- [x] **SHEET-01**: Sheet `PUTAR` mendukung kolom B (`Status`); hanya baris dengan status kosong yang diambil saat `GET /api/session/start` (baris `SUDAH` atau `HOLD` dilewati)
- [x] **SHEET-02**: Status hadiah di sheet `PUTAR` otomatis diperbarui menjadi `SUDAH` per item saat `POST /api/draw` berhasil (berdasarkan baris hadiah terkait)
- [x] **SHEET-03**: Urutan tulis `POST /api/draw` mencatat ke `MENANG` lebih dulu sebelum menghapus baris `DATA`; `appendWinner` hanya membuat sheet `MENANG` pada error range/missing sheet yang spesifik dan menggunakan timezone `Asia/Jakarta`

### Multi-Screen & Status UI

- [x] **UI-01**: Layout otomatis beradaptasi pada rasio layar ultrawide (`3:1` / `2304x768`), landscape standar (`16:9` / `4:3`), dan portrait (`3:4` / `9:16` menjadi 1 kolom vertikal tanpa header ganda)
- [x] **UI-02**: Tersedia switcher / query parameter rasio (`auto`, `3:1`, `16:9`, `3:4`) untuk kebutuhan preview di laptop dan override di lokasi acara
- [x] **UI-03**: Bar status menampilkan jumlah peserta tersisa menggunakan endpoint `/api/participants/count` saat awal/siap dan `drawData.remaining` setiap kali undian selesai

### Manual / VIP Roll Mode

- [x] **VIP-01**: Toggle mode undian `Otomatis` vs `Manual (VIP)` tersedia di bar kontrol dan dapat diubah sebelum atau di antara hadiah dalam sesi
- [x] **VIP-02**: Mode Manual/VIP menyediakan tombol aksi dinamis `Mulai Putar` → `Stop!` dengan animasi nama berputar kontinu dan perlambatan dramatis sebelum reveal pemenang (memanggil `/api/draw` saat `Stop!` ditekan)
- [x] **VIP-03**: Dukungan tombol wireless presenter (`ArrowRight`, `PageDown`) selain `Space` dan `Enter` untuk kontrol Start/Stop pada mode VIP maupun sesi normal

### Live Event Reliability & Recovery

- [x] **REL-01**: State sesi (`session`, `phase`, `mode`) tersimpan di `localStorage` dan otomatis dipulihkan saat browser refresh, dilengkapi tombol Reset/Sesi Baru
- [x] **REL-02**: Tersedia tombol `Undi Ulang` (Redraw) per baris hadiah untuk mendiskualifikasi pemenang yang tidak hadir (menandai di `MENANG`) dan mengundi penggantinya
- [x] **REL-03**: Pemulihan error di tengah sesi (berhenti/pause pada item gagal agar bisa diulang tanpa menghapus hadiah yang sudah terundi) serta perbaikan bug UI kecil (label fullscreen sync, decoy fallback saat sisa 1 peserta, confetti saat resize)
- [x] **TEST-01**: Unit & integration test menggunakan `node --test` untuk `lib/shuffle.js`, `lib/handlers.js`, dan `sheets.js` (dengan mock Google Sheets API)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Security & Bundle Optimization

- **SEC-01**: Proteksi endpoint `/api/session/start` dan `/api/draw` dengan `ADMIN_PIN` opsional
- **PERF-01**: Migrasi dependensi `googleapis` ke `@googleapis/sheets` + `google-auth-library` untuk mempercepat cold start Vercel

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Migrasi ke database SQL/PostgreSQL | Panitia non-teknis mengandalkan Google Sheets untuk edit peserta dan hadiah langsung |
| Multi-tenant / login akun kompleks | Aplikasi dirancang untuk single-operator di acara live |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SHEET-01 | Phase 1 | Complete |
| SHEET-02 | Phase 1 | Complete |
| SHEET-03 | Phase 1 | Complete |
| UI-01 | Phase 2 | Complete |
| UI-02 | Phase 2 | Complete |
| UI-03 | Phase 2 | Complete |
| VIP-01 | Phase 3 | Complete |
| VIP-02 | Phase 3 | Complete |
| VIP-03 | Phase 3 | Complete |
| REL-01 | Phase 4 | Complete |
| REL-02 | Phase 4 | Complete |
| REL-03 | Phase 4 | Complete |
| TEST-01 | Phase 4 | Complete |

**Coverage:**

- v1.1 requirements: 13 total
- Mapped to phases: 13
- Unmapped: 0

---
*Requirements defined: 2026-12-01*
*Last updated: 2026-12-01 after Milestone v1.1 roadmap creation*
