# Requirements: Doorprize App

**Defined:** 2026-12-01
**Core Value:** Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## v1.2 Requirements

Requirements for Milestone v1.2 (UI, Audio & Live UX Polish). Each maps to roadmap phases.

### UI & Accessibility Polish

- [x] **UIX-01**: Operator dapat mengklik tombol `Undi Ulang` dengan area sentuh minimal `44px × 44px` yang terpisah rapi dari teks pemenang dan memiliki label/tooltip jelas bahwa pemenang lama digugurkan
- [x] **UIX-02**: Nama pemenang yang panjang tetap terbaca jelas di layar panggung/proyektor tanpa terpotong fatal (`ellipsis`) oleh lebar kolom atau tombol inline
- [x] **UIX-03**: Tampilan `3:4` dan mobile (`<= 760px`) menyatu tanpa celah ganda antar-pane, animasi `vipPulse` diganti atau didokumentasikan sesuai aturan motion, state awal jujur tanpa placeholder `Doorprize 1..10` sebelum data dimuat, dan aset tak terpakai (`public/background.png`) dibersihkan

### Audio Synthesizer & Persistence

- [x] **AUD-01**: Efek audio `playCelebration()` memiliki harmoni dan bobot panggung yang kaya (campuran waveform/bass/fanfare) dengan penyelarasan gain dan compressor agar tidak mengalami *pumping*
- [x] **AUD-02**: Operator dapat mengatur volume SFX dan status mute (`Suara: ON/OFF`) yang tersimpan di `localStorage`, serta shortcut `M` menangani `AudioContext.resume()` dengan aman tanpa error

### Live UX & Keyboard Safety

- [x] **UX-01**: Seluruh konfirmasi destruktif (`Undi Ulang`, `Reset`) menggunakan modal konfirmasi inline gelap di dalam `.stage` yang mendukung tombol `Escape`, trap focus, dan tidak memutus mode Fullscreen
- [x] **UX-02**: Listener keyboard global (`Space`/`Enter`) tidak mencegat tombol lain yang sedang difokuskan (`Tab`), `confettiCanvas` mendukung HiDPI (`devicePixelRatio`), dan mode VIP menampilkan indikator menunggu saat request `/api/draw` berlangsung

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
| UIX-01 | Phase 5 | Complete |
| UIX-02 | Phase 5 | Complete |
| UIX-03 | Phase 5 | Complete |
| AUD-01 | Phase 6 | Complete |
| AUD-02 | Phase 6 | Complete |
| UX-01 | Phase 7 | Complete |
| UX-02 | Phase 7 | Complete |

**Coverage:**

- v1.2 requirements: 7 total
- Mapped to phases: 7
- Unmapped: 0

---
*Requirements defined: 2026-12-01*
*Last updated: 2026-12-01 after Milestone v1.2 roadmap creation*
