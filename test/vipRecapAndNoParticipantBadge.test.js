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

function loadAppInSandbox(initialStorage = {}) {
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
  getEl("vip-recap-btn").hidden = true;
  getEl("pin-modal").hidden = true;
  getEl("confirm-modal").hidden = true;

  const storage = new Map(Object.entries(initialStorage));
  const context = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: () => 0,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    Promise,
    Error,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    matchMedia: () => ({ matches: false }),
    navigator: {},
    location: { search: "", pathname: "/" },
    URLSearchParams: class {
      get() {
        return null;
      }
    },
    window: null,
    addEventListener: () => {},
    document: {
      title: "",
      hidden: false,
      fullscreenElement: null,
      getElementById: getEl,
      querySelector: (sel) => (sel === ".stage" ? getEl("__stage") : null),
      createElement: (tag) => createMockElement(`__${tag}`),
      addEventListener: () => {},
    },
    fetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ pinRequired: false, authenticated: true, count: 49, decoys: ["Andi", "Budi"] }),
    }),
  };
  context.window = context;

  const appCode = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
  vm.runInNewContext(appCode, context);
  return { context, getEl, storage };
}

describe("Participant badge removal & VIP manual recap button", () => {
  it("removes participant-count badge from public/index.html and includes vip-recap-btn", () => {
    const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
    assert.equal(html.includes('id="participant-count"'), false);
    assert.equal(html.includes("Peserta:"), false);
    assert.equal(html.includes('id="vip-recap-btn"'), true);
  });

  it("shows Lihat Rekap VIP after a VIP session finishes and toggles between 2-column recap and spotlight", async () => {
    const savedSession = JSON.stringify({
      session: [
        { prize: "TV 55 Inch", prizeRow: 2, winner: "Andi", winnerNik: "1001" },
        { prize: "Motor", prizeRow: 3, winner: "Budi", winnerNik: "1002" },
      ],
      phase: "idle",
      drawMode: "vip",
      sessionMode: "vip",
      remainingParticipants: 47,
      vipRecapActive: false,
    });

    const { getEl, storage } = loadAppInSandbox({
      doorprize_session_state: savedSession,
    });

    const vipRecapBtn = getEl("vip-recap-btn");
    const vipStage = getEl("vip-stage");
    const columnsWrap = getEl("columns-wrap");
    const prizeBodyLeft = getEl("prize-body-left");
    const prizeBodyRight = getEl("prize-body-right");

    // Initially after VIP session completes, spotlight shows last winner and recap button is visible
    assert.equal(vipRecapBtn.hidden, false);
    assert.equal(vipRecapBtn.textContent, "Lihat Rekap VIP");
    assert.equal(vipRecapBtn.getAttribute("aria-pressed"), "false");
    assert.equal(vipStage.hidden, false);
    assert.equal(columnsWrap.hidden, true);

    // Click Lihat Rekap VIP -> hides VIP spotlight, shows 1-column table recap
    await vipRecapBtn.click();
    assert.equal(vipStage.hidden, true);
    assert.equal(columnsWrap.hidden, false);
    assert.equal(columnsWrap.classList.contains("is-single-col"), true);
    assert.equal(vipRecapBtn.textContent, "Kembali ke Spotlight");
    assert.equal(vipRecapBtn.getAttribute("aria-pressed"), "true");
    assert.equal(prizeBodyLeft.children.length, 2);
    assert.equal(prizeBodyRight.children.length, 0);

    const persisted = JSON.parse(storage.get("doorprize_session_state"));
    assert.equal(persisted.vipRecapActive, true);

    // Click Kembali ke Spotlight -> restores VIP spotlight
    await vipRecapBtn.click();
    assert.equal(vipStage.hidden, false);
    assert.equal(columnsWrap.hidden, true);
    assert.equal(vipRecapBtn.textContent, "Lihat Rekap VIP");
    assert.equal(vipRecapBtn.getAttribute("aria-pressed"), "false");
  });

  it("animateReveal supports shorter VIP reveal timing (~1s)", async () => {
    const { context, getEl } = loadAppInSandbox();
    const cell = getEl("vip-winner-text");
    const started = Date.now();
    await context.animateReveal(cell, ["Andi", "Budi", "Cici"], "Dewi", 0, {
      totalTicks: 8,
      startDelay: 70,
      delayStep: 18,
    });
    const elapsed = Date.now() - started;
    assert.equal(cell.textContent, "Dewi");
    assert.ok(elapsed < 2000, `Expected VIP reveal < 2000ms, got ${elapsed}ms`);
  });
});
