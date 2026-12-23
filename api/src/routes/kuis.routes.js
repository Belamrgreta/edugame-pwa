import express from "express";
import { db } from "../config/db.js";

const router = express.Router();

function resolveGuruId(req) {
  const raw =
    req.query?.guru_id ?? req.body?.guru_id ?? req.headers?.["x-guru-id"];
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function mapTipeSoalKeDb(tipe) {
  if (tipe === "essay" || tipe === "isian") return "isian";
  if (tipe === "benar_salah") return "benar_salah";
  return "pilihan_ganda";
}

// GET /api/kuis?guru_id=1
router.get("/", async (req, res) => {
  const guruId = resolveGuruId(req);
  if (!guruId) {
    return res.status(400).json({ message: "guru_id wajib disertakan" });
  }

  try {
    const [kuisRows] = await db.query(
      "SELECT * FROM `kuis` WHERE `guru_id` = ? ORDER BY `id` DESC",
      [guruId],
    );

    const kuisIds = kuisRows.map((k) => k.id);
    let soalRows = [];
    if (kuisIds.length > 0) {
      const [rows] = await db.query(
        "SELECT * FROM `soal` WHERE `guru_id` = ? AND `kuis_id` IN (?) ORDER BY `id` ASC",
        [guruId, kuisIds],
      );
      soalRows = rows;
    }

    const hasil = kuisRows.map((k) => ({
      ...k,
      soal: soalRows
        .filter((s) => Number(s.kuis_id) === Number(k.id))
        .map((s) => ({
          id: s.id,
          guru_id: s.guru_id,
          kuis_id: s.kuis_id,
          pertanyaan: s.teks,
          teks: s.teks,
          tipe: s.tipe === "isian" ? "essay" : s.tipe,
          jawaban: s.pembahasan || "",
          pembahasan: s.pembahasan || "",
          bloom: s.bloom || "C1",
          kesulitan: s.kesulitan || "mudah",
          durasi_detik: Number(s.durasi_detik) || 30,
        })),
    }));

    return res.json({ data: hasil });
  } catch (err) {
    console.error("GET /api/kuis error:", err);
    return res.status(500).json({ message: "Gagal mengambil data kuis" });
  }
});

// GET /api/kuis/:id/soal?guru_id=1
router.get("/:id/soal", async (req, res) => {
  const guruId = resolveGuruId(req);
  const kuisId = Number(req.params.id);

  if (!guruId || !kuisId) {
    return res.status(400).json({ message: "guru_id dan id kuis wajib valid" });
  }

  try {
    const [kuisRows] = await db.query(
      "SELECT `id`, `guru_id`, `judul`, `bab`, `mapel` FROM `kuis` WHERE `id` = ? AND `guru_id` = ? LIMIT 1",
      [kuisId, guruId],
    );

    if (!kuisRows || kuisRows.length === 0) {
      return res
        .status(404)
        .json({ message: "Kuis tidak ditemukan untuk akun guru ini" });
    }

    const [soalRows] = await db.query(
      "SELECT `id`, `guru_id`, `kuis_id`, `tipe`, `teks`, `bloom`, `kesulitan`, `durasi_detik`, `pembahasan` FROM `soal` WHERE `kuis_id` = ? AND `guru_id` = ? ORDER BY `id` ASC",
      [kuisId, guruId],
    );

    return res.json({
      kuis: kuisRows[0],
      data: soalRows.map((s) => ({
        id: s.id,
        guru_id: s.guru_id,
        kuis_id: s.kuis_id,
        pertanyaan: s.teks,
        teks: s.teks,
        tipe: s.tipe === "isian" ? "essay" : s.tipe,
        jawaban: s.pembahasan || "",
        pembahasan: s.pembahasan || "",
        bloom: s.bloom || "C1",
        kesulitan: s.kesulitan || "mudah",
        durasi_detik: Number(s.durasi_detik) || 30,
      })),
    });
  } catch (err) {
    console.error("GET /api/kuis/:id/soal error:", err);
    return res
      .status(500)
      .json({ message: "Gagal mengambil detail soal dari database" });
  }
});

// POST /api/kuis
router.post("/", async (req, res) => {
  const guruId = resolveGuruId(req);
  const judul = String(req.body?.judul || "").trim();
  const bab = String(req.body?.bab || "Bab Umum").trim();
  const mapel = String(req.body?.mapel || "Matematika").trim();
  const soalList = Array.isArray(req.body?.soal) ? req.body.soal : [];

  if (!guruId) {
    return res.status(400).json({ message: "guru_id wajib disertakan" });
  }
  if (!judul) {
    return res.status(400).json({ message: "Judul kuis wajib diisi" });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [insertKuis] = await conn.query(
      "INSERT INTO `kuis` (`guru_id`, `judul`, `bab`, `mapel`) VALUES (?, ?, ?, ?)",
      [guruId, judul, bab, mapel],
    );

    const kuisId = insertKuis.insertId;
    const soalTersimpan = [];

    for (const item of soalList) {
      const teksSoal = String(item?.pertanyaan ?? item?.teks ?? "").trim();
      if (!teksSoal) continue;

      const tipeDb = mapTipeSoalKeDb(item?.tipe);
      const bloom = ["C1", "C2", "C3", "C4", "C5", "C6"].includes(item?.bloom)
        ? item.bloom
        : "C1";
      const kesulitan = ["mudah", "sedang", "sulit"].includes(item?.kesulitan)
        ? item.kesulitan
        : "mudah";
      const durasiDetik =
        Number(item?.durasi_detik) > 0 ? Number(item.durasi_detik) : 30;
      const pembahasan = item?.jawaban || item?.pembahasan || null;

      const [insertSoal] = await conn.query(
        "INSERT INTO `soal` (`guru_id`, `kuis_id`, `tipe`, `teks`, `bloom`, `kesulitan`, `durasi_detik`, `pembahasan`) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          guruId,
          kuisId,
          tipeDb,
          teksSoal,
          bloom,
          kesulitan,
          durasiDetik,
          pembahasan,
        ],
      );

      soalTersimpan.push({
        ...item,
        id: insertSoal.insertId,
        guru_id: guruId,
        kuis_id: kuisId,
        pertanyaan: teksSoal,
        teks: teksSoal,
      });
    }

    await conn.commit();

    return res.status(201).json({
      message: "Kuis berhasil disimpan ke database",
      data: {
        id: kuisId,
        guru_id: guruId,
        judul,
        bab,
        mapel,
        soal: soalTersimpan,
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error("POST /api/kuis error:", err);
    return res
      .status(500)
      .json({ message: "Gagal menyimpan kuis ke database" });
  } finally {
    conn.release();
  }
});

// DELETE /api/kuis/:id
router.delete("/:id", async (req, res) => {
  const guruId = resolveGuruId(req);
  const kuisId = Number(req.params.id);

  if (!guruId || !kuisId) {
    return res.status(400).json({ message: "Parameter tidak valid" });
  }

  try {
    await db.query("DELETE FROM `soal` WHERE `kuis_id` = ? AND `guru_id` = ?", [
      kuisId,
      guruId,
    ]);
    await db.query("DELETE FROM `kuis` WHERE `id` = ? AND `guru_id` = ?", [
      kuisId,
      guruId,
    ]);
    return res.json({ message: "Kuis berhasil dihapus" });
  } catch (err) {
    console.error("DELETE /api/kuis/:id error:", err);
    return res.status(500).json({ message: "Gagal menghapus kuis" });
  }
});

export default router;
