import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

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
    } = req.body;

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
    res.json({
      id: Number(req.params.id),
      tipe,
      pertanyaan: teksSoal,
      opsi: opsiObj,
      jawaban: jawabanTampil,
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

router.delete("/:id", async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM opsi WHERE soal_id = ?", [req.params.id]);
    await conn.query("DELETE FROM soal WHERE id = ?", [req.params.id]);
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
