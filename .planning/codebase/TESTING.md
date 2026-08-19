# Testing Patterns

**Analysis Date:** 2026-08-19

## Test Framework

**Runner:**
- None configured in repository. There are currently no automated unit, integration, or end-to-end tests configured in `package.json`.

**Assertion Library:**
- None configured

**Run Commands:**
- Currently `package.json` only contains `"start": "node server.js"`.

## Current Verification Approach

**Manual Verification:**
1. **Local Server Execution:**
   ```bash
   npm start
   ```
2. **Interactive UI Testing:**
   - Open browser at `http://localhost:3000`
   - Test "Layar Penuh" button (activates browser Fullscreen API)
   - Click "Mulai Undian" to fetch prizes from `PUTAR`
   - Click "Mulai Undian" second time to run the animated draw loop
   - Verify that names spin in slot-machine effect and reveal winners
   - Check Google Sheets:
     - Verify winner is recorded in `MENANG` tab
     - Verify winner is removed from `DATA` tab without leaving blank rows

## Recommended Testing Architecture

When adding test coverage to this codebase, the following pattern is recommended:

**Framework Selection:**
- Runner: Node.js native test runner (`node --test`) or `jest` / `vitest`
- Assertions: `node:assert` or Jest/Vitest matchers

**Directory Structure:**
```
doorprize-app/
├── lib/
│   ├── handlers.js
│   ├── handlers.test.js      # Unit tests for sessionStart, draw, count
│   ├── shuffle.js
│   └── shuffle.test.js       # Unit tests for randomization & distribution
├── tests/
│   ├── integration/
│   │   └── sheets.test.js    # Mocked Google Sheets API tests
│   └── e2e/
│       └── flow.test.js      # End-to-end simulation
```

**Unit Test Example (Shuffle):**
```javascript
const { describe, it } = require("node:test");
const assert = require("node:assert");
const { shuffle } = require("./lib/shuffle");

describe("shuffle()", () => {
  it("should preserve all original elements", () => {
    const input = ["Prize A", "Prize B", "Prize C"];
    const output = shuffle(input);
    assert.strictEqual(output.length, input.length);
    assert.deepStrictEqual([...output].sort(), [...input].sort());
  });

  it("should not mutate the original array in place", () => {
    const input = [1, 2, 3, 4, 5];
    const copy = [...input];
    shuffle(input);
    assert.deepStrictEqual(input, copy);
  });
});
```

**Mocking Google Sheets API:**
- For `sheets.js` and `lib/handlers.js`, mock the `googleapis` sheets client to avoid making live network requests or mutating real spreadsheets during tests.
- Verify that `deleteDataRow` correctly passes 0-indexed bounds `[row - 1, row]` to `deleteDimension`.

---

*Testing analysis: 2026-08-19*
*Update when test patterns change*
