const crypto = require("crypto");
const {
  getPutarPrizes,
  getDataParticipants,
  deleteDataRow,
  appendWinner,
  markPutarPrizeDone,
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

// Start a new session: pull doorprizes for this round from PUTAR
async function sessionStart(req, res) {
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!requirePin(req, res)) return;
  try {
    const allPrizes = await getPutarPrizes();
    if (allPrizes.length === 0) {
      return res
        .status(400)
        .json({ error: "Sheet PUTAR kosong atau semua hadiah sudah diundi" });
    }
    const chosen =
      allPrizes.length > PRIZES_PER_SESSION
        ? shuffle(allPrizes).slice(0, PRIZES_PER_SESSION)
        : allPrizes;
    res.status(200).json({
      prizes: chosen.map((p) => p.name),
      prizeItems: chosen,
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
    const { doorprize, prizeRow } = req.body || {};
    if (typeof doorprize !== "string" || doorprize.trim().length === 0) {
      return res.status(400).json({ error: "doorprize wajib diisi" });
    }
    const prizeName = doorprize.trim();
    if (prizeName.length > MAX_INPUT_LENGTH) {
      return res.status(400).json({ error: "Nama doorprize terlalu panjang" });
    }

    const participants = await getDataParticipants();
    if (participants.length === 0) {
      return res.status(400).json({ error: "Peserta di sheet DATA sudah habis" });
    }

    const winnerIndex = crypto.randomInt(0, participants.length);
    const winner = participants[winnerIndex];
    const decoys = buildDecoys(participants, winnerIndex, winner.name);

    // Sequential atomic writes: record winner in MENANG first, then remove from DATA, then mark PUTAR done.
    await appendWinner(prizeName, winner.name);
    await deleteDataRow(winner.row);

    if (Number.isInteger(prizeRow) && prizeRow >= 2) {
      await markPutarPrizeDone(prizeRow);
    } else {
      const remainingPrizes = await getPutarPrizes();
      const matched = remainingPrizes.find((p) => p.name === prizeName);
      if (matched) {
        await markPutarPrizeDone(matched.row);
      }
    }

    res.status(200).json({
      winner: winner.name,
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
    const { doorprize, previousWinner, prizeRow } = req.body || {};
    if (typeof doorprize !== "string" || doorprize.trim().length === 0) {
      return res.status(400).json({ error: "doorprize wajib diisi" });
    }
    if (typeof previousWinner !== "string" || previousWinner.trim().length === 0) {
      return res.status(400).json({ error: "previousWinner wajib diisi" });
    }
    const prizeName = doorprize.trim();
    const prevWinner = previousWinner.trim();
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
    await appendWinner(prizeName, winner.name);
    await deleteDataRow(winner.row);

    if (Number.isInteger(prizeRow) && prizeRow >= 2) {
      await markPutarPrizeDone(prizeRow);
    }

    res.status(200).json({
      winner: winner.name,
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
    res.status(200).json({ count: participants.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal memuat daftar hadiah dari spreadsheet" });
  }
}

module.exports = { sessionStart, draw, redraw, participantsCount };
