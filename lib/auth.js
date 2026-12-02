const crypto = require("crypto");

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_FAILED_ATTEMPTS = 5;
const failedAttemptsByIp = new Map();

function getConfiguredPin() {
  return (process.env.ADMIN_PIN || "").trim();
}

function isPinEnabled() {
  return getConfiguredPin().length > 0;
}

function hashPin(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest();
}

function getSigningKey() {
  const secret = (process.env.SESSION_SECRET || getConfiguredPin() || "doorprize-fallback").trim();
  return crypto.createHmac("sha256", "doorprize-session-v1").update(secret).digest();
}

function verifyPinValue(candidate) {
  const expected = getConfiguredPin();
  if (!expected) return true;
  if (typeof candidate !== "string" || candidate.length === 0) return false;
  return crypto.timingSafeEqual(hashPin(candidate), hashPin(expected));
}

function issueSessionToken(ttlMs = TOKEN_TTL_MS) {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Date.now() + ttlMs,
      nonce: crypto.randomBytes(8).toString("hex"),
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (typeof token !== "string" || !token.includes(".")) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto.createHmac("sha256", getSigningKey()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof parsed.exp === "number" && Date.now() < parsed.exp;
  } catch (_) {
    return false;
  }
}

function getHeaderPin(req) {
  if (!req || !req.headers) return "";
  const raw = req.headers["x-admin-pin"];
  return typeof raw === "string" ? raw.trim() : "";
}

function getHeaderToken(req) {
  if (!req || !req.headers) return "";
  const tokenHeader = req.headers["x-admin-token"];
  if (typeof tokenHeader === "string" && tokenHeader.trim()) {
    return tokenHeader.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return "";
}

function getClientIp(req) {
  if (!req) return "unknown";
  const fwd = req.headers && req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.ip || (req.socket && req.socket.remoteAddress) || "unknown";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = failedAttemptsByIp.get(ip);
  if (!entry) return { limited: false, retryAfterSeconds: 0 };
  if (now - entry.windowStart >= RATE_WINDOW_MS) {
    failedAttemptsByIp.delete(ip);
    return { limited: false, retryAfterSeconds: 0 };
  }
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.windowStart + RATE_WINDOW_MS - now) / 1000));
    return { limited: true, retryAfterSeconds };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

function recordFailedAttempt(ip) {
  const now = Date.now();
  const entry = failedAttemptsByIp.get(ip);
  if (!entry || now - entry.windowStart >= RATE_WINDOW_MS) {
    failedAttemptsByIp.set(ip, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
}

function clearFailedAttempts(ip) {
  failedAttemptsByIp.delete(ip);
}

function requirePin(req, res) {
  if (!isPinEnabled()) return true;
  const token = getHeaderToken(req);
  if (token && verifySessionToken(token)) return true;
  const candidate = getHeaderPin(req);
  if (candidate && verifyPinValue(candidate)) return true;
  res.status(401).json({
    error: "PIN operator diperlukan atau sesi berakhir",
    pinRequired: true,
  });
  return false;
}

function authStatus(req, res) {
  if (req.method && req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  return res.status(200).json({ pinRequired: isPinEnabled() });
}

function authVerify(req, res) {
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  if (!isPinEnabled()) {
    return res.status(200).json({ ok: true, pinRequired: false });
  }

  const token = getHeaderToken(req);
  if (token && verifySessionToken(token)) {
    return res.status(200).json({ ok: true, pinRequired: true, token });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (rate.limited) {
    return res.status(429).json({
      error: `Terlalu banyak percobaan PIN. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      retryAfterSeconds: rate.retryAfterSeconds,
      pinRequired: true,
    });
  }

  const bodyPin = req.body && typeof req.body.pin === "string" ? req.body.pin.trim() : "";
  const candidate = bodyPin || getHeaderPin(req);
  if (!verifyPinValue(candidate)) {
    recordFailedAttempt(ip);
    return res.status(401).json({ error: "PIN salah", pinRequired: true });
  }

  clearFailedAttempts(ip);
  return res.status(200).json({
    ok: true,
    pinRequired: true,
    token: issueSessionToken(),
  });
}

module.exports = {
  isPinEnabled,
  verifyPinValue,
  issueSessionToken,
  verifySessionToken,
  requirePin,
  authStatus,
  authVerify,
  _resetRateLimitsForTest: () => failedAttemptsByIp.clear(),
};
