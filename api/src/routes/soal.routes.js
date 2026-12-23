import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

function extractGuruId(req) {
  const raw =
    req.query?.guru_id ??
    req.body?.guru_id ??
    req.body?.guruId ??
    req.headers?.["x-guru-id"] ??
    null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function extractKuisId(req) {
  const raw =
    req.body?.kuis_id ??
    req.body?.kuisId ??
    req.body?.quiz_id ??
    req.body?.quizId ??
    req.query?.kuis_id ??
    null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function extractHurufKunci(body) {
  const direct = String(body?.kunci_jawaban ?? body?.kunci ?? "")
    .trim()
    .toUpperCase();
  if (["A", "B", "C", "D"].includes(direct)) return direct;

  const jawaban = String(body?.jawaban ?? "").trim();
  if (jawaban.includes(".")) {
    const prefix = jawaban.split(".")[0].trim().toUpperCase();
    if (["A", "B", "C", "D"].includes(prefix)) return prefix;
  }
  if (["A", "B", "C", "D"].includes(jawaban.toUpperCase())) {
    return jawaban.toUpperCase();
  }
  return "A";
}

// GET /api/soal?guru_id=1 -> ambil daftar soal milik guru yang sedang login
router.get("/", async (req, res) => {
  try {
    const guruId = extractGuruId(req);
    if (!guruId) {
      return res.status(400).json({ error: "guru_id wajib disertakan." });
    }

    const kuisIdRaw = req.query?.kuis_id;
    const kuisId = Number(kuisIdRaw);

    let sql = "SELECT * FROM soal WHERE guru_id = ?";
    const params = [guruId];

    if (kuisIdRaw !== undefined && Number.isInteger(kuisId) && kuisId > 0) {
      sql += " AND kuis_id = ?";
      params.push(kuisId);
    }

    sql += " ORDER BY id DESC";

    const [rows] = await db.query(sql, params);
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/soal -> simpan soal baru dengan kuis_id & guru_id
router.post("/", async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const {
      pertanyaan,
      teks,
      tipe = "pilihan_ganda",
      opsi = null,
      jawaban = "",
      pembahasan = null,
      bloom = "C1",
      kesulitan = "mudah",
      durasi_detik = 30,
    } = req.body || {};

    const guruId = extractGuruId(req);
    const kuisId = extractKuisId(req);
    const teksSoal = String(pertanyaan ?? teks ?? "").trim();
    const tipeDb = tipe === "essay" ? "isian" : tipe;

    if (!guruId) {
      await conn.rollback();
      return res.status(400).json({ error: "guru_id wajib disertakan." });
    }

    if (!kuisId) {
      await conn.rollback();
      return res.status(400).json({ error: "kuis_id wajib disertakan." });
    }

    if (!teksSoal) {
      await conn.rollback();
      return res.status(400).json({ error: "Pertanyaan soal wajib diisi." });
    }

    const [kuisRows] = await conn.query(
      "SELECT id FROM kuis WHERE id = ? LIMIT 1",
      [kuisId],
    );
    if (kuisRows.length === 0) {
      await conn.rollback();
      return res
        .status(404)
        .json({ error: `Kuis dengan id ${kuisId} tidak ditemukan.` });
    }

    const bloomDb = String(bloom || "C1").trim() || "C1";
    const kesulitanDb = String(kesulitan || "mudah").trim() || "mudah";
    const durasiDb = Math.max(5, Number(durasi_detik) || 30);
    const pembahasanDb =
      tipeDb === "isian" ? jawaban || pembahasan || null : (pembahasan ?? null);

    const [result] = await conn.query(
      `INSERT INTO soal (
        kuis_id,
        guru_id,
        tipe,
        teks,
        bloom,
        kesulitan,
        durasi_detik,
        pembahasan
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        kuisId,
        guruId,
        tipeDb,
        teksSoal,
        bloomDb,
        kesulitanDb,
        durasiDb,
        pembahasanDb,
      ],
    );

    const soalId = result.insertId;
    let opsiObj = null;
    let jawabanTampil = jawaban || pembahasanDb || "-";
    const hurufKunci = extractHurufKunci(req.body);

    if (tipeDb === "pilihan_ganda" && opsi && typeof opsi === "object") {
      opsiObj = {};

      for (const huruf of ["A", "B", "C", "D"]) {
        if (opsi[huruf] !== undefined && opsi[huruf] !== null) {
          const teksOpsi = String(opsi[huruf]).trim();
          const isKunci = huruf === hurufKunci ? 1 : 0;
          opsiObj[huruf] = teksOpsi;
          if (isKunci) {
            jawabanTampil = `${huruf}. ${teksOpsi}`;
          }

          await conn.query(
            "INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)",
            [soalId, huruf, teksOpsi, isKunci],
          );
        }
      }
    }

    await conn.commit();
    return res.status(201).json({
      id: soalId,
      kuis_id: kuisId,
      guru_id: guruId,
      tipe,
      pertanyaan: teksSoal,
      opsi: opsiObj,
      kunci_jawaban: tipeDb === "pilihan_ganda" ? hurufKunci : null,
      jawaban: jawabanTampil,
      pembahasan: pembahasanDb,
      bloom: bloomDb,
      kesulitan: kesulitanDb,
      durasi_detik: durasiDb,
    });
  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /api/soal/:id -> perbarui soal milik guru terkait
router.put("/:id", async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const {
      pertanyaan,
      teks,
      tipe = "pilihan_ganda",
      opsi = null,
      jawaban = "",
      pembahasan = null,
      bloom,
      kesulitan,
      durasi_detik,
    } = req.body || {};

    const guruId = extractGuruId(req);
    const kuisIdBaru = extractKuisId(req);
    const teksSoal = String(pertanyaan ?? teks ?? "").trim();
    const tipeDb = tipe === "essay" ? "isian" : tipe;

    const [existingRows] = await conn.query("SELECT * FROM soal WHERE id = ?", [
      req.params.id,
    ]);
    if (existingRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Soal tidak ditemukan." });
    }

    const current = existingRows[0];
    if (guruId && current.guru_id && Number(current.guru_id) !== guruId) {
      await conn.rollback();
      return res
        .status(403)
        .json({ error: "Anda tidak berhak mengubah soal milik guru lain." });
    }

    const kuisIdFinal = kuisIdBaru ?? current.kuis_id;
    const bloomDb = bloom || current.bloom;
    const kesulitanDb = kesulitan || current.kesulitan;
    const durasiDb = Math.max(
      5,
      Number(durasi_detik) || current.durasi_detik || 30,
    );
    const pembahasanDb =
      tipeDb === "isian"
        ? jawaban || pembahasan || current.pembahasan
        : (pembahasan ?? current.pembahasan);

    await conn.query(
      `UPDATE soal
       SET kuis_id = ?, tipe = ?, teks = ?, bloom = ?, kesulitan = ?, durasi_detik = ?, pembahasan = ?
       WHERE id = ?`,
      [
        kuisIdFinal,
        tipeDb,
        teksSoal || current.teks,
        bloomDb,
        kesulitanDb,
        durasiDb,
        pembahasanDb,
        req.params.id,
      ],
    );

    await conn.query("DELETE FROM opsi WHERE soal_id = ?", [req.params.id]);

    let opsiObj = null;
    let jawabanTampil = jawaban || pembahasanDb || "-";
    const hurufKunci = extractHurufKunci(req.body);

    if (tipeDb === "pilihan_ganda" && opsi && typeof opsi === "object") {
      opsiObj = {};

      for (const huruf of ["A", "B", "C", "D"]) {
        if (opsi[huruf] !== undefined && opsi[huruf] !== null) {
          const teksOpsi = String(opsi[huruf]).trim();
          const isKunci = huruf === hurufKunci ? 1 : 0;
          opsiObj[huruf] = teksOpsi;
          if (isKunci) {
            jawabanTampil = `${huruf}. ${teksOpsi}`;
          }

          await conn.query(
            "INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)",
            [req.params.id, huruf, teksOpsi, isKunci],
          );
        }
      }
    }

    await conn.commit();
    return res.json({
      id: Number(req.params.id),
      kuis_id: kuisIdFinal,
      guru_id: current.guru_id ?? guruId,
      tipe,
      pertanyaan: teksSoal || current.teks,
      opsi: opsiObj,
      kunci_jawaban: tipeDb === "pilihan_ganda" ? hurufKunci : null,
      jawaban: jawabanTampil,
      pembahasan: pembahasanDb,
      bloom: bloomDb,
      kesulitan: kesulitanDb,
      durasi_detik: durasiDb,
    });
  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// DELETE /api/soal/:id -> hapus soal dan opsinya
router.delete("/:id", async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const guruId = extractGuruId(req);
    const [existingRows] = await conn.query("SELECT * FROM soal WHERE id = ?", [
      req.params.id,
    ]);
    if (existingRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Soal tidak ditemukan." });
    }

    const current = existingRows[0];
    if (guruId && current.guru_id && Number(current.guru_id) !== guruId) {
      await conn.rollback();
      return res
        .status(403)
        .json({ error: "Anda tidak berhak menghapus soal milik guru lain." });
    }

    await conn.query("DELETE FROM opsi WHERE soal_id = ?", [req.params.id]);
    await conn.query("DELETE FROM soal WHERE id = ?", [req.params.id]);

    await conn.commit();
    return res.json({ deleted: true });
  } catch (err) {
    await conn.rollback();
    return res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;
