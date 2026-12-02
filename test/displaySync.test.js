const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const displaySync = require("../lib/displaySync");

function createMockRes() {
  const headers = {};
  const chunks = [];
  let flushed = false;
  return {
    statusCode: 200,
    body: null,
    headers,
    chunks,
    get flushed() {
      return flushed;
    },
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    flushHeaders() {
      flushed = true;
    },
    write(chunk) {
      chunks.push(String(chunk));
      return true;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("lib/displaySync.js", () => {
  const originalAdminPin = process.env.ADMIN_PIN;

  beforeEach(() => {
    delete process.env.ADMIN_PIN;
    displaySync._resetForTest();
  });

  afterEach(() => {
    if (originalAdminPin === undefined) {
      delete process.env.ADMIN_PIN;
    } else {
      process.env.ADMIN_PIN = originalAdminPin;
    }
    displaySync._resetForTest();
  });

  describe("getState", () => {
    it("returns 200 with initial default display state", () => {
      const res = createMockRes();
      displaySync.getState({ method: "GET" }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.version, 0);
      assert.deepEqual(res.body.session, []);
      assert.equal(res.body.phase, "idle");
      assert.equal(res.body.drawMode, "auto");
      assert.equal(res.body.vipState, "idle");
      assert.equal(res.body.displayRatio, "auto");
      assert.equal(res.body.participantsCount, null);
    });

    it("rejects non-GET with 405", () => {
      const res = createMockRes();
      displaySync.getState({ method: "POST" }, res);
      assert.equal(res.statusCode, 405);
    });
  });

  describe("updateState", () => {
    it("returns 405 on non-POST", () => {
      const res = createMockRes();
      displaySync.updateState({ method: "GET", body: {} }, res);
      assert.equal(res.statusCode, 405);
    });

    it("returns 401 when ADMIN_PIN is set and no valid PIN/token is provided", () => {
      process.env.ADMIN_PIN = "1234";
      const res = createMockRes();
      displaySync.updateState({ method: "POST", headers: {}, body: { phase: "ready" } }, res);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.pinRequired, true);
    });

    it("returns 200 when authorized with x-admin-pin when ADMIN_PIN is set", () => {
      process.env.ADMIN_PIN = "1234";
      const res = createMockRes();
      displaySync.updateState(
        { method: "POST", headers: { "x-admin-pin": "1234" }, body: { phase: "ready" } },
        res
      );
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.ok, true);
      assert.equal(res.body.version, 1);
    });

    it("returns 400 when body is not a plain object", () => {
      for (const badBody of [null, "str", 123, ["arr"]]) {
        const res = createMockRes();
        displaySync.updateState({ method: "POST", headers: {}, body: badBody }, res);
        assert.equal(res.statusCode, 400);
      }
    });

    it("sanitizes incoming payload, enforces bounds/enums, and increments version", () => {
      const longPrize = "A".repeat(250);
      const bigSession = Array.from({ length: 210 }, (_, idx) => ({
        prize: idx === 0 ? longPrize : `Hadiah ${idx}`,
        prizeRow: idx + 2,
        winner: idx === 0 ? "Budi" : null,
        winnerNik: idx === 0 ? "3201010101010001" : null,
      }));

      const res = createMockRes();
      displaySync.updateState(
        {
          method: "POST",
          headers: {},
          body: {
            session: bigSession,
            phase: "drawing",
            drawMode: "vip",
            sessionMode: "vip",
            vipState: "spinning",
            vipActiveIndex: 0,
            latestWinnerIndex: -5, // invalid, should keep default -1
            isSpinning: true,
            isStopping: "yes", // invalid, should keep default false
            activeSpinIndex: 0,
            activeSpinName: "X".repeat(250),
            celebrate: 3,
            statusText: "Y".repeat(600),
            statusState: "invalid_state", // invalid, should keep default "idle"
            displayRatio: "16:9",
            participantsCount: 42,
          },
        },
        res
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.version, 1);

      const stateRes = createMockRes();
      displaySync.getState({ method: "GET" }, stateRes);
      const state = stateRes.body;
      assert.equal(state.version, 1);
      assert.equal(state.session.length, 200);
      assert.equal(state.session[0].prize.length, 200);
      assert.equal(state.session[0].winner, "Budi");
      assert.equal(state.session[0].winnerNik, "3201010101010001");
      assert.equal(state.phase, "drawing");
      assert.equal(state.drawMode, "vip");
      assert.equal(state.sessionMode, "vip");
      assert.equal(state.vipState, "spinning");
      assert.equal(state.vipActiveIndex, 0);
      assert.equal(state.latestWinnerIndex, -1);
      assert.equal(state.isSpinning, true);
      assert.equal(state.isStopping, false);
      assert.equal(state.activeSpinName.length, 200);
      assert.equal(state.celebrate, 3);
      assert.equal(state.statusText.length, 500);
      assert.equal(state.statusState, "idle");
      assert.equal(state.displayRatio, "16:9");
      assert.equal(state.participantsCount, 42);
    });
  });

  describe("stream", () => {
    it("rejects non-GET with 405", () => {
      const res = createMockRes();
      displaySync.stream({ method: "POST" }, res);
      assert.equal(res.statusCode, 405);
    });

    it("sets SSE headers, emits initial state without PIN, broadcasts updates, and cleans up on close", () => {
      process.env.ADMIN_PIN = "9999";
      const req = new EventEmitter();
      req.method = "GET";
      const res = createMockRes();

      displaySync.stream(req, res);

      assert.equal(res.headers["content-type"], "text/event-stream; charset=utf-8");
      assert.equal(res.headers["cache-control"], "no-cache, no-transform");
      assert.equal(res.flushed, true);
      assert.ok(res.chunks.some((c) => c.includes("retry: 2000")));
      assert.ok(res.chunks.some((c) => c.includes("event: state\n") && c.includes('"version":0')));

      const countBefore = res.chunks.length;

      // Broadcast an authorized update
      const updateRes = createMockRes();
      displaySync.updateState(
        {
          method: "POST",
          headers: { "x-admin-pin": "9999" },
          body: { phase: "ready", statusText: "Siap diundi" },
        },
        updateRes
      );
      assert.equal(updateRes.statusCode, 200);
      assert.ok(res.chunks.length > countBefore);
      const lastChunk = res.chunks[res.chunks.length - 1];
      assert.ok(lastChunk.includes("event: state\n"));
      assert.ok(lastChunk.includes('"version":1'));
      assert.ok(lastChunk.includes('"phase":"ready"'));

      // Close connection and verify no further broadcasts are written
      req.emit("close");
      const countAfterClose = res.chunks.length;
      const updateRes2 = createMockRes();
      displaySync.updateState(
        {
          method: "POST",
          headers: { "x-admin-pin": "9999" },
          body: { phase: "drawing" },
        },
        updateRes2
      );
      assert.equal(res.chunks.length, countAfterClose);
    });
  });
});
