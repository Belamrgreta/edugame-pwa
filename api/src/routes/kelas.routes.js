import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

router.post("/:id/siswa", async (req, res) => {
  const kelasId = Number(req.params.id);
  const nama = String(req.body?.nama || "").trim();
  const nis = String(req.body?.nis || "").trim();

  if (!kelasId || !nama || !nis) {
    return res.status(400).json({ message: "Nama dan NIS wajib diisi." });
  }

  if (!db || typeof db.query !== "function") {
    return res.status(500).json({
      message: "Koneksi database belum terpasang di kelas.routes.js.",
    });
  }

  try {
    const [existing] = await db.query(
      "SELECT id FROM siswa WHERE (kelas_id = ? AND nis = ?) OR (kelas_id = ? AND LOWER(TRIM(nama)) = LOWER(?)) LIMIT 1",
      [kelasId, nis, kelasId, nama],
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: "Data sudah terdaftar" });
    }

    const [result] = await db.query(
      "INSERT INTO siswa (kelas_id, nama, nis) VALUES (?, ?, ?)",
      [kelasId, nama, nis],
    );

    return res.status(201).json({
      data: {
        id: result.insertId,
        kelas_id: kelasId,
        nama,
        nis,
      },
    });
  } catch (err) {
    if (err?.code === "ER_DUP_ENTRY" || err?.errno === 1062) {
      return res.status(409).json({ message: "Data sudah terdaftar" });
    }

    console.error("Gagal tambah siswa:", err);
    return res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
});

export default router;
