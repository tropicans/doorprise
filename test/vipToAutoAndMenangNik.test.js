const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createMockElement(id) {
  const listeners = {};
  const classes = new Set();
  const attrs = {};
  const el = {
    id,
    hidden: false,
    disabled: false,
    value: "",
    textContent: "",
    innerHTML: "",
    className: "",
    dataset: {},
    style: {},
    children: [],
    classList: {
      add: (...cls) => cls.forEach((c) => classes.add(c)),
      remove: (...cls) => cls.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
      contains: (c) => classes.has(c),
    },
    setAttribute: (k, v) => {
      attrs[k] = String(v);
    },
    getAttribute: (k) => attrs[k] ?? null,
    appendChild: (child) => {
      el.children.push(child);
      return child;
    },
    querySelector: () => null,
    focus: () => {},
    getContext: () => ({
      clearRect: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      fillRect: () => {},
    }),
    addEventListener: (type, fn) => {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    async click() {
      for (const fn of listeners.click || []) {
        await fn({ preventDefault: () => {}, stopPropagation: () => {} });
      }
    },
  };
  return el;
}

function loadAppInSandbox({ fetchHandler }) {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, createMockElement(id));
    return elements.get(id);
  };

  // Pre-create key elements with expected initial hidden states from index.html
  getEl("vip-stage").hidden = true;
  getEl("columns-wrap").hidden = true;
  getEl("empty-state").hidden = false;
  getEl("pause-btn").hidden = true;
  getEl("reset-btn").hidden = true;
  getEl("pin-modal").hidden = true;
  getEl("confirm-modal").hidden = true;

  const storage = new Map();
  const context = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: () => 0,
    URLSearchParams,
    Math,
    Date,
    JSON,
    Array,
    Object,
    Number,
    String,
    Boolean,
    Promise,
    Error,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    document: {
      getElementById: getEl,
      querySelector: (sel) => {
        if (sel === ".stage") return getEl("__stage__");
        return null;
      },
      createElement: (tag) => createMockElement(`__${tag}__`),
      addEventListener: () => {},
    },
    window: {
      innerWidth: 1280,
      innerHeight: 720,
      location: { search: "", origin: "http://localhost:3010" },
      addEventListener: () => {},
      open: () => {},
    },
    fetch: fetchHandler,
  };
  context.globalThis = context;

  const appSource = fs.readFileSync(
    path.join(__dirname, "..", "public", "app.js"),
    "utf8"
  );
  vm.runInNewContext(appSource, context, { filename: "public/app.js" });

  return { elements, getEl, context };
}

describe("Bug reproduction: VIP -> Auto UI refresh & NIK in MENANG sheet", () => {
  it("switching from VIP (empty VIP sheet) back to Auto mode hides VIP stage and loads Auto view", async () => {
    const fetchCalls = [];
    const { getEl } = loadAppInSandbox({
      fetchHandler: async (url) => {
        fetchCalls.push(url);
        if (url === "/api/auth/status") {
          return { ok: true, status: 200, json: async () => ({ pinRequired: false }) };
        }
        if (url === "/api/participants/count") {
          return { ok: true, status: 200, json: async () => ({ count: 5, decoys: ["Andi"] }) };
        }
        if (url === "/api/session/start?mode=vip") {
          return {
            ok: true,
            status: 200,
            json: async () => ({ prizes: [], prizeItems: [], mode: "vip" }),
          };
        }
        if (url === "/api/session/start") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              prizes: ["Sepeda"],
              prizeItems: [{ row: 2, name: "Sepeda", isVip: false }],
              mode: "auto",
            }),
          };
        }
        if (url === "/api/display/state") {
          return { ok: true, status: 200, json: async () => ({ ok: true }) };
        }
        return { ok: false, status: 404, json: async () => ({ error: "not found" }) };
      },
    });

    // Wait for initial async checkAuthStatus() microtasks
    await new Promise((r) => setTimeout(r, 20));

    const modeBtn = getEl("mode-btn");
    const vipStage = getEl("vip-stage");
    const columnsWrap = getEl("columns-wrap");

    // 1. Switch Auto -> VIP (VIP sheet is empty -> session = [], phase = "idle")
    await modeBtn.click();
    assert.equal(vipStage.hidden, false, "VIP stage should be visible in VIP mode");
    assert.equal(modeBtn.textContent, "Mode: VIP");

    // 2. Switch VIP -> Auto
    await modeBtn.click();

    assert.equal(modeBtn.textContent, "Mode: Otomatis");
    assert.equal(
      vipStage.hidden,
      true,
      "VIP stage must be hidden after switching back to Auto mode"
    );
    assert.equal(
      columnsWrap.hidden,
      false,
      "Auto prize columns should be visible after switching back to Auto mode"
    );
    assert.ok(
      fetchCalls.includes("/api/session/start"),
      "Should fetch /api/session/start when switching from VIP back to Auto"
    );
  });

  describe("sheets.appendWinner and handlers pass winner NIK to MENANG sheet", () => {
    let mockClient;
    let calls;
    let sheetsMod;

    beforeEach(() => {
      calls = [];
      mockClient = {
        spreadsheets: {
          get: async () => ({
            data: {
              sheets: [
                { properties: { title: "PUTAR", sheetId: 1 } },
                { properties: { title: "DATA", sheetId: 2 } },
                { properties: { title: "MENANG", sheetId: 3 } },
              ],
            },
          }),
          batchUpdate: async (args) => {
            calls.push(["spreadsheets.batchUpdate", args]);
            return { data: {} };
          },
          values: {
            get: async (args) => {
              calls.push(["values.get", args]);
              return { data: { values: [] } };
            },
            update: async (args) => {
              calls.push(["values.update", args]);
              return { data: {} };
            },
            append: async (args) => {
              calls.push(["values.append", args]);
              return { data: {} };
            },
          },
        },
      };

      const googleapisPath = require.resolve("googleapis");
      require.cache[googleapisPath] = {
        id: googleapisPath,
        filename: googleapisPath,
        loaded: true,
        exports: {
          google: {
            auth: { GoogleAuth: class {} },
            sheets: () => mockClient,
          },
        },
      };

      process.env.SPREADSHEET_ID = "test-sheet-id";
      const sheetsPath = require.resolve("../sheets");
      delete require.cache[sheetsPath];
      sheetsMod = require("../sheets");
    });

    it("appendWinner writes [doorprizeName, winnerName, winnerNik, nomorDp] to MENANG!A:D", async () => {
      await sheetsMod.appendWinner("Sepeda", "Andi", "3201010101010001", "DP-010");

      const appendCall = calls.find((c) => c[0] === "values.append");
      assert.ok(appendCall);
      assert.equal(appendCall[1].range, "MENANG!A:D");
      assert.equal(appendCall[1].requestBody.values[0][0], "Sepeda");
      assert.equal(appendCall[1].requestBody.values[0][1], "Andi");
      assert.equal(appendCall[1].requestBody.values[0][2], "3201010101010001");
      assert.equal(appendCall[1].requestBody.values[0][3], "DP-010");
    });

    it("handlers.draw forwards winner.nik to appendWinner", async () => {
      const sheetsPath = require.resolve("../sheets");
      const handlersPath = require.resolve("../lib/handlers");
      const recorded = [];
      require.cache[sheetsPath] = {
        id: sheetsPath,
        filename: sheetsPath,
        loaded: true,
        exports: {
          getPutarPrizes: async () => [{ row: 2, name: "Sepeda", isVip: false }],
          getVipPrizes: async () => [],
          getDataParticipants: async () => [
            { row: 2, name: "Andi", nik: "3201010101010001" },
          ],
          appendWinner: async (...args) => recorded.push(args),
          deleteDataRow: async () => {},
          markPutarPrizeDone: async () => {},
          markVipPrizeDone: async () => {},
          appendVipPrizeDone: async () => {},
          disqualifyWinnerInMenang: async () => ({ updated: true, row: 2 }),
        },
      };
      delete require.cache[handlersPath];
      const handlers = require("../lib/handlers");

      const res = {
        statusCode: null,
        body: null,
        status(c) {
          this.statusCode = c;
          return this;
        },
        json(b) {
          this.body = b;
          return this;
        },
      };

      await handlers.draw(
        { method: "POST", body: { doorprize: "Sepeda", prizeRow: 2, nomorDp: "DP-001" } },
        res
      );

      assert.equal(res.statusCode, 200);
      assert.deepEqual(recorded, [["Sepeda", "Andi", "3201010101010001", "DP-001"]]);
    });
  });
});
