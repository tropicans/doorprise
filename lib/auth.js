const crypto = require("crypto");

function getConfiguredPin() {
  return (process.env.ADMIN_PIN || "").trim();
}

function isPinEnabled() {
  return getConfiguredPin().length > 0;
}

function hashPin(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest();
}

function verifyPinValue(candidate) {
  const expected = getConfiguredPin();
  if (!expected) return true;
  if (typeof candidate !== "string" || candidate.length === 0) return false;
  return crypto.timingSafeEqual(hashPin(candidate), hashPin(expected));
}

function getHeaderPin(req) {
  if (!req || !req.headers) return "";
  const raw = req.headers["x-admin-pin"];
  return typeof raw === "string" ? raw.trim() : "";
}

function requirePin(req, res) {
  if (!isPinEnabled()) return true;
  const candidate = getHeaderPin(req);
  if (verifyPinValue(candidate)) return true;
  res.status(401).json({
    error: "PIN operator diperlukan atau salah",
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
  const bodyPin = req.body && typeof req.body.pin === "string" ? req.body.pin.trim() : "";
  const candidate = bodyPin || getHeaderPin(req);
  if (!verifyPinValue(candidate)) {
    return res.status(401).json({ error: "PIN salah", pinRequired: true });
  }
  return res.status(200).json({ ok: true, pinRequired: true });
}

module.exports = {
  isPinEnabled,
  verifyPinValue,
  requirePin,
  authStatus,
  authVerify,
};
