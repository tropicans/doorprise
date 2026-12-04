const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

describe("sheets.js", () => {
  let sheetsMod;
  let mockClient;
  let calls;

  beforeEach(() => {
    process.env.SPREADSHEET_ID = "test-spreadsheet-id";
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      client_email: "t@t.iam.gserviceaccount.com",
      private_key: "k",
    });

    calls = [];
    mockClient = {
      spreadsheets: {
        get: async (args) => {
          calls.push(["spreadsheets.get", args]);
          return {
            data: {
              sheets: [
                { properties: { title: "PUTAR", sheetId: 1 } },
                { properties: { title: "DATA", sheetId: 2 } },
                { properties: { title: "MENANG", sheetId: 3 } },
              ],
            },
          };
        },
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
          auth: {
            GoogleAuth: class MockGoogleAuth {
              constructor(opts) {
                this.opts = opts;
              }
            },
          },
          sheets: () => mockClient,
        },
      },
    };

    const sheetsPath = require.resolve("../sheets");
    delete require.cache[sheetsPath];
    sheetsMod = require("../sheets");
  });

  it("getPutarPrizes requests A2:C100000, skips SUDAH and HOLD rows, and returns isVip: false with nomorDp", async () => {
    mockClient.spreadsheets.values.get = async (args) => {
      calls.push(["values.get", args]);
      return {
        data: {
          values: [
            ["Kulkas", "SUDAH", "DP-001"],
            ["Sepeda", "", "DP-002"],
            ["TV", "HOLD", "DP-003"],
            ["", "", ""],
            ["Laptop", "", ""],
          ],
        },
      };
    };

    const prizes = await sheetsMod.getPutarPrizes();
    const getCall = calls.find((c) => c[0] === "values.get");
    assert.ok(getCall);
    assert.equal(getCall[1].range, "PUTAR!A2:C100000");

    assert.deepEqual(prizes, [
      { row: 3, name: "Sepeda", isVip: false, nomorDp: "DP-002" },
      { row: 6, name: "Laptop", isVip: false, nomorDp: "" },
    ]);
  });

  it("getVipPrizes requests VIP!A2:C100000, skips SUDAH and HOLD rows, and returns isVip: true with nomorDp", async () => {
    mockClient.spreadsheets.values.get = async (args) => {
      calls.push(["values.get", args]);
      return {
        data: {
          values: [
            ["Umroh", "SUDAH", "VIP-01"],
            ["Motor", "", "VIP-02"],
            ["Mobil", "HOLD", "VIP-03"],
            ["", "", ""],
            ["Emas 10gr", "", ""],
          ],
        },
      };
    };

    const prizes = await sheetsMod.getVipPrizes();
    const getCall = calls.find((c) => c[0] === "values.get");
    assert.ok(getCall);
    assert.equal(getCall[1].range, "VIP!A2:C100000");

    assert.deepEqual(prizes, [
      { row: 3, name: "Motor", isVip: true, nomorDp: "VIP-02" },
      { row: 6, name: "Emas 10gr", isVip: true, nomorDp: "" },
    ]);
  });

  it("getDataParticipants requests DATA!A2:B100000, trims nik, skips blank rows, and preserves 1-based row numbers", async () => {
    mockClient.spreadsheets.values.get = async (args) => {
      calls.push(["values.get", args]);
      return {
        data: {
          values: [
            ["Andi", " 3201010101010001 "],
            ["   ", "999999"],
            ["Budi"],
            [],
            ["Citra", ""],
          ],
        },
      };
    };

    const participants = await sheetsMod.getDataParticipants();
    const getCall = calls.find((c) => c[0] === "values.get");
    assert.ok(getCall);
    assert.equal(getCall[1].range, "DATA!A2:B100000");

    assert.deepEqual(participants, [
      { row: 2, name: "Andi", nik: "3201010101010001" },
      { row: 4, name: "Budi", nik: "" },
      { row: 6, name: "Citra", nik: "" },
    ]);
  });

  it("deleteDataRow calls spreadsheets.batchUpdate with deleteDimension", async () => {
    await sheetsMod.deleteDataRow(5);

    const batchCall = calls.find((c) => c[0] === "spreadsheets.batchUpdate");
    assert.ok(batchCall);
    assert.deepEqual(batchCall[1].requestBody.requests[0], {
      deleteDimension: {
        range: {
          sheetId: 2,
          dimension: "ROWS",
          startIndex: 4,
          endIndex: 5,
        },
      },
    });
  });

  it("appendWinner auto-creates MENANG with A1:E1 headers on 400 / not found", async () => {
    mockClient.spreadsheets.get = async () => ({
      data: {
        sheets: [
          { properties: { title: "PUTAR", sheetId: 1 } },
          { properties: { title: "DATA", sheetId: 2 } },
        ],
      },
    });

    let appendAttempts = 0;
    mockClient.spreadsheets.values.append = async (args) => {
      calls.push(["values.append", args]);
      appendAttempts += 1;
      if (appendAttempts === 1) {
        const err = new Error("Unable to parse range: MENANG!A:D");
        err.code = 400;
        throw err;
      }
      return { data: {} };
    };

    await sheetsMod.appendWinner("Sepeda", "Andi", "3201010101010001", "DP-007");

    const addSheetCall = calls.find(
      (c) =>
        c[0] === "spreadsheets.batchUpdate" &&
        c[1].requestBody.requests[0].addSheet
    );
    assert.ok(addSheetCall);

    const headerUpdateCall = calls.find(
      (c) => c[0] === "values.update" && c[1].range === "MENANG!A1:E1"
    );
    assert.ok(headerUpdateCall);
    assert.deepEqual(headerUpdateCall[1].requestBody.values, [
      ["Doorprize", "Nama Pemenang", "NIK Pegawai", "Nomor DP", "Status"],
    ]);

    const secondAppend = calls.filter((c) => c[0] === "values.append")[1];
    assert.ok(secondAppend);
    assert.equal(secondAppend[1].range, "MENANG!A:D");
    assert.equal(secondAppend[1].requestBody.values[0][0], "Sepeda");
    assert.equal(secondAppend[1].requestBody.values[0][1], "Andi");
    assert.equal(secondAppend[1].requestBody.values[0][2], "3201010101010001");
    assert.equal(secondAppend[1].requestBody.values[0][3], "DP-007");
  });

  it("appendWinner rethrows non-400 errors (e.g. 500)", async () => {
    mockClient.spreadsheets.values.append = async () => {
      const err = new Error("Internal Server Error");
      err.code = 500;
      throw err;
    };

    await assert.rejects(
      () => sheetsMod.appendWinner("Sepeda", "Andi"),
      /Internal Server Error/
    );
  });

  it("markPutarPrizeDone writes SUDAH to PUTAR!B{row}", async () => {
    await sheetsMod.markPutarPrizeDone(4);

    const updateCall = calls.find((c) => c[0] === "values.update");
    assert.ok(updateCall);
    assert.equal(updateCall[1].range, "PUTAR!B4");
    assert.deepEqual(updateCall[1].requestBody.values, [["SUDAH"]]);
  });

  it("markVipPrizeDone writes SUDAH to VIP!B{row}", async () => {
    await sheetsMod.markVipPrizeDone(3);

    const updateCall = calls.find((c) => c[0] === "values.update");
    assert.ok(updateCall);
    assert.equal(updateCall[1].range, "VIP!B3");
    assert.deepEqual(updateCall[1].requestBody.values, [["SUDAH"]]);
  });

  it("appendVipPrizeDone appends [prizeName, SUDAH] to VIP!A:B", async () => {
    await sheetsMod.appendVipPrizeDone("Voucher Belanja");

    const appendCall = calls.find((c) => c[0] === "values.append");
    assert.ok(appendCall);
    assert.equal(appendCall[1].range, "VIP!A:B");
    assert.equal(appendCall[1].valueInputOption, "RAW");
    assert.equal(appendCall[1].insertDataOption, "INSERT_ROWS");
    assert.deepEqual(appendCall[1].requestBody.values, [["Voucher Belanja", "SUDAH"]]);
  });

  it("disqualifyWinnerInMenang searches bottom-to-top, ensures E1 is Status, and writes DISKUALIFIKASI", async () => {
    mockClient.spreadsheets.values.get = async (args) => {
      calls.push(["values.get", args]);
      if (args.range === "MENANG!A2:E100000") {
        return {
          data: {
            values: [
              ["Sepeda", "Andi", "3201", "t1", ""],
              ["Sepeda", "Andi", "3201", "t2", "DISKUALIFIKASI"],
              ["Sepeda", "Andi", "3201", "t3", ""],
            ],
          },
        };
      }
      if (args.range === "MENANG!E1") {
        return { data: { values: [] } };
      }
      return { data: { values: [] } };
    };

    const res = await sheetsMod.disqualifyWinnerInMenang("Sepeda", "Andi");
    assert.deepEqual(res, { updated: true, row: 4 });

    const headerUpdate = calls.find(
      (c) => c[0] === "values.update" && c[1].range === "MENANG!E1"
    );
    assert.ok(headerUpdate);
    assert.deepEqual(headerUpdate[1].requestBody.values, [["Status"]]);

    const rowUpdate = calls.find(
      (c) => c[0] === "values.update" && c[1].range === "MENANG!E4"
    );
    assert.ok(rowUpdate);
    assert.deepEqual(rowUpdate[1].requestBody.values, [["DISKUALIFIKASI"]]);
  });
});
