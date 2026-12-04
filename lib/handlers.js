const crypto = require("crypto");
const {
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
} = require("../sheets");
const { shuffle } = require("./shuffle");
const { requirePin } = require("./auth");

const PRIZES_PER_SESSION = parseInt(process.env.PRIZES_PER_SESSION || "10", 10);
const MAX_INPUT_LENGTH = 200;

function buildDecoys(participants, winnerIndex, winnerName) {
  const decoyPool = participants
    .filter((_, i) => i !== winnerIndex)
    .map((p) => p.name);
  return decoyPool.length > 0
    ? shuffle(decoyPool).slice(0, 20)
    : ["...", winnerName];
}

// Start a new session: pull doorprizes for this round from PUTAR in sequential order
async function sessionStart(req, res) {
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requirePin(req, res)) return;
  try {
    let rawMode = req.query && req.query.mode;
    if (rawMode === undefined && req.url) {
      rawMode = new URL(req.url, "http://localhost").searchParams.get("mode");
    }
    const mode = String(rawMode || "").trim().toLowerCase();
    const isVipMode = mode === "vip";

    const prizes = isVipMode ? await getVipPrizes() : await getPutarPrizes();
    if (prizes.length === 0) {
      if (isVipMode) {
        return res.status(200).json({
          prizes: [],
          prizeItems: [],
          mode: "vip",
        });
      }
      return res.status(400).json({
        error: "Sheet PUTAR kosong atau semua hadiah sudah diundi",
      });
    }
    const chosen = isVipMode
      ? prizes
      : prizes.slice(0, PRIZES_PER_SESSION);
    res.status(200).json({
      prizes: chosen.map((p) => p.name),
      prizeItems: chosen,
      mode: isVipMode ? "vip" : "auto",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal memuat daftar hadiah dari spreadsheet" });
  }
}

// Draw one winner for a given doorprize name
async function draw(req, res) {
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requirePin(req, res)) return;
  try {
    const { doorprize, prizeRow, isVip, nomorDp } = req.body || {};
    const vip = isVip === true;
    if (typeof doorprize !== "string" || doorprize.trim().length === 0) {
      return res.status(400).json({ error: "doorprize wajib diisi" });
    }
    const prizeName = doorprize.trim();
    if (prizeName.length > MAX_INPUT_LENGTH) {
      return res.status(400).json({ error: "Nama doorprize terlalu panjang" });
    }
    let resolvedNomorDp = typeof nomorDp === "string" ? nomorDp.trim().slice(0, 100) : "";

    const participants = await getDataParticipants();
    if (participants.length === 0) {
      return res.status(400).json({ error: "Peserta di sheet DATA sudah habis" });
    }

    const winnerIndex = crypto.randomInt(0, participants.length);
    const winner = participants[winnerIndex];
    const decoys = buildDecoys(participants, winnerIndex, winner.name);

    let matchedFallback = null;
    if (Number.isInteger(prizeRow) && prizeRow >= 2) {
      if (!resolvedNomorDp && typeof getPrizeNomorDp === "function") {
        resolvedNomorDp = await getPrizeNomorDp(prizeRow, vip);
      }
    } else {
      const remainingPrizes = await (vip ? getVipPrizes() : getPutarPrizes());
      matchedFallback = remainingPrizes.find((p) => p.name === prizeName) || null;
      if (!resolvedNomorDp && matchedFallback && matchedFallback.nomorDp) {
        resolvedNomorDp = matchedFallback.nomorDp;
      }
    }

    // Record winner in MENANG first, then remove from DATA and mark prize done in parallel.
    await appendWinner(prizeName, winner.name, winner.nik || "", resolvedNomorDp);

    const markPrizeTask = async () => {
      if (Number.isInteger(prizeRow) && prizeRow >= 2) {
        await (vip ? markVipPrizeDone(prizeRow) : markPutarPrizeDone(prizeRow));
        return;
      }
      if (matchedFallback) {
        await (vip ? markVipPrizeDone(matchedFallback.row) : markPutarPrizeDone(matchedFallback.row));
      } else if (vip) {
        await appendVipPrizeDone(prizeName);
      }
    };

    await Promise.all([deleteDataRow(winner.row), markPrizeTask()]);

    res.status(200).json({
      winner: winner.name,
      winnerNik: winner.nik || "",
      decoys,
      remaining: participants.length - 1,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal memuat daftar hadiah dari spreadsheet" });
  }
}

// Redraw one winner for a doorprize: disqualify previous winner in MENANG, draw replacement
async function redraw(req, res) {
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requirePin(req, res)) return;
  try {
    const { doorprize, previousWinner, prizeRow, isVip, nomorDp } = req.body || {};
    if (typeof doorprize !== "string" || doorprize.trim().length === 0) {
      return res.status(400).json({ error: "doorprize wajib diisi" });
    }
    if (typeof previousWinner !== "string" || previousWinner.trim().length === 0) {
      return res.status(400).json({ error: "previousWinner wajib diisi" });
    }
    const prizeName = doorprize.trim();
    const prevWinner = previousWinner.trim();
    let resolvedNomorDp = typeof nomorDp === "string" ? nomorDp.trim().slice(0, 100) : "";
    if (!resolvedNomorDp && Number.isInteger(prizeRow) && prizeRow >= 2 && typeof getPrizeNomorDp === "function") {
      resolvedNomorDp = await getPrizeNomorDp(prizeRow, isVip === true);
    }
    if (prizeName.length > MAX_INPUT_LENGTH || prevWinner.length > MAX_INPUT_LENGTH) {
      return res.status(400).json({ error: "Input melebihi batas panjang maksimum" });
    }

    const participants = await getDataParticipants();
    if (participants.length === 0) {
      return res.status(400).json({ error: "Peserta di sheet DATA sudah habis" });
    }

    const winnerIndex = crypto.randomInt(0, participants.length);
    const winner = participants[winnerIndex];
    const decoys = buildDecoys(participants, winnerIndex, winner.name);

    await disqualifyWinnerInMenang(prizeName, prevWinner);
    await appendWinner(prizeName, winner.name, winner.nik || "", resolvedNomorDp);
    await deleteDataRow(winner.row);

    if (Number.isInteger(prizeRow) && prizeRow >= 2) {
      await (isVip === true ? markVipPrizeDone(prizeRow) : markPutarPrizeDone(prizeRow));
    }

    res.status(200).json({
      winner: winner.name,
      winnerNik: winner.nik || "",
      decoys,
      remaining: participants.length - 1,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal memuat daftar hadiah dari spreadsheet" });
  }
}

async function participantsCount(req, res) {
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requirePin(req, res)) return;
  try {
    const participants = await getDataParticipants();
    const decoys = shuffle(participants)
      .slice(0, 40)
      .map((p) => p.name);
    res.status(200).json({ count: participants.length, decoys });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal memuat daftar hadiah dari spreadsheet" });
  }
}

module.exports = { sessionStart, draw, redraw, participantsCount };
