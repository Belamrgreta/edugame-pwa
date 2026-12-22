import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM sesi_game ORDER BY id DESC");
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      judul,
      nama_sesi,
      bab,
      topik,
      mode,
      template,
      template_game,
      kelas,
      nama_kelas,
      jadwal,
      status,
      kuisId,
      kuis_id,
    } = req.body;

    const finalJudul = (judul || nama_sesi || "").trim();
    if (!finalJudul) {
      return res.status(400).json({ error: "Judul sesi wajib diisi" });
    }

    const [result] = await db.query(
      `INSERT INTO sesi_game (judul, bab, mode, template, kelas, jadwal, status, kuis_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        finalJudul,
        bab || topik || "Bab Umum",
        mode || "Latihan",
        template || template_game || "Speed Clash",
        kelas || nama_kelas || "XI IPA 1",
        jadwal || "Belum dijadwalkan",
        status || "Terjadwal",
        kuisId ?? kuis_id ?? null,
      ],
    );

    const [rows] = await db.query("SELECT * FROM sesi_game WHERE id = ?", [
      result.insertId,
    ]);
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      judul,
      nama_sesi,
      bab,
      topik,
      mode,
      template,
      template_game,
      kelas,
      nama_kelas,
      jadwal,
      status,
      kuisId,
      kuis_id,
    } = req.body;

    await db.query(
      `UPDATE sesi_game
       SET judul = ?, bab = ?, mode = ?, template = ?, kelas = ?, jadwal = ?, status = ?, kuis_id = ?
       WHERE id = ?`,
      [
        judul || nama_sesi,
        bab || topik || "Bab Umum",
        mode || "Latihan",
        template || template_game || "Speed Clash",
        kelas || nama_kelas || "XI IPA 1",
        jadwal || "Belum dijadwalkan",
        status || "Terjadwal",
        kuisId ?? kuis_id ?? null,
        id,
      ],
    );

    const [rows] = await db.query("SELECT * FROM sesi_game WHERE id = ?", [id]);
    res.json({ data: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM sesi_game WHERE id = ?", [id]);
    res.json({ pesan: "Sesi dihapus" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
