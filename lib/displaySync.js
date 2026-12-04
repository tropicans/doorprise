const auth = require("./auth");

const DEFAULT_STATUS_TEXT = 'Tekan Spasi atau klik "Muat Daftar Hadiah" untuk memulai.';
const MAX_SESSION_ITEMS = 200;
const HEARTBEAT_MS = 25000;

const VALID_PHASES = new Set(["idle", "ready", "drawing", "paused"]);
const VALID_MODES = new Set(["auto", "vip"]);
const VALID_VIP_STATES = new Set(["idle", "ready", "spinning", "stopping", "revealed"]);
const VALID_STATUS_STATES = new Set(["idle", "loading", "ready", "drawing", "paused", "complete", "error"]);
const VALID_RATIOS = new Set(["auto", "3:1", "16:9", "4:3"]);

function createDefaultState() {
  return {
    version: 0,
    updatedAt: 0,
    session: [],
    phase: "idle",
    drawMode: "auto",
    sessionMode: null,
    vipState: "idle",
    vipActiveIndex: -1,
    latestWinnerIndex: -1,
    isSpinning: false,
    isStopping: false,
    activeSpinIndex: -1,
    activeSpinName: "",
    celebrate: 0,
    statusText: DEFAULT_STATUS_TEXT,
    statusState: "idle",
    displayRatio: "auto",
    participantsCount: null,
  };
}

let displayState = createDefaultState();
const clients = new Set();

function sanitizeSession(rawSession, fallback) {
  if (!Array.isArray(rawSession)) return fallback;
  return rawSession.slice(0, MAX_SESSION_ITEMS).map((item) => {
    const row = item && typeof item === "object" ? item : {};
    return {
      prize: String(row.prize || "").slice(0, 200),
      prizeRow: Number.isInteger(row.prizeRow) ? row.prizeRow : null,
      nomorDp: row.nomorDp ? String(row.nomorDp).slice(0, 100) : "",
      winner: row.winner ? String(row.winner).slice(0, 200) : null,
      winnerNik: row.winnerNik ? String(row.winnerNik).slice(0, 100) : null,
    };
  });
}

function sanitizeIndex(value, fallback) {
  return Number.isInteger(value) && value >= -1 ? value : fallback;
}

function sanitizeState(input, prev) {
  const next = { ...prev };

  if ("session" in input) {
    next.session = sanitizeSession(input.session, prev.session);
  }
  if (typeof input.phase === "string" && VALID_PHASES.has(input.phase)) {
    next.phase = input.phase;
  }
  if (typeof input.drawMode === "string" && VALID_MODES.has(input.drawMode)) {
    next.drawMode = input.drawMode;
  }
  if (input.sessionMode === null) {
    next.sessionMode = null;
  } else if (typeof input.sessionMode === "string" && VALID_MODES.has(input.sessionMode)) {
    next.sessionMode = input.sessionMode;
  }
  if (typeof input.vipState === "string" && VALID_VIP_STATES.has(input.vipState)) {
    next.vipState = input.vipState;
  }
  if ("vipActiveIndex" in input) {
    next.vipActiveIndex = sanitizeIndex(input.vipActiveIndex, prev.vipActiveIndex);
  }
  if ("latestWinnerIndex" in input) {
    next.latestWinnerIndex = sanitizeIndex(input.latestWinnerIndex, prev.latestWinnerIndex);
  }
  if ("activeSpinIndex" in input) {
    next.activeSpinIndex = sanitizeIndex(input.activeSpinIndex, prev.activeSpinIndex);
  }
  if (typeof input.isSpinning === "boolean") {
    next.isSpinning = input.isSpinning;
  }
  if (typeof input.isStopping === "boolean") {
    next.isStopping = input.isStopping;
  }
  if (typeof input.activeSpinName === "string") {
    next.activeSpinName = input.activeSpinName.slice(0, 200);
  }
  if (Number.isInteger(input.celebrate) && input.celebrate >= 0) {
    next.celebrate = input.celebrate;
  }
  if (typeof input.statusText === "string") {
    next.statusText = input.statusText.slice(0, 500);
  }
  if (typeof input.statusState === "string" && VALID_STATUS_STATES.has(input.statusState)) {
    next.statusState = input.statusState;
  }
  if (typeof input.displayRatio === "string" && VALID_RATIOS.has(input.displayRatio)) {
    next.displayRatio = input.displayRatio;
  }
  if (input.participantsCount === null) {
    next.participantsCount = null;
  } else if (Number.isInteger(input.participantsCount) && input.participantsCount >= 0) {
    next.participantsCount = input.participantsCount;
  }

  return next;
}

function formatStateEvent(state) {
  return `event: state\ndata: ${JSON.stringify(state)}\n\n`;
}

function broadcastState() {
  const payload = formatStateEvent(displayState);
  for (const client of clients) {
    try {
      client.write(payload);
    } catch (_) {
      clients.delete(client);
    }
  }
}

function stream(req, res) {
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  res.write("retry: 2000\n");
  res.write(formatStateEvent(displayState));

  clients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch (_) {
      clearInterval(heartbeat);
      clients.delete(res);
    }
  }, HEARTBEAT_MS);
  heartbeat.unref?.();

  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

function updateState(req, res) {
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!auth.requirePin(req, res)) return;

  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Payload state tidak valid" });
  }

  displayState = sanitizeState(req.body, displayState);
  displayState.version += 1;
  displayState.updatedAt = Date.now();

  broadcastState();
  return res.status(200).json({ ok: true, version: displayState.version });
}

function getState(req, res) {
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  return res.status(200).json(displayState);
}

function _resetForTest() {
  displayState = createDefaultState();
  clients.clear();
}

module.exports = {
  stream,
  updateState,
  getState,
  _resetForTest,
};
