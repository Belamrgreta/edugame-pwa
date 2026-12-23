import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

function extractGuruId(req) {
  const raw =
    req.query?.guru_id ??
    req.body?.guru_id ??
    req.headers?.["x-guru-id"] ??
    null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

// GET /api/soal?guru_id=1 -> ambil daftar soal milik guru yang sedang login
router.get("/", async (req, res) => {
  try {
    const guruId = extractGuruId(req);
    if (!guruId) {
      return res.status(400).json({ error: "guru_id wajib disertakan." });
    }

    const [rows] = await db.query(
      "SELECT * FROM soal WHERE guru_id = ? ORDER BY id DESC",
      [guruId],
    );

    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/soal -> simpan soal baru dengan guru_id yang sedang login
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
    const teksSoal = String(pertanyaan ?? teks ?? "").trim();
    const tipeDb = tipe === "essay" ? "isian" : tipe;

    if (!guruId) {
      await conn.rollback();
      return res.status(400).json({ error: "guru_id wajib disertakan." });
    }

    if (!teksSoal) {
      await conn.rollback();
      return res.status(400).json({ error: "Pertanyaan soal wajib diisi." });
    }

    const bloomDb = bloom || "C1";
    const kesulitanDb = kesulitan || "mudah";
    const durasiDb = Number(durasi_detik) || 30;
    const pembahasanDb =
      tipeDb === "isian" ? jawaban || pembahasan || null : (pembahasan ?? null);

    const [result] = await conn.query(
      "INSERT INTO soal (guru_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [guruId, tipeDb, teksSoal, bloomDb, kesulitanDb, durasiDb, pembahasanDb],
    );

    const soalId = result.insertId;
    let opsiObj = null;
    let jawabanTampil = jawaban || pembahasanDb || "-";

    if (tipeDb === "pilihan_ganda" && opsi && typeof opsi === "object") {
      opsiObj = {};
      const hurufKunci =
        typeof jawaban === "string" && jawaban.includes(".")
          ? jawaban.split(".")[0].trim().toUpperCase()
          : "A";

      for (const huruf of ["A", "B", "C", "D"]) {
        if (opsi[huruf] !== undefined && opsi[huruf] !== null) {
          const teksOpsi = String(opsi[huruf]).trim();
          const isKunci = huruf === hurufKunci;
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
      guru_id: guruId,
      tipe,
      pertanyaan: teksSoal,
      opsi: opsiObj,
      jawaban: jawabanTampil,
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

    const bloomDb = bloom || current.bloom;
    const kesulitanDb = kesulitan || current.kesulitan;
    const durasiDb = Number(durasi_detik) || current.durasi_detik;
    const pembahasanDb =
      tipeDb === "isian"
        ? jawaban || pembahasan || current.pembahasan
        : (pembahasan ?? current.pembahasan);

    await conn.query(
      "UPDATE soal SET tipe = ?, teks = ?, bloom = ?, kesulitan = ?, durasi_detik = ?, pembahasan = ? WHERE id = ?",
      [
        tipeDb,
        teksSoal,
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

    if (tipeDb === "pilihan_ganda" && opsi && typeof opsi === "object") {
      opsiObj = {};
      const hurufKunci =
        typeof jawaban === "string" && jawaban.includes(".")
          ? jawaban.split(".")[0].trim().toUpperCase()
          : "A";

      for (const huruf of ["A", "B", "C", "D"]) {
        if (opsi[huruf] !== undefined && opsi[huruf] !== null) {
          const teksOpsi = String(opsi[huruf]).trim();
          const isKunci = huruf === hurufKunci;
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
      guru_id: current.guru_id ?? guruId,
      tipe,
      pertanyaan: teksSoal,
      opsi: opsiObj,
      jawaban: jawabanTampil,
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
