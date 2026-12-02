# Requirements: Doorprize App

**Defined:** 2026-12-02
**Core Value:** Undian doorprize berjalan adil, dramatis, dan tanpa gangguan teknis di acara live, dengan pencatatan pemenang yang akurat dan otomatis ke Google Sheets.

## v1.3 Requirements

Requirements for Milestone v1.3 (Live Event Usability & Stage Clarity). Each maps to roadmap phases.

### Operator Flow & Safety

- [x] **UXR-01**: Tombol utama membedakan state belum memuat hadiah (`"Muat Daftar Hadiah"`) dari state siap mengundi (`"Mulai Undian"` / `"Mulai Putar"`)
- [x] **UXR-02**: Tombol `Reset` selalu meminta konfirmasi modal selama ada pemenang di sesi (`session.some((s) => s.winner)`), termasuk setelah semua hadiah selesai diundi
- [x] **UXR-03**: Bar `.controls` bersifat `sticky` di bagian bawah pada viewport sempit/mobile (`<= 760px`) sehingga operator tidak kehilangan akses kontrol saat menggulir daftar hadiah

### Stage Clarity & Audience Focus

- [x] **UXR-04**: Pemenang terbaru mempertahankan sorotan visual persisten (`.is-latest-winner`) hingga hadiah berikutnya mulai diundi atau sesi direset
- [x] **UXR-05**: Animasi `flicker` (`opacity` berkedip cepat) dihapus dari `.winner-name.spinning` agar nyaman dilihat di proyektor/LED besar
- [x] **UXR-06**: Tersedia toggle "Mode Panggung" (tombol & shortcut `H`) yang menyembunyikan kontrol utilitas teknis dan tombol `↻` agar layar audiens tampil bersih saat acara live

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| UXR-01 | Phase 8 | Complete |
| UXR-02 | Phase 8 | Complete |
| UXR-03 | Phase 8 | Complete |
| UXR-04 | Phase 9 | Complete |
| UXR-05 | Phase 9 | Complete |
| UXR-06 | Phase 9 | Complete |

**Coverage:**

- v1.3 requirements: 6 total
- Mapped to phases: 6
- Unmapped: 0

---
*Requirements defined: 2026-12-02*
*Last updated: 2026-12-02 after Milestone v1.3 initialization*
