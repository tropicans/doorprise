# Quick Plan: Replace 3:4 Ratio Mode with 4:3 Landscape

## Tasks
1. Update `RATIO_MODES` and `RATIO_LABELS` in `public/app.js` from `3:4` to `4:3`.
2. Update `#ratio-btn` title in `public/index.html` from `3:4` to `4:3`.
3. Update `public/style.css`: replace `.stage[data-ratio="3:4"]` portrait rules with `.stage[data-ratio="4:3"]` landscape container sizing (`4 / 3` aspect ratio, 2-column stage, clean control bar wrapping).
4. Verify `node --check public/app.js` and `npm test`, then run `docker compose up -d --build` per `AGENTS.md`.
