require("dotenv").config();
const express = require("express");
const path = require("path");
const handlers = require("./lib/handlers");
const auth = require("./lib/auth");
const displaySync = require("./lib/displaySync");

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
  );
  next();
});

app.use(express.json({ limit: "16kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/display", (req, res) => res.redirect(302, "/?display=1"));
app.get("/api/auth/status", auth.authStatus);
app.post("/api/auth/verify", auth.authVerify);
app.get("/api/session/start", handlers.sessionStart);
app.post("/api/draw", handlers.draw);
app.post("/api/redraw", handlers.redraw);
app.get("/api/participants/count", handlers.participantsCount);
app.get("/api/display/stream", displaySync.stream);
app.get("/api/display/state", displaySync.getState);
app.post("/api/display/state", displaySync.updateState);

app.listen(PORT, () => {
  console.log(`Doorprize app berjalan di http://localhost:${PORT}`);
});
