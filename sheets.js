const { google } = require("googleapis");

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const PUTAR_SHEET_NAME = process.env.PUTAR_SHEET_NAME || "PUTAR";
const VIP_SHEET_NAME = process.env.VIP_SHEET_NAME || "VIP";
const DATA_SHEET_NAME = process.env.DATA_SHEET_NAME || "DATA";
const MENANG_SHEET_NAME = process.env.MENANG_SHEET_NAME || "MENANG";

if (!SPREADSHEET_ID) {
  throw new Error("SPREADSHEET_ID belum diatur di .env");
}

// Local dev reads the key from a file (GOOGLE_APPLICATION_CREDENTIALS).
// On Vercel there's no file on disk, so the key is passed as a JSON string
// via the GOOGLE_SERVICE_ACCOUNT_JSON environment variable instead.
const authOptions = { scopes: ["https://www.googleapis.com/auth/spreadsheets"] };
if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
  authOptions.credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
} else {
  authOptions.keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
}

const auth = new google.auth.GoogleAuth(authOptions);

const sheets = google.sheets({ version: "v4", auth });

// Google API calls occasionally hit a stale/cold connection (ECONNRESET,
// "socket hang up") on the first request after the process has been idle.
// Retry transparently so the user never has to click twice.
async function withRetry(fn, retries = 2, delayMs = 400) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

let sheetIdCache = null;

async function getSheetIdMap() {
  if (sheetIdCache) return sheetIdCache;
  const res = await withRetry(() =>
    sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID })
  );
  const map = {};
  for (const s of res.data.sheets) {
    map[s.properties.title] = s.properties.sheetId;
  }
  sheetIdCache = map;
  return map;
}

async function ensureMenangSheetExists() {
  const map = await getSheetIdMap();
  if (map[MENANG_SHEET_NAME] !== undefined) return;

  await withRetry(() =>
    sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: [{ addSheet: { properties: { title: MENANG_SHEET_NAME } } }],
      },
    })
  );
  sheetIdCache = null;
  await getSheetIdMap();

  await withRetry(() =>
    sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${MENANG_SHEET_NAME}!A1:E1`,
      valueInputOption: "RAW",
      requestBody: { values: [["Doorprize", "Nama Pemenang", "NIK Pegawai", "Nomor DP", "Status"]] },
    })
  );
}

// Read column A of a sheet, skipping header row 1. Returns [{ row, name }]
async function readNameColumn(sheetName) {
  const res = await withRetry(() =>
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!A2:A100000`,
    })
  );
  const rows = res.data.values || [];
  const items = [];
  rows.forEach((r, i) => {
    const value = (r[0] || "").trim();
    if (value) items.push({ row: i + 2, name: value });
  });
  return items;
}

async function readPrizeColumn(sheetName, isVip) {
  const res = await withRetry(() =>
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!A2:C100000`,
    })
  );
  const rows = res.data.values || [];
  const items = [];
  rows.forEach((r, i) => {
    const name = (r[0] || "").trim();
    const status = (r[1] || "").trim();
    const nomorDp = (r[2] || "").trim();
    if (name && !status) {
      items.push({ row: i + 2, name, isVip, nomorDp });
    }
  });
  return items;
}

async function getPutarPrizes() {
  return readPrizeColumn(PUTAR_SHEET_NAME, false);
}

async function getVipPrizes() {
  return readPrizeColumn(VIP_SHEET_NAME, true);
}

async function getPrizeNomorDp(rowNumber, isVip = false) {
  if (!Number.isInteger(rowNumber) || rowNumber < 2) return "";
  const sheetName = isVip ? VIP_SHEET_NAME : PUTAR_SHEET_NAME;
  const res = await withRetry(() =>
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!C${rowNumber}`,
    })
  );
  const val = res.data.values?.[0]?.[0];
  return typeof val === "string" ? val.trim() : String(val ?? "").trim();
}

async function markPutarPrizeDone(rowNumber, sheetName = PUTAR_SHEET_NAME) {
  await withRetry(() =>
    sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!B${rowNumber}`,
      valueInputOption: "RAW",
      requestBody: { values: [["SUDAH"]] },
    })
  );
}

async function markVipPrizeDone(rowNumber) {
  return markPutarPrizeDone(rowNumber, VIP_SHEET_NAME);
}

async function appendVipPrizeDone(prizeName) {
  await withRetry(() =>
    sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${VIP_SHEET_NAME}!A:B`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [[prizeName, "SUDAH"]] },
    })
  );
}

async function getDataParticipants() {
  const res = await withRetry(() =>
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${DATA_SHEET_NAME}!A2:B100000`,
    })
  );
  const rows = res.data.values || [];
  const items = [];
  rows.forEach((r, i) => {
    const name = (r[0] || "").trim();
    if (!name) return;
    const nik = (r[1] || "").trim();
    items.push({ row: i + 2, name, nik });
  });
  return items;
}

// Actually removes the row (shifting rows below it up) so DATA never
// accumulates blank gaps, unlike values.clear which just blanks the cell.
async function deleteDataRow(rowNumber) {
  const map = await getSheetIdMap();
  const sheetId = map[DATA_SHEET_NAME];
  if (sheetId === undefined) {
    throw new Error(`Sheet "${DATA_SHEET_NAME}" tidak ditemukan`);
  }
  await withRetry(() =>
    sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: "ROWS",
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          },
        ],
      },
    })
  );
}

// Try the append directly first (the common case, once MENANG already
// exists, is just this one call). Only pay for the sheetId lookup +
// sheet-creation round trip on the very first winner of the whole event.
async function appendWinner(doorprizeName, winnerName, winnerNik = "", nomorDp = "") {
  const doAppend = () =>
    sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${MENANG_SHEET_NAME}!A:D`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [[doorprizeName, winnerName, winnerNik || "", nomorDp || ""]] },
    });

  try {
    await withRetry(doAppend, 0);
  } catch (err) {
    const status = err?.code || err?.status || err?.response?.status;
    const msg = String(err?.message || "");
    if (status === 400 || /unable to parse range|not found/i.test(msg)) {
      await ensureMenangSheetExists();
      await withRetry(doAppend);
    } else {
      throw err;
    }
  }
}

async function disqualifyWinnerInMenang(doorprizeName, winnerName) {
  const targetPrize = (doorprizeName || "").trim();
  const targetWinner = (winnerName || "").trim();

  const res = await withRetry(() =>
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${MENANG_SHEET_NAME}!A2:E100000`,
    })
  );
  const rows = res.data.values || [];

  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i] || [];
    const prize = (r[0] || "").trim();
    const winner = (r[1] || "").trim();
    const status = (r[4] || "").trim().toUpperCase();
    if (prize === targetPrize && winner === targetWinner && status !== "DISKUALIFIKASI") {
      const rowNumber = i + 2;
      const headerRes = await withRetry(() =>
        sheets.spreadsheets.values.get({
          spreadsheetId: SPREADSHEET_ID,
          range: `${MENANG_SHEET_NAME}!E1`,
        })
      );
      const headerVal = ((headerRes.data.values && headerRes.data.values[0] && headerRes.data.values[0][0]) || "").trim();
      if (!headerVal) {
        await withRetry(() =>
          sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: `${MENANG_SHEET_NAME}!E1`,
            valueInputOption: "RAW",
            requestBody: { values: [["Status"]] },
          })
        );
      }

      await withRetry(() =>
        sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `${MENANG_SHEET_NAME}!E${rowNumber}`,
          valueInputOption: "RAW",
          requestBody: { values: [["DISKUALIFIKASI"]] },
        })
      );
      return { updated: true, row: rowNumber };
    }
  }

  return { updated: false, row: null };
}

module.exports = {
  getPutarPrizes,
  getVipPrizes,
  getPrizeNomorDp,
  getDataParticipants,
  deleteDataRow,
  appendWinner,
  markPutarPrizeDone,
  markVipPrizeDone,
  appendVipPrizeDone,
  disqualifyWinnerInMenang,
};
