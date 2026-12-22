import { Router } from "express";
import { db } from "../config/db.js";
import { resolveGuruId, normalisasiKodeKeTim } from "../utils/helpers.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const guruId = await resolveGuruId(req);
    const [kelasRows] = await db.query(
      "SELECT * FROM kelas WHERE guru_id = ? ORDER BY id DESC",
      [guruId],
    );

    if (kelasRows.length === 0) {
      return res.json([]);
    }

    const kelasIds = kelasRows.map((k) => k.id);
    const [siswaRows] = await db.query(
      `SELECT * FROM siswa WHERE kelas_id IN (${kelasIds.map(() => "?").join(",")}) ORDER BY id ASC`,
      kelasIds,
    );

    const hasil = kelasRows.map((k) => {
      const daftarSiswa = siswaRows
        .filter((s) => s.kelas_id === k.id)
        .map((s) => ({
          id: s.id,
          nama: s.nama,
          nis: s.nis,
          tim: normalisasiKodeKeTim(s.tim_default),
          akun: s.login_terakhir ? "Aktif" : "Belum login",
        }));

      return {
        id: String(k.id),
        guru_id: k.guru_id,
        nama: k.nama,
        mapel: k.tahun_ajaran || "Umum",
        tahun_ajaran: k.tahun_ajaran || "",
        kode: k.kode_gabung,
        kode_gabung: k.kode_gabung,
        totalSiswa: daftarSiswa.length,
        siswa: daftarSiswa,
      };
    });

    res.json(hasil);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const guruId = await resolveGuruId(req);
    const { nama, mapel, tahun_ajaran, kode, kode_gabung } = req.body;
    const kodeFinal = String(kode_gabung || kode || "")
      .trim()
      .toUpperCase();
    const tahunFinal = String(tahun_ajaran || mapel || "Umum").trim();

    const [result] = await db.query(
      "INSERT INTO kelas (guru_id, nama, tahun_ajaran, kode_gabung) VALUES (?, ?, ?, ?)",
      [guruId, nama.trim(), tahunFinal, kodeFinal],
    );

    res.status(201).json({
      id: String(result.insertId),
      guru_id: guruId,
      nama: nama.trim(),
      mapel: tahunFinal,
      tahun_ajaran: tahunFinal,
      kode: kodeFinal,
      kode_gabung: kodeFinal,
      totalSiswa: 0,
      siswa: [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { nama, mapel, tahun_ajaran, kode, kode_gabung } = req.body;
    const kodeFinal = String(kode_gabung || kode || "")
      .trim()
      .toUpperCase();
    const tahunFinal = String(tahun_ajaran || mapel || "Umum").trim();

    await db.query(
      "UPDATE kelas SET nama = ?, tahun_ajaran = ?, kode_gabung = ? WHERE id = ?",
      [nama.trim(), tahunFinal, kodeFinal, req.params.id],
    );

    res.json({
      id: String(req.params.id),
      nama: nama.trim(),
      mapel: tahunFinal,
      tahun_ajaran: tahunFinal,
      kode: kodeFinal,
      kode_gabung: kodeFinal,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM siswa WHERE kelas_id = ?", [req.params.id]);
    await conn.query("DELETE FROM kelas WHERE id = ?", [req.params.id]);
    await conn.commit();
    res.json({ deleted: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;
