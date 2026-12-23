import express from "express";
import cors from "cors";
import { db } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import kelasRoutes from "./routes/kelas.routes.js";
import siswaRoutes from "./routes/siswa.routes.js";
import kuisRoutes from "./routes/kuis.routes.js";
import soalRoutes from "./routes/soal.routes.js";
import sesiRoutes from "./routes/sesi.routes.js";
import laporanRoutes from "./routes/laporan.routes.js";
import pengaturanRoutes from "./routes/pengaturan.routes.js";
import lobbyRoutes from "./routes/lobby.routes.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ ok: true, database: process.env.DB_NAME || "dolan_db" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/kelas", kelasRoutes);
app.use("/api/siswa", siswaRoutes);
app.use("/api/kuis", kuisRoutes);
app.use("/api/soal", soalRoutes);
app.use("/api/sesi", sesiRoutes);
app.use("/api/laporan", laporanRoutes);
app.use("/api/pengaturan", pengaturanRoutes);
app.use("/api", lobbyRoutes);

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: `Route ${req.method}${req.originalUrl} tidak ditemukan.`,
  });
});

app.use((err, req, res, next) => {
  console.error("[API ERROR]", err);
  res.status(err?.status || 500).json({
    ok: false,
    message: err?.message || "Terjadi kesalahan pada server.",
  });
});

app.listen(PORT, () => {
  console.log(`Server API DOLAN berjalan di http://localhost:${PORT}`);
});
