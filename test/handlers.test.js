const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

function createMockRes() {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("lib/handlers.js", () => {
  let handlers;
  let mockSheets;
  let callLog;

  beforeEach(() => {
    callLog = [];
    const defaultSheets = {
      getPutarPrizes: async () => [{ row: 2, name: "Sepeda" }],
      getDataParticipants: async () => [
        { row: 2, name: "Andi" },
        { row: 3, name: "Budi" },
      ],
      appendWinner: async () => {},
      deleteDataRow: async () => {},
      markPutarPrizeDone: async () => {},
      disqualifyWinnerInMenang: async () => ({ updated: true, row: 2 }),
    };

    mockSheets = {
      ...defaultSheets,
    };

    const sheetsProxy = {
      getPutarPrizes: (...args) => {
        callLog.push(["getPutarPrizes", ...args]);
        return mockSheets.getPutarPrizes(...args);
      },
      getDataParticipants: (...args) => {
        callLog.push(["getDataParticipants", ...args]);
        return mockSheets.getDataParticipants(...args);
      },
      appendWinner: (...args) => {
        callLog.push(["appendWinner", ...args]);
        return mockSheets.appendWinner(...args);
      },
      deleteDataRow: (...args) => {
        callLog.push(["deleteDataRow", ...args]);
        return mockSheets.deleteDataRow(...args);
      },
      markPutarPrizeDone: (...args) => {
        callLog.push(["markPutarPrizeDone", ...args]);
        return mockSheets.markPutarPrizeDone(...args);
      },
      disqualifyWinnerInMenang: (...args) => {
        callLog.push(["disqualifyWinnerInMenang", ...args]);
        return mockSheets.disqualifyWinnerInMenang(...args);
      },
    };

    const sheetsPath = require.resolve("../sheets");
    const handlersPath = require.resolve("../lib/handlers");
    require.cache[sheetsPath] = {
      id: sheetsPath,
      filename: sheetsPath,
      loaded: true,
      exports: sheetsProxy,
    };
    delete require.cache[handlersPath];
    handlers = require("../lib/handlers");
  });

  describe("sessionStart", () => {
    it("returns 405 on non-GET", async () => {
      const res = createMockRes();
      await handlers.sessionStart({ method: "POST" }, res);
      assert.equal(res.statusCode, 405);
    });

    it("returns 400 when PUTAR is empty", async () => {
      mockSheets.getPutarPrizes = async () => [];
      const res = createMockRes();
      await handlers.sessionStart({ method: "GET" }, res);
      assert.equal(res.statusCode, 400);
    });

    it("returns 200 with prizes and prizeItems and caps at PRIZES_PER_SESSION", async () => {
      const manyPrizes = Array.from({ length: 15 }, (_, i) => ({
        row: i + 2,
        name: `Hadiah ${i + 1}`,
      }));
      mockSheets.getPutarPrizes = async () => manyPrizes;

      const res = createMockRes();
      await handlers.sessionStart({ method: "GET" }, res);

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.prizes.length, 10);
      assert.equal(res.body.prizeItems.length, 10);
      assert.equal(res.body.prizes[0], res.body.prizeItems[0].name);
    });
  });

  describe("draw", () => {
    it("returns 405 on non-POST", async () => {
      const res = createMockRes();
      await handlers.draw({ method: "GET", body: {} }, res);
      assert.equal(res.statusCode, 405);
    });

    it("returns 400 when doorprize is missing", async () => {
      const res = createMockRes();
      await handlers.draw({ method: "POST", body: { doorprize: "   " } }, res);
      assert.equal(res.statusCode, 400);
    });

    it("returns 400 when DATA is empty", async () => {
      mockSheets.getDataParticipants = async () => [];
      const res = createMockRes();
      await handlers.draw({ method: "POST", body: { doorprize: "TV" } }, res);
      assert.equal(res.statusCode, 400);
    });

    it("calls appendWinner before deleteDataRow and marks PUTAR via prizeRow", async () => {
      const res = createMockRes();
      await handlers.draw(
        { method: "POST", body: { doorprize: "Sepeda", prizeRow: 4 } },
        res
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.remaining, 1);
      const ops = callLog.map((c) => c[0]);
      assert.deepEqual(ops, [
        "getDataParticipants",
        "appendWinner",
        "deleteDataRow",
        "markPutarPrizeDone",
      ]);
      assert.equal(callLog[3][1], 4);
    });

    it("falls back to getPutarPrizes when prizeRow is omitted", async () => {
      const res = createMockRes();
      await handlers.draw(
        { method: "POST", body: { doorprize: "Sepeda" } },
        res
      );

      assert.equal(res.statusCode, 200);
      const ops = callLog.map((c) => c[0]);
      assert.deepEqual(ops, [
        "getDataParticipants",
        "appendWinner",
        "deleteDataRow",
        "getPutarPrizes",
        "markPutarPrizeDone",
      ]);
      assert.equal(callLog[4][1], 2);
    });

    it("returns 1-participant decoy fallback when only 1 participant remains", async () => {
      mockSheets.getDataParticipants = async () => [{ row: 2, name: "Solo" }];
      const res = createMockRes();
      await handlers.draw(
        { method: "POST", body: { doorprize: "Sepeda", prizeRow: 2 } },
        res
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.winner, "Solo");
      assert.deepEqual(res.body.decoys, ["...", "Solo"]);
      assert.equal(res.body.remaining, 0);
    });
  });

  describe("redraw", () => {
    it("returns 405 on non-POST", async () => {
      const res = createMockRes();
      await handlers.redraw({ method: "GET", body: {} }, res);
      assert.equal(res.statusCode, 405);
    });

    it("returns 400 when doorprize or previousWinner is missing", async () => {
      const res1 = createMockRes();
      await handlers.redraw(
        { method: "POST", body: { previousWinner: "Andi" } },
        res1
      );
      assert.equal(res1.statusCode, 400);

      const res2 = createMockRes();
      await handlers.redraw(
        { method: "POST", body: { doorprize: "Sepeda" } },
        res2
      );
      assert.equal(res2.statusCode, 400);
    });

    it("returns 400 when DATA is empty without calling disqualifyWinnerInMenang", async () => {
      mockSheets.getDataParticipants = async () => [];
      const res = createMockRes();
      await handlers.redraw(
        {
          method: "POST",
          body: { doorprize: "Sepeda", previousWinner: "Andi" },
        },
        res
      );

      assert.equal(res.statusCode, 400);
      assert.equal(
        callLog.some((c) => c[0] === "disqualifyWinnerInMenang"),
        false
      );
    });

    it("disqualifies previous winner, appends new winner, deletes from DATA, and returns payload", async () => {
      mockSheets.getDataParticipants = async () => [{ row: 5, name: "Citra" }];
      const res = createMockRes();
      await handlers.redraw(
        {
          method: "POST",
          body: { doorprize: "Sepeda", previousWinner: "Andi", prizeRow: 2 },
        },
        res
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.winner, "Citra");
      assert.deepEqual(res.body.decoys, ["...", "Citra"]);
      assert.equal(res.body.remaining, 0);

      const ops = callLog.map((c) => c[0]);
      assert.deepEqual(ops, [
        "getDataParticipants",
        "disqualifyWinnerInMenang",
        "appendWinner",
        "deleteDataRow",
        "markPutarPrizeDone",
      ]);
    });
  });

  describe("participantsCount", () => {
    it("returns 405 on non-GET", async () => {
      const res = createMockRes();
      await handlers.participantsCount({ method: "POST" }, res);
      assert.equal(res.statusCode, 405);
    });

    it("returns { count } on GET", async () => {
      const res = createMockRes();
      await handlers.participantsCount({ method: "GET" }, res);
      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.body, { count: 2 });
    });
  });
});
