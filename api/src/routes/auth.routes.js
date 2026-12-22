import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

router.get("/guru", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, nama, email, mapel, sekolah, created_at FROM guru ORDER BY id ASC",
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/register", async (req, res) => {
  try {
    const {
      nama,
      email,
      password,
      mapel = "Matematika",
      sekolah = "",
    } = req.body;
    if (!nama || !email || !password) {
      return res
        .status(400)
        .json({ error: "Nama, email, dan password wajib diisi." });
    }

    const emailBersih = String(email).trim().toLowerCase();
    const [existing] = await db.query("SELECT id FROM guru WHERE email = ?", [
      emailBersih,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email sudah terdaftar." });
    }

    const [result] = await db.query(
      "INSERT INTO guru (nama, email, password_hash, mapel, sekolah) VALUES (?, ?, ?, ?, ?)",
      [nama.trim(), emailBersih, password, mapel, sekolah.trim()],
    );

    res.status(201).json({
      id: result.insertId,
      nama: nama.trim(),
      email: emailBersih,
      mapel,
      sekolah: sekolah.trim(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const emailBersih = String(email || "")
      .trim()
      .toLowerCase();

    const [rows] = await db.query(
      "SELECT id, nama, email, password_hash, mapel, sekolah FROM guru WHERE email = ?",
      [emailBersih],
    );

    if (rows.length === 0 || rows[0].password_hash !== password) {
      return res.status(401).json({ error: "Email atau password salah." });
    }

    const guru = rows[0];
    res.json({
      id: guru.id,
      nama: guru.nama,
      email: guru.email,
      mapel: guru.mapel,
      sekolah: guru.sekolah,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
