const express = require("express");
const cors = require("cors");

let sesiRoutes = null;
let lobbyRoutes = null;

try {
  sesiRoutes = require("./routes/sesi.routes");
} catch {
  sesiRoutes = null;
}

try {
  lobbyRoutes = require("./routes/lobby.routes");
} catch {
  lobbyRoutes = null;
}

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    service: "edugame-api",
    routes: {
      sesi: Boolean(sesiRoutes),
      lobby: Boolean(lobbyRoutes),
    },
  });
});

if (sesiRoutes) {
  app.use("/api", sesiRoutes);
}

if (lobbyRoutes) {
  app.use("/api", lobbyRoutes);
}

app.use((req, res) => {
  res.status(404).json({
    message: `Route ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

app.use((err, req, res, next) => {
  console.error("[API ERROR]", err);
  res.status(err?.status || 500).json({
    message: err?.message || "Terjadi kesalahan pada server.",
  });
});

module.exports = app;
