import { Router } from "express";
import { db } from "../config/db.js";
import {
  normalisasiTimKeKode,
  normalisasiKodeKeTim,
} from "../utils/helpers.js";

const router = Router();

router.post("/kelas/:kelasId", async (req, res) => {
  try {
    const { nama, nis, tim, tim_default, akun = "Aktif" } = req.body;
    const timKode = normalisasiTimKeKode(tim_default || tim);
    const loginTerakhir = akun === "Aktif" ? new Date() : null;

    const [result] = await db.query(
      "INSERT INTO siswa (kelas_id, nama, nis, tim_default, login_terakhir) VALUES (?, ?, ?, ?, ?)",
      [req.params.kelasId, nama.trim(), nis.trim(), timKode, loginTerakhir],
    );

    res.status(201).json({
      id: result.insertId,
      nama: nama.trim(),
      nis: nis.trim(),
      tim: normalisasiKodeKeTim(timKode),
      akun: loginTerakhir ? "Aktif" : "Belum login",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { nama, nis, tim, tim_default, akun } = req.body;
    const timKode = normalisasiTimKeKode(tim_default || tim);
    const loginTerakhir =
      akun === "Aktif" ? new Date() : akun === "Belum login" ? null : undefined;

    if (loginTerakhir !== undefined) {
      await db.query(
        "UPDATE siswa SET nama = ?, nis = ?, tim_default = ?, login_terakhir = ? WHERE id = ?",
        [nama.trim(), nis.trim(), timKode, loginTerakhir, req.params.id],
      );
    } else {
      await db.query(
        "UPDATE siswa SET nama = ?, nis = ?, tim_default = ? WHERE id = ?",
        [nama.trim(), nis.trim(), timKode, req.params.id],
      );
    }

    res.json({
      id: Number(req.params.id),
      nama: nama.trim(),
      nis: nis.trim(),
      tim: normalisasiKodeKeTim(timKode),
      akun: akun || "Aktif",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM siswa WHERE id = ?", [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
