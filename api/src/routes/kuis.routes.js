import { Router } from "express";
import { db } from "../config/db.js";
import { resolveGuruId } from "../utils/helpers.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const guruId = await resolveGuruId(req);
    const [kuisRows] = await db.query(
      "SELECT * FROM kuis WHERE guru_id = ? ORDER BY id DESC",
      [guruId],
    );

    if (kuisRows.length === 0) {
      return res.json([]);
    }

    const kuisIds = kuisRows.map((k) => k.id);
    const [soalRows] = await db.query(
      `SELECT * FROM soal WHERE kuis_id IN (${kuisIds.map(() => "?").join(",")}) ORDER BY id ASC`,
      kuisIds,
    );

    const soalIds = soalRows.map((s) => s.id);
    let opsiRows = [];
    if (soalIds.length > 0) {
      const [rows] = await db.query(
        `SELECT * FROM opsi WHERE soal_id IN (${soalIds.map(() => "?").join(",")}) ORDER BY huruf ASC`,
        soalIds,
      );
      opsiRows = rows;
    }

    const hasil = kuisRows.map((k) => {
      const daftarSoal = soalRows
        .filter((s) => s.kuis_id === k.id)
        .map((s) => {
          const opsiSoal = opsiRows.filter((o) => o.soal_id === s.id);
          let opsiObj = null;
          let kunciOpsi = null;

          if (opsiSoal.length > 0) {
            opsiObj = {};
            for (const o of opsiSoal) {
              opsiObj[o.huruf] = o.teks;
              if (o.is_kunci) {
                kunciOpsi = `${o.huruf}. ${o.teks}`;
              }
            }
          }

          return {
            id: s.id,
            tipe: s.tipe === "isian" ? "essay" : s.tipe,
            pertanyaan: s.teks,
            opsi: opsiObj,
            jawaban: kunciOpsi || s.pembahasan || "-",
            bloom: s.bloom,
            kesulitan: s.kesulitan,
            durasi_detik: s.durasi_detik,
          };
        });

      return {
        id: k.id,
        guru_id: k.guru_id,
        judul: k.judul,
        bab: k.bab || "Bab Umum",
        mapel: k.mapel || "Matematika",
        kelas_sasaran: k.kelas_sasaran || "",
        status: k.status || "siap",
        soal: daftarSoal,
      };
    });

    res.json(hasil);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const guruId = await resolveGuruId(req);
    const {
      judul,
      bab = "Bab Umum",
      mapel = "Matematika",
      kelas_sasaran = null,
      status = "siap",
      soal = [],
    } = req.body;

    const [kuisRes] = await conn.query(
      "INSERT INTO kuis (guru_id, judul, mapel, bab, kelas_sasaran, status) VALUES (?, ?, ?, ?, ?, ?)",
      [guruId, judul.trim(), mapel, bab.trim(), kelas_sasaran, status],
    );

    const kuisId = kuisRes.insertId;
    const soalTersimpan = [];

    for (const item of soal) {
      const tipeDb =
        item.tipe === "essay" ? "isian" : item.tipe || "pilihan_ganda";
      const teksSoal = item.pertanyaan || item.teks || "";
      const bloomDb = item.bloom || "C1";
      const kesulitanDb = item.kesulitan || "mudah";
      const durasiDb = Number(item.durasi_detik) || 30;
      const pembahasanDb =
        tipeDb === "isian"
          ? item.jawaban || item.pembahasan || ""
          : item.pembahasan || null;

      const [soalRes] = await conn.query(
        "INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          kuisId,
          tipeDb,
          teksSoal.trim(),
          bloomDb,
          kesulitanDb,
          durasiDb,
          pembahasanDb,
        ],
      );

      const soalId = soalRes.insertId;
      let opsiObj = null;
      let jawabanTampil = item.jawaban || "-";

      if (
        tipeDb === "pilihan_ganda" &&
        item.opsi &&
        typeof item.opsi === "object"
      ) {
        opsiObj = {};
        const hurufKunci =
          typeof item.jawaban === "string" && item.jawaban.includes(".")
            ? item.jawaban.split(".")[0].trim().toUpperCase()
            : "A";

        for (const huruf of ["A", "B", "C", "D"]) {
          if (item.opsi[huruf] !== undefined && item.opsi[huruf] !== null) {
            const teksOpsi = String(item.opsi[huruf]).trim();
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

      soalTersimpan.push({
        id: soalId,
        tipe: item.tipe || "pilihan_ganda",
        pertanyaan: teksSoal.trim(),
        opsi: opsiObj,
        jawaban: jawabanTampil,
      });
    }

    await conn.commit();
    res.status(201).json({
      id: kuisId,
      guru_id: guruId,
      judul: judul.trim(),
      bab: bab.trim(),
      mapel,
      kelas_sasaran: kelas_sasaran || "",
      status,
      soal: soalTersimpan,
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
    const [soalRows] = await conn.query(
      "SELECT id FROM soal WHERE kuis_id = ?",
      [req.params.id],
    );
    if (soalRows.length > 0) {
      const soalIds = soalRows.map((s) => s.id);
      await conn.query(
        `DELETE FROM opsi WHERE soal_id IN (${soalIds.map(() => "?").join(",")})`,
        soalIds,
      );
      await conn.query("DELETE FROM soal WHERE kuis_id = ?", [req.params.id]);
    }
    await conn.query("DELETE FROM kuis WHERE id = ?", [req.params.id]);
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
