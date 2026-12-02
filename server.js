require("dotenv").config();
const express = require("express");
const path = require("path");
const handlers = require("./lib/handlers");
const auth = require("./lib/auth");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "16kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/auth/status", auth.authStatus);
app.post("/api/auth/verify", auth.authVerify);
app.get("/api/session/start", handlers.sessionStart);
app.post("/api/draw", handlers.draw);
app.post("/api/redraw", handlers.redraw);
app.get("/api/participants/count", handlers.participantsCount);

app.listen(PORT, () => {
  console.log(`Doorprize app berjalan di http://localhost:${PORT}`);
});
