# Phase 2: Multi-Screen Adaptive Layout & Live Participant Status - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning (autonomous)

<domain>
## Phase Boundary

Make the stage display adapt cleanly across ultrawide LED (`3:1` / `2304x768`), standard landscape (`16:9` / `4:3`), and portrait (`3:4` / `9:16`) screens, provide a ratio switcher / URL query override, and show live remaining participant count in the status bar.

</domain>

<decisions>
## Implementation Decisions

### Multi-Screen Adaptive Layout (UI-01)
- Keep `3:1` (`2304x768`) ultrawide LED look intact when viewport aspect ratio >= `2/1` (or when `3:1` ratio mode is forced): 2 columns side-by-side (`1fr 1fr`, 5 rows left + 5 rows right).
- For standard landscape (`1/1` < aspect-ratio < `2/1`, e.g. `16:9`, `16:10`, `4:3`): remove `max-height: 768px` and fixed `aspect-ratio: 2304/768` lock on `.stage` so it fills `100vw x 100vh` without thick black letterbox bars, keeping 2 columns side-by-side with larger readable row padding and font sizes.
- For portrait (`max-aspect-ratio: 1/1`, e.g. `3:4`, `9:16`): fill `100vw x 100vh`, switch `.columns-wrap` to `grid-template-columns: 1fr` (single vertical column of 10 rows), hide `.right-pane .title-row` so the table header does not duplicate in the middle, and allow `.controls` to `flex-wrap: wrap` cleanly.
- Ensure `.prize-table td` and `.status` remain readable and high-contrast over `background.png` across all aspect ratios.

### Ratio Switcher & Query Param (UI-02)
- Support `?ratio=auto|3:1|16:9|3:4` URL query parameter (with `auto` as default).
- Provide a compact ratio switcher button in `.buttons` (e.g. `Layar: Auto` cycling `Auto` -> `3:1` -> `16:9` -> `3:4`, persisted in `localStorage` if changed via button, with URL `?ratio=` taking precedence if explicitly set).
- Apply `data-ratio="auto|3:1|16:9|3:4"` on `.stage` (or `body`), and in CSS support both `@media` auto-detection (when `data-ratio="auto"`) and explicit forced aspect-ratio classes/attributes (`data-ratio="3:1"`, `data-ratio="16:9"`, `data-ratio="3:4"`).
- Call `resizeConfettiCanvas()` whenever ratio mode changes.

### Live Participant Count (UI-03)
- Fetch `GET /api/participants/count` on initial page load and when `loadPrizeList()` runs.
- Track `remainingParticipants` in `public/app.js` and update it from `drawData.remaining` after each `POST /api/draw`.
- Display a clean participant count badge/text in `.status-wrap` (e.g. `<span id="participant-count" class="participant-count">Peserta: ...</span>` alongside `#status`), or integrated cleanly in the status bar so it is always visible without cluttering the stage.

</decisions>

<specifics>
## Specific Code Locations
- `public/index.html`: `.status-wrap`, `.buttons` (add `#participant-count` and `#ratio-btn`)
- `public/style.css`: `.stage`, `.columns-wrap`, `.right-pane .title-row`, `.controls`, `@media` and `[data-ratio=...]` rules
- `public/app.js`: `fetchParticipantCount()`, ratio mode state & switcher, `resizeConfettiCanvas()`
</specifics>
