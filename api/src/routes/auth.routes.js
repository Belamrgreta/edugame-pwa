import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

// GET /api/auth/guru -> daftar akun guru
router.get("/guru", async (_req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, nama, email, mapel, sekolah, created_at FROM guru ORDER BY id ASC",
    );
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/register -> daftarkan akun guru baru
router.post("/register", async (req, res) => {
  try {
    const {
      nama,
      email,
      password,
      mapel = "Matematika",
      sekolah = "",
    } = req.body || {};

    const namaBersih = String(nama || "").trim();
    const emailBersih = String(email || "")
      .trim()
      .toLowerCase();
    const rawPassword = String(password || "");
    const mapelBersih = String(mapel || "Matematika").trim();
    const sekolahBersih = String(sekolah || "").trim();

    if (!namaBersih || !emailBersih || !rawPassword) {
      return res
        .status(400)
        .json({ error: "Nama, email, dan password wajib diisi." });
    }

    const [existing] = await db.query("SELECT id FROM guru WHERE email = ?", [
      emailBersih,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email sudah terdaftar." });
    }

    const [result] = await db.query(
      "INSERT INTO guru (nama, email, password_hash, mapel, sekolah) VALUES (?, ?, ?, ?, ?)",
      [namaBersih, emailBersih, rawPassword, mapelBersih, sekolahBersih],
    );

    return res.status(201).json({
      id: result.insertId,
      nama: namaBersih,
      email: emailBersih,
      mapel: mapelBersih,
      sekolah: sekolahBersih,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login -> login akun guru mana pun yang terdaftar di tabel guru
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const emailBersih = String(email || "")
      .trim()
      .toLowerCase();
    const rawPassword = String(password || "");

    if (!emailBersih || !rawPassword) {
      return res.status(400).json({ error: "Email dan password wajib diisi." });
    }

    const [rows] = await db.query(
      "SELECT id, nama, email, password_hash, mapel, sekolah FROM guru WHERE LOWER(email) = ? LIMIT 1",
      [emailBersih],
    );

    if (rows.length === 0 || rows[0].password_hash !== rawPassword) {
      return res.status(401).json({ error: "Email atau password salah." });
    }

    const guru = rows[0];
    return res.json({
      id: guru.id,
      nama: guru.nama,
      email: guru.email,
      mapel: guru.mapel,
      sekolah: guru.sekolah,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
