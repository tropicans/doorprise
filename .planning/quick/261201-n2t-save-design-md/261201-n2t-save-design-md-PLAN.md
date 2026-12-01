---
phase: quick
plan: 261201-n2t
type: execute
wave: 1
depends_on: []
files_modified:
  - design.md
autonomous: true
requirements:
  - QUICK-261201-n2t

must_haves:
  truths:
    - "design.md exists in the project root with the exact Design Direction — Live Doorprize & Raffle App content"
  artifacts:
    - path: "design.md"
      provides: "Authoritative design direction, color palette, typography, and layout rules for Live Doorprize & Raffle App"
  key_links: []
---

<objective>
Save the user-provided "Design Direction — Live Doorprize & Raffle App" document as `design.md` in the project root.

Purpose: Establish the authoritative visual tone, color palette, typography, and layout/component rules in the repository root for future UI implementation and verification.
Output: `design.md` at `c:/Users/yudhiar/Downloads/oprek/Dev/doorprize-app/design.md`.
</objective>

<execution_context>
@~/.gemini/antigravity/gsd-core/workflows/execute-plan.md
@~/.gemini/antigravity/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
</context>

<design_content>
# Design Direction — Live Doorprize & Raffle App

## Visual Tone & Context
- **Primary Context:** Live event stage display (projected on large screens, viewed from a distance) paired with clean operator controls.
- **Aesthetic:** Bold, celebratory yet structured event-stage UI. High visual contrast for instant readability under bright venue lighting.
- **Anti-Slop Guardrails:** No generic SaaS marketing copy, no messy rainbow gradients, no cluttered decorative cards, and no low-contrast glassmorphism that washes out on projectors.

## Color Palette
- **Background Primary:** `#0B0D12` (Deep stage dark for maximum contrast on LED/projector screens)
- **Surface / Stage Card:** `#141821` (Elevated surface for the raffle drum / winner display)
- **Surface Subtle:** `#1E2430` (Secondary panels, prize list, and recent winners sidebar)
- **Border:** `#2B3344` (Crisp 1px structural dividers)
- **Text Primary:** `#F8FAFC` (Pure readable white for winner names and ticket numbers)
- **Text Muted:** `#94A3B8` (Secondary metadata such as department, category, or prize tier)
- **Accent Primary (Action / Highlight):** `#F59E0B` (Warm gold/amber for primary "DRAW / SPIN" action and active winner frame)
- **Accent Secondary (Winner Lock):** `#10B981` (Emerald green for confirmed winner badge/status)
- **Danger / Reroll:** `#EF4444` (Clear red for disqualify/reroll actions with confirmation state)

## Typography
- **Display & UI Font:** `Plus Jakarta Sans` or `Inter`, sans-serif (Bold/ExtraBold weights for participant names and prize titles)
- **Ticket / Code / Counter Font:** `JetBrains Mono`, monospace with `tabular-nums` (essential so rolling ticket numbers do not jitter horizontally during animation)
- **Scale Hierarchy:**
  - Active Rolling / Winner Name: `clamp(2.5rem, 6vw, 5.5rem)`, weight `800`, tight tracking (`-0.02em`)
  - Ticket / ID Number: `clamp(1.25rem, 2.5vw, 2.25rem)`, monospace, uppercase
  - Prize Title: `1.5rem` – `2rem`, weight `700`
  - Winner History List: `0.95rem` – `1.1rem`

## Layout & Component Rules
- **Stage-First Layout:** Centerpiece raffle stage occupies 65–70% of viewport width; collapsible/clean sidebar displays current prize queue and confirmed winners list.
- **Border Radius:** `8px` for main stage containers, `6px` for buttons and badges (clean modern edges, never pill-shaped everything).
- **Elevation & Borders:** Use crisp `1px` borders (`#2B3344`) and an active `#F59E0B` border glow only when a winner is locked in.
- **Operator Controls:**
  - Primary Draw/Stop button: Minimum height `52px`, clear keyboard shortcut hint (e.g., `[SPACE]`), high-contrast `#F59E0B` fill with `#0B0D12` dark bold text.
  - Destructive/Reroll buttons separated physically from the primary Draw button to prevent accidental clicks during live events.
- **Motion & States:**
  - Rolling state: Fast, legible vertical slot or number-cycle transition using `tabular-nums`.
  - Winner locked state: Distinct visual lock-in (gold border + subtle celebratory accent) without obscuring the winner's name or ticket number.
- **Responsive & Accessibility (`antislop-human` & `antislop-layoutmobile`):**
  - Maintain ≥ 4.5:1 contrast ratio on all text.
  - Ensure operator view works cleanly on tablet/laptop screens without horizontal overflow.
</design_content>

<tasks>

<task type="auto">
  <name>Task 1: Write design.md in project root</name>
  <files>design.md</files>
  <action>Use the Write tool to create `design.md` in the project root (`c:/Users/yudhiar/Downloads/oprek/Dev/doorprize-app/design.md`) with the exact markdown content inside the `&lt;design_content&gt;` block above, preserving every heading, bullet, hex color, typography value, and inline backtick verbatim.</action>
  <verify>
    <automated>node -e "const fs=require('fs'); const c=fs.readFileSync('design.md','utf8'); const req=['# Design Direction — Live Doorprize & Raffle App','## Visual Tone & Context','## Color Palette','## Typography','## Layout & Component Rules','#0B0D12','#F59E0B','JetBrains Mono','antislop-human']; const missing=req.filter(r=>!c.includes(r)); if(missing.length){console.error('Missing:',missing);process.exit(1);} console.log('OK lines:',c.split('\n').length);"</automated>
  </verify>
  <done>`design.md` exists at project root and matches the complete Design Direction — Live Doorprize & Raffle App specification.</done>
</task>

</tasks>

<verification>
- `design.md` exists at `c:/Users/yudhiar/Downloads/oprek/Dev/doorprize-app/design.md`
- All 4 main sections (`Visual Tone & Context`, `Color Palette`, `Typography`, `Layout & Component Rules`) and key tokens (`#0B0D12`, `#F59E0B`, `JetBrains Mono`, `antislop-human`) are present verbatim.
</verification>

<success_criteria>
- `design.md` is created in the project root with exact user-provided content.
</success_criteria>

<output>
After completion, create `.planning/quick/261201-n2t-save-design-md/261201-n2t-save-design-md-SUMMARY.md`
</output>
