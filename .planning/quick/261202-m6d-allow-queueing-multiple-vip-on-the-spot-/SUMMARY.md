---
id: 261202-m6d
slug: allow-queueing-multiple-vip-on-the-spot-
status: complete
date: 2026-12-02
---

# Quick Task: Allow Queueing Multiple VIP On-the-Spot Prizes (Shown 1-by-1)

## Changes
1. **`public/app.js`**:
   - Updated `submitVipCustomPrize()` to append new VIP prizes to `session` instead of overwriting `session[vipActiveIndex]`, and support semicolon/newline batch entry (`;`) while preserving commas.
   - Keeps the active/revealed VIP prize on stage so prizes continue to appear 1-by-1 (`1 / N`, `2 / N`, ...).
2. **`public/index.html`**:
   - Updated `#vip-custom-btn` label to `"Tambah Hadiah"` and `#vip-custom-input` placeholder to `"Tambah nama hadiah VIP (pisahkan ; untuk banyak)..."`.
3. **`test/vipMultiInput.test.js`**:
   - Added unit tests for sequential queueing and semicolon-separated batch queueing.
   - Verified `npm test`: 56/56 passing.
