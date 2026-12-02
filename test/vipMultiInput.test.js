const { describe, it } = require("node:test");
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

function loadAppInSandbox() {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, createMockElement(id));
    return elements.get(id);
  };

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
    fetch: async (url) => {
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
      if (url === "/api/display/state") {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return { ok: false, status: 404, json: async () => ({ error: "not found" }) };
    },
  };
  context.globalThis = context;

  const appSource = fs.readFileSync(
    path.join(__dirname, "..", "public", "app.js"),
    "utf8"
  );
  vm.runInNewContext(appSource, context, { filename: "public/app.js" });

  return { getEl };
}

describe("VIP on-the-spot multi-prize queueing (shown 1-by-1)", () => {
  it("queues multiple VIP prizes without overwriting the active undrawn prize", async () => {
    const { getEl } = loadAppInSandbox();
    await new Promise((r) => setTimeout(r, 20));

    const modeBtn = getEl("mode-btn");
    const vipInput = getEl("vip-custom-input");
    const vipAddBtn = getEl("vip-custom-btn");
    const vipCounter = getEl("vip-counter");
    const vipPrizeName = getEl("vip-prize-name");

    await modeBtn.click();

    vipInput.value = "iPhone 16";
    await vipAddBtn.click();
    assert.equal(vipCounter.textContent, "1 / 1");
    assert.equal(vipPrizeName.textContent, "iPhone 16");

    vipInput.value = "Kulkas 2 Pintu";
    await vipAddBtn.click();
    assert.equal(
      vipCounter.textContent,
      "1 / 2",
      "Adding a second VIP prize should queue it as 1 / 2 instead of overwriting"
    );
    assert.equal(
      vipPrizeName.textContent,
      "iPhone 16",
      "First VIP prize should remain active on stage so prizes appear 1-by-1"
    );
  });

  it("splits semicolon-separated VIP prizes into a 1-by-1 queue", async () => {
    const { getEl } = loadAppInSandbox();
    await new Promise((r) => setTimeout(r, 20));

    const modeBtn = getEl("mode-btn");
    const vipInput = getEl("vip-custom-input");
    const vipAddBtn = getEl("vip-custom-btn");
    const vipCounter = getEl("vip-counter");
    const vipPrizeName = getEl("vip-prize-name");

    await modeBtn.click();

    vipInput.value = "Laptop; TV 50 inch; Sepeda";
    await vipAddBtn.click();

    assert.equal(
      vipCounter.textContent,
      "1 / 3",
      "Semicolon-separated input should queue 3 VIP prizes (1 / 3)"
    );
    assert.equal(
      vipPrizeName.textContent,
      "Laptop",
      "First prize 'Laptop' should remain active on stage"
    );
  });
});
