---
status: complete
date: 2026-12-02
task: ratio-4-3
description: Replaced 3:4 portrait ratio mode with 4:3 landscape projector layout
---

# Quick Summary: Replace 3:4 with 4:3 Ratio Mode

- Replaced `"3:4"` with `"4:3"` in `RATIO_MODES` and `RATIO_LABELS` (`public/app.js`) and `#ratio-btn` tooltip (`public/index.html`).
- Updated `public/style.css` to render `.stage[data-ratio="4:3"]` as a `4 / 3` landscape stage (`min(100vw, calc(100vh * (4 / 3)))` × `min(calc(100vw / (4 / 3)), 100vh)`) with 2-column prize panes and wrapped operator controls.
- Verified `node --check public/app.js` and `npm test` (25/25 passing), and rebuilt `doorprize-app` container.
