# Testing Strategy & Patterns

**Analysis Date:** 2026-08-19

## Current Testing Landscape

**Status:**
- **Automated Test Framework:** None configured (`package.json` contains no test runner or script).
- **Unit / Integration Tests:** None present in repository.
- **CI/CD Test Pipeline:** None configured.

## Manual Testing & Verification Workflow

Currently, testing is performed manually through end-to-end operational checks:

### 1. Environment & Connectivity Verification
- Confirm `.env` has valid `SPREADSHEET_ID` and credentials (`GOOGLE_APPLICATION_CREDENTIALS` or `GOOGLE_SERVICE_ACCOUNT_JSON`).
- Verify Google Sheet contains sheets `PUTAR` and `DATA` with sample data.
- Run local server with `npm start` and verify terminal logs `Doorprize app berjalan di http://localhost:3000`.

### 2. Sesi Baru & Prize Population
- Navigate to `http://localhost:3000`.
- Click "Mulai Undian" (or press Space).
- Verify 10 doorprizes are fetched from `PUTAR` and populated across Left Pane (1-5) and Right Pane (6-10).

### 3. Draw Animation & Winner Selection
- Click "Mulai Undian" to begin the drawing phase.
- Verify active row highlights in neon gold with `.spinning` decoy animation.
- Verify per-tick audio clicks (`playTick`) and winner fanfare (`playTada`).
- Verify winner row transitions to gold border with checkmark icon and burst animation (`.won-burst`).
- Check Google Sheets: Verify the winner is deleted from `DATA` and added to `MENANG` with timestamp.

### 4. Interactive Controls & Pause Functionality
- While drawing, click "⏸️ Jeda" or press `P`/`Space`.
- Verify the draw pauses immediately after the current winner reveals or between items.
- Verify status text indicates pause state and button turns orange ("▶️ Lanjut").
- Click "▶️ Lanjut" or press `P`/`Space` and verify the draw seamlessly resumes where it left off.
- Test "Layar Penuh" (`F`) and "Toggle Suara" (`M`) controls.

### 5. Grand Finale
- Verify all 10 prizes complete successfully.
- Verify 2D canvas confetti explodes across the screen.
- Verify grand celebration fanfare chords play (`playCelebration`).

## Recommended Testing Strategy for Future Milestones

1. **Unit Testing Framework:**
   - Recommend adding **Jest** or **Vitest** for fast Node.js unit testing.
   - Target pure modules like `lib/shuffle.js` (Fisher-Yates distribution uniformity and array immutability tests).
2. **API Integration Testing with Mocks:**
   - Mock `googleapis` sheet responses to test `lib/handlers.js` (`sessionStart`, `draw`, `participantsCount`) without querying live Google APIs.
   - Test edge cases: empty `PUTAR` sheet, empty `DATA` sheet, single remaining participant, missing `doorprize` payload.
3. **End-to-End Browser Testing:**
   - Playwright or Cypress for headless browser automation verifying state transitions (`idle` -> `ready` -> `drawing` -> `paused` -> `idle`) and keyboard shortcuts.

---

*Testing analysis: 2026-08-19*
*Update after adding test suites or frameworks*
