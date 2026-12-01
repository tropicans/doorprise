# Phase 5: UI, Layout & Visual Hygiene - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning
**Mode:** Autonomous

<domain>
## Phase Boundary

Fix all UI, layout, accessibility, and visual hygiene findings from the v1.2 audit (`UIX-01`, `UIX-02`, `UIX-03`).
</domain>

<decisions>
## Implementation Decisions

- **UIX-01**: Replace absolute-positioned `24x24px` `.redraw-btn` with an inline flex wrapper `.winner-cell` inside `td.winner-name`, giving `.redraw-btn` `min-width: 44px; min-height: 44px;` and explicit disqualification tooltip/aria-label.
- **UIX-02**: Allow `.prize-name` and `.winner-text` to wrap cleanly (`white-space: normal; overflow-wrap: anywhere;`) instead of truncating with `ellipsis`, and rebalance column widths (`46%` prize / `54%` winner).
- **UIX-03**: Merge `.left-pane` and `.right-pane` seamlessly (`gap: 0`, shared border) in `3:4` and mobile (`<= 760px`) views; replace infinite `vipPulse` on `.btn-danger` with a static high-contrast ring; remove fake `Doorprize 1..10` initial placeholders so `#empty-state` honestly reflects idle/unloaded state; delete unused `public/background.png`.
</decisions>
