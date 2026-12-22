import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT
         s.id,
         s.judul,
         s.bab,
         s.mode,
         s.template,
         s.kelas,
         s.jadwal,
         s.status,
         s.kuis_id,
         s.created_at,
         COALESCE(COUNT(ps.id), 0) AS jumlah_peserta,
         COALESCE(ROUND(AVG(ps.poin)), 0) AS rata_rata_skor
       FROM sesi_game s
       LEFT JOIN peserta_sesi ps ON ps.sesi_id = s.id
       GROUP BY s.id
       ORDER BY s.id DESC`,
    );

    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/analitik", async (req, res) => {
  const { kelas = "Semua", kuis = "Semua kuis", periode = "Semua" } = req.query;

  try {
    const whereClauses = [];
    const params = [];

    if (kelas && kelas !== "Semua") {
      whereClauses.push("s.kelas = ?");
      params.push(kelas);
    }

    if (kuis && kuis !== "Semua kuis" && kuis !== "Semua") {
      whereClauses.push("(s.judul = ? OR s.bab = ?)");
      params.push(kuis, kuis);
    }

    if (periode && periode !== "Semua") {
      whereClauses.push(
        "(DATE_FORMAT(s.created_at, '%M %Y') = ? OR s.jadwal LIKE ?)",
      );
      params.push(periode, `%${periode}%`);
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    // 1. Ringkasan sesi & peserta dari sesi_game + peserta_sesi
    const [sesiRows] = await db.query(
      `SELECT
         COUNT(DISTINCT s.id) AS total_sesi,
         COALESCE(ROUND(AVG(ps.poin)), 0) AS rata_rata_skor,
         COUNT(ps.id) AS total_partisipasi,
         COUNT(DISTINCT ps.siswa_id) AS siswa_aktif
       FROM sesi_game s
       LEFT JOIN peserta_sesi ps ON ps.sesi_id = s.id
       ${whereSql}`,
      params,
    );

    const [totalSiswaRows] = await db.query(
      "SELECT COUNT(*) AS total_siswa FROM siswa",
    );

    const ringkasanDb = sesiRows[0] || {};
    const totalSiswa = Number(totalSiswaRows[0]?.total_siswa) || 0;
    const siswaAktif = Number(ringkasanDb.siswa_aktif) || 0;
    const partisipasiPersen =
      totalSiswa > 0 ? `${Math.round((siswaAktif / totalSiswa) * 100)}%` : "0%";

    // 2. Siswa perlu perhatian dari peserta_sesi + siswa
    let siswaPerluPerhatian = [];
    try {
      const [perhatianRows] = await db.query(
        `SELECT
           ps.siswa_id,
           COALESCE(sw.nama, sw.nama_siswa, CONCAT('Siswa #', ps.siswa_id)) AS nama,
           COALESCE(ROUND(AVG(ps.poin)), 0) AS rata_poin,
           SUM(CASE WHEN ps.tereliminasi = 1 THEN 1 ELSE 0 END) AS jumlah_eliminasi,
           COUNT(ps.id) AS jumlah_sesi
         FROM peserta_sesi ps
         JOIN sesi_game s ON s.id = ps.sesi_id
         LEFT JOIN siswa sw ON sw.id = ps.siswa_id
         ${whereSql}
         GROUP BY ps.siswa_id, nama
         ORDER BY rata_poin ASC, jumlah_eliminasi DESC
         LIMIT 4`,
        params,
      );

      siswaPerluPerhatian = perhatianRows.map((row) => {
        const parts = String(row.nama || "Siswa")
          .trim()
          .split(/\s+/)
          .slice(0, 2);
        const inisial =
          parts.map((p) => p[0]?.toUpperCase() || "").join("") || "SW";

        const catatan =
          Number(row.jumlah_eliminasi) > 0
            ? `Tereliminasi pada ${row.jumlah_eliminasi} sesi`
            : `Rata-rata poin ${row.rata_poin} dari ${row.jumlah_sesi} sesi`;

        return {
          inisial,
          nama: row.nama,
          catatan,
          nilai: String(row.rata_poin ?? "—"),
        };
      });
    } catch {
      siswaPerluPerhatian = [];
    }

    // 3. Bloom & soal tersulit (aman bila tabel jawaban/soal belum lengkap)
    const bloomDefault = [
      { level: "C1", persen: 0, rendah: false },
      { level: "C2", persen: 0, rendah: false },
      { level: "C3", persen: 0, rendah: false },
      { level: "C4", persen: 0, rendah: true },
      { level: "C5", persen: 0, rendah: true },
    ];

    let bloomData = bloomDefault;
    let soalPalingSulit = [];

    try {
      const [bloomRows] = await db.query(
        `SELECT
           UPPER(COALESCE(so.level_bloom, so.bloom, so.tingkat_bloom, 'C3')) AS level_bloom,
           ROUND(AVG(CASE WHEN j.benar = 1 OR j.is_correct = 1 THEN 100 ELSE 0 END)) AS persen_benar
         FROM jawaban j
         JOIN soal so ON so.id = j.soal_id
         JOIN sesi_game s ON s.id = j.sesi_id
         ${whereSql}
         GROUP BY level_bloom`,
      );

      if (bloomRows.length > 0) {
        const mapBloom = new Map(
          bloomRows.map((r) => [r.level_bloom, Number(r.persen_benar) || 0]),
        );
        bloomData = ["C1", "C2", "C3", "C4", "C5"].map((lvl) => {
          const persen = mapBloom.get(lvl) ?? 0;
          return {
            level: lvl,
            persen,
            rendah: (lvl === "C4" || lvl === "C5") && persen < 60,
          };
        });
      }
    } catch {
      bloomData = bloomDefault;
    }

    try {
      const [soalRows] = await db.query(
        `SELECT
           so.id,
           COALESCE(so.pertanyaan, so.teks_soal, so.soal, CONCAT('Soal #', so.id)) AS soal,
           UPPER(COALESCE(so.level_bloom, so.bloom, so.tingkat_bloom, 'C3')) AS bloom,
           ROUND(AVG(CASE WHEN j.benar = 1 OR j.is_correct = 1 THEN 100 ELSE 0 END)) AS persen_benar,
           SUBSTRING_INDEX(
             GROUP_CONCAT(CASE WHEN (j.benar = 0 OR j.is_correct = 0) AND j.jawaban_siswa IS NOT NULL THEN j.jawaban_siswa END SEPARATOR ', '),
             ',',
             1
           ) AS pengecoh
         FROM jawaban j
         JOIN soal so ON so.id = j.soal_id
         JOIN sesi_game s ON s.id = j.sesi_id
         ${whereSql}
         GROUP BY so.id, soal, bloom
         ORDER BY persen_benar ASC
         LIMIT 5`,
      );

      soalPalingSulit = soalRows.map((r) => ({
        id: r.id,
        soal: r.soal,
        bloom: r.bloom,
        benar: `${Number(r.persen_benar) || 0}%`,
        pengecoh: r.pengecoh || "Belum ada catatan pengecoh",
      }));
    } catch {
      soalPalingSulit = [];
    }

    const c4 = bloomData.find((b) => b.level === "C4")?.persen ?? 0;
    const c5 = bloomData.find((b) => b.level === "C5")?.persen ?? 0;
    const hotsAvg = Math.round((c4 + c5) / 2);

    return res.json({
      data: {
        sesiDimainkan: Number(ringkasanDb.total_sesi) || 0,
        subSesi: `${Number(ringkasanDb.total_partisipasi) || 0} entri peserta`,
        rataRataSkor: Number(ringkasanDb.rata_rata_skor) || 0,
        subSkor: "Dari tabel peserta_sesi",
        partisipasi: partisipasiPersen,
        subPartisipasi: `${siswaAktif} dari ${totalSiswa} siswa aktif`,
        akurasiHots: `${hotsAvg}%`,
        subHots: hotsAvg < 60 ? "Di bawah target 60%" : "Memenuhi target 60%",
        bloom: bloomData,
        saran:
          hotsAvg < 60
            ? "Saran: tambah 2–3 soal C4–C5 per sesi, dan diskusikan pengecoh terbanyak bersama siswa."
            : "Capaian soal HOTS sudah baik, pertahankan variasi soal analisis.",
        siswaPerluPerhatian,
        soalPalingSulit,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.get("/:sesiId/peserta", async (req, res) => {
  const { sesiId } = req.params;
  try {
    try {
      const [rows] = await db.query(
        `SELECT
           ps.id,
           ps.sesi_id,
           ps.siswa_id,
           COALESCE(sw.nama, sw.nama_siswa, CONCAT('Siswa #', ps.siswa_id)) AS nama_siswa,
           ps.tim,
           COALESCE(ps.poin, 0) AS poin,
           COALESCE(ps.tereliminasi, 0) AS tereliminasi
         FROM peserta_sesi ps
         LEFT JOIN siswa sw ON sw.id = ps.siswa_id
         WHERE ps.sesi_id = ?
         ORDER BY ps.poin DESC, ps.id ASC`,
        [sesiId],
      );
      return res.json({ data: rows });
    } catch {
      const [rows] = await db.query(
        `SELECT
           id,
           sesi_id,
           siswa_id,
           CONCAT('Siswa #', siswa_id) AS nama_siswa,
           tim,
           COALESCE(poin, 0) AS poin,
           COALESCE(tereliminasi, 0) AS tereliminasi
         FROM peserta_sesi
         WHERE sesi_id = ?
         ORDER BY poin DESC, id ASC`,
        [sesiId],
      );
      return res.json({ data: rows });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
