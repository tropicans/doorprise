const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function createMockRes() {
  return {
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
}

describe("roll names (no placeholder words like Pemenang / Doorprize)", () => {
  let handlers;

  beforeEach(() => {
    const sheetsPath = require.resolve("../sheets");
    const handlersPath = require.resolve("../lib/handlers");
    require.cache[sheetsPath] = {
      id: sheetsPath,
      filename: sheetsPath,
      loaded: true,
      exports: {
        getPutarPrizes: async () => [{ row: 2, name: "Sepeda", isVip: false }],
        getVipPrizes: async () => [{ row: 2, name: "Mobil", isVip: true }],
        getDataParticipants: async () => [
          { row: 2, name: "Andi", nik: "3201010101010001" },
          { row: 3, name: "Budi", nik: "3201010101010002" },
          { row: 4, name: "Citra", nik: "3201010101010003" },
        ],
        appendWinner: async () => {},
        deleteDataRow: async () => {},
        markPutarPrizeDone: async () => {},
        markVipPrizeDone: async () => {},
        appendVipPrizeDone: async () => {},
        disqualifyWinnerInMenang: async () => ({ updated: true, row: 2 }),
      },
    };
    delete require.cache[handlersPath];
    handlers = require("../lib/handlers");
  });

  it("participantsCount returns real participant decoys from DATA sheet", async () => {
    const res = createMockRes();
    await handlers.participantsCount({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.count, 3);
    assert.ok(Array.isArray(res.body.decoys), "decoys should be an array");
    assert.deepEqual([...res.body.decoys].sort(), ["Andi", "Budi", "Citra"]);
  });

  it("public/app.js does not hardcode placeholder words in decoyPoolCache", () => {
    const appSource = fs.readFileSync(
      path.join(__dirname, "..", "public", "app.js"),
      "utf8"
    );
    const placeholders = ["Peserta Undian", "Kandidat", "Pemenang", "Doorprize"];
    const decoyLineMatch = appSource.match(/let\s+decoyPoolCache\s*=\s*\[([^\]]*)\]/);
    assert.ok(decoyLineMatch, "decoyPoolCache declaration should exist in public/app.js");
    for (const word of placeholders) {
      assert.equal(
        decoyLineMatch[1].includes(word),
        false,
        `decoyPoolCache must not contain placeholder "${word}"`
      );
    }
    assert.match(
      appSource,
      /fetchParticipantCount[\s\S]*?mergeDecoysIntoCache\s*\(\s*data\.decoys\s*\)/,
      "fetchParticipantCount should merge data.decoys into decoyPoolCache"
    );
  });
});
