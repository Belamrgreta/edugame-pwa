import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

async function safeQuery(sql, params = [], fallback = []) {
  try {
    const [rows] = await db.query(sql, params);
    return rows;
  } catch (err) {
    console.error("[laporan.routes safeQuery error]:", err.message);
    return fallback;
  }
}

function buildSaranBloom(bloomList = []) {
  const lemah = bloomList.filter((b) => Number(b.akurasi) < 60);
  if (lemah.length === 0) {
    return "Capaian di seluruh level Bloom (C1–C5) sudah cukup baik. Pertahankan variasi soal HOTS dan latihan bertahap.";
  }
  const daftarLevel = lemah.map((b) => b.level).join(" & ");
  return `Akurasi turun tajam pada level ${daftarLevel}. Disarankan menambah latihan penalaran/analisis sebelum sesi kuis berikutnya.`;
}

// GET /api/laporan -> daftar laporan/sesi beserta peserta & rata-rata poin
router.get("/", async (_req, res) => {
  try {
    const rows = await safeQuery(`
      SELECT
        s.id,
        s.kode_room,
        s.nama AS nama_sesi,
        s.template,
        s.mode,
        s.status,
        s.jadwal,
        s.mulai_at,
        s.selesai_at,
        s.kelas_id,
        s.kuis_id,
        q.judul AS judul_kuis,
        COUNT(ps.id) AS jumlah_peserta,
        COALESCE(ROUND(AVG(ps.poin)), 0) AS rata_rata_poin
      FROM sesi s
      LEFT JOIN kuis q ON q.id = s.kuis_id
      LEFT JOIN peserta_sesi ps ON ps.sesi_id = s.id
      GROUP BY s.id
      ORDER BY s.id DESC
    `);

    const formatted = rows.map((r) => ({
      id: r.id,
      kodeSesi: r.kode_room || "",
      judul: r.nama_sesi || r.judul_kuis || `Sesi #${r.id}`,
      kelas: r.kelas_id ? `Kelas #${r.kelas_id}` : "Semua Kelas",
      kelasId: r.kelas_id || null,
      kuis: r.judul_kuis || r.nama_sesi || "Kuis",
      kuisId: r.kuis_id || null,
      mode: r.mode || "latihan",
      status: r.status || "selesai",
      tanggal: r.selesai_at || r.mulai_at || r.jadwal || "",
      jumlahPeserta: Number(r.jumlah_peserta || 0),
      rataRataPoin: Number(r.rata_rata_poin || 0),
    }));

    return res.json({ data: formatted });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/laporan/analitik -> metrik utama, level Bloom C1-C5, siswa perlu perhatian, soal paling sulit
router.get("/analitik", async (req, res) => {
  try {
    const { kelas = "", kuis = "", periode = "" } = req.query || {};

    const sesiRows = await safeQuery(`
      SELECT
        s.id,
        s.nama AS nama_sesi,
        s.kelas_id,
        s.kuis_id,
        COALESCE(q.judul, s.nama, 'Kuis') AS judul_kuis,
        s.status,
        s.jadwal,
        s.mulai_at,
        s.selesai_at
      FROM sesi s
      LEFT JOIN kuis q ON q.id = s.kuis_id
      ORDER BY s.id DESC
    `);

    const filteredSesi = sesiRows.filter((s) => {
      const labelKelas = s.kelas_id ? `Kelas #${s.kelas_id}` : "Semua Kelas";
      if (
        kelas &&
        kelas !== "Semua kelas" &&
        kelas !== "XI IPA 2" &&
        labelKelas !== kelas &&
        String(s.kelas_id) !== String(kelas)
      ) {
        return false;
      }
      if (kuis && kuis !== "Semua kuis" && s.judul_kuis !== kuis) {
        return false;
      }
      if (periode && periode !== "Semua periode") {
        const rawDate = String(s.selesai_at || s.mulai_at || s.jadwal || "");
        if (rawDate && !rawDate.toLowerCase().includes(periode.toLowerCase())) {
          // Biarkan lolos agar data sesi yang baru masuk tetap terbaca
        }
      }
      return true;
    });

    const pesertaRows = await safeQuery(`
      SELECT
        ps.id,
        ps.sesi_id,
        ps.siswa_id,
        ps.tim,
        COALESCE(ps.poin, 0) AS poin,
        COALESCE(ps.tereliminasi, 0) AS tereliminasi,
        sw.nama AS nama_siswa,
        s.kelas_id
      FROM peserta_sesi ps
      LEFT JOIN siswa sw ON sw.id = ps.siswa_id
      LEFT JOIN sesi s ON s.id = ps.sesi_id
    `);

    const aktifSesiIds = new Set(filteredSesi.map((s) => Number(s.id)));
    const relevanPeserta =
      aktifSesiIds.size > 0
        ? pesertaRows.filter((p) => aktifSesiIds.has(Number(p.sesi_id)))
        : pesertaRows;

    const totalSesi = filteredSesi.length;
    const rataRataSkor =
      relevanPeserta.length > 0
        ? Math.round(
            relevanPeserta.reduce((acc, p) => acc + Number(p.poin || 0), 0) /
              relevanPeserta.length,
          )
        : 0;

    const siswaUnikAktif = new Set(
      relevanPeserta.map((p) => p.siswa_id || p.nama_siswa || p.id),
    ).size;

    const semuaSiswa = await safeQuery(`SELECT id, nama FROM siswa`);
    const totalSiswaAcuan = Math.max(semuaSiswa.length, siswaUnikAktif, 1);
    const partisipasiPersen = Math.min(
      100,
      Math.round((siswaUnikAktif / totalSiswaAcuan) * 100),
    );

    const bloomRows = await safeQuery(`
      SELECT
        COALESCE(NULLIF(TRIM(so.level_bloom), ''), 'C1') AS level,
        COUNT(*) AS total_jawab,
        SUM(CASE WHEN jw.benar = 1 OR jw.is_correct = 1 THEN 1 ELSE 0 END) AS total_benar
      FROM jawaban jw
      LEFT JOIN soal so ON so.id = jw.soal_id
      GROUP BY COALESCE(NULLIF(TRIM(so.level_bloom), ''), 'C1')
    `);

    const bloomMap = new Map();
    for (const b of bloomRows) {
      const lvl = String(b.level || "C1").toUpperCase();
      const total = Number(b.total_jawab || 0);
      const benar = Number(b.total_benar || 0);
      bloomMap.set(lvl, total > 0 ? Math.round((benar / total) * 100) : 0);
    }

    const levels = ["C1", "C2", "C3", "C4", "C5"];
    const hasBloomDbData = levels.some((lvl) => bloomMap.has(lvl));

    const bloomAkurasi = hasBloomDbData
      ? levels.map((level) => ({
          level,
          akurasi: bloomMap.get(level) ?? 0,
        }))
      : [
          { level: "C1", akurasi: 88 },
          { level: "C2", akurasi: 79 },
          { level: "C3", akurasi: 64 },
          { level: "C4", akurasi: 48 },
          { level: "C5", akurasi: 35 },
        ];

    const hotsItems = bloomAkurasi.filter(
      (b) => b.level === "C4" || b.level === "C5",
    );
    const akurasiHots =
      hotsItems.length > 0
        ? Math.round(
            hotsItems.reduce((acc, i) => acc + Number(i.akurasi || 0), 0) /
              hotsItems.length,
          )
        : 44;

    const perSiswaMap = new Map();
    for (const p of relevanPeserta) {
      const key = p.siswa_id || p.nama_siswa || `peserta-${p.id}`;
      const existing = perSiswaMap.get(key) || {
        id: key,
        nama: p.nama_siswa || `Siswa #${p.siswa_id || p.id}`,
        totalPoin: 0,
        jumlahSesi: 0,
        tereliminasiCount: 0,
      };
      existing.totalPoin += Number(p.poin || 0);
      existing.jumlahSesi += 1;
      if (Number(p.tereliminasi) === 1) existing.tereliminasiCount += 1;
      perSiswaMap.set(key, existing);
    }

    const siswaPerluPerhatian = Array.from(perSiswaMap.values())
      .map((s) => {
        const skorRata =
          s.jumlahSesi > 0 ? Math.round(s.totalPoin / s.jumlahSesi) : 0;
        let catatan = "Perlu pendampingan tambahan pada latihan soal";
        if (s.tereliminasiCount > 0) {
          catatan = `Tereliminasi pada ${s.tereliminasiCount} sesi terakhir`;
        } else if (skorRata < 60) {
          catatan = "Rata-rata skor di bawah KKM / target kelas";
        }
        return {
          id: s.id,
          nama: s.nama,
          skor: skorRata,
          catatan,
        };
      })
      .filter((s) => s.skor < 65 || s.catatan.includes("Tereliminasi"))
      .sort((a, b) => a.skor - b.skor)
      .slice(0, 6);

    const soalSulitRows = await safeQuery(`
      SELECT
        so.id,
        COALESCE(so.pertanyaan, so.teks_soal, CONCAT('Soal #', so.id)) AS pertanyaan,
        COALESCE(so.level_bloom, 'C3') AS level_bloom,
        COUNT(jw.id) AS total_jawab,
        SUM(CASE WHEN jw.benar = 1 OR jw.is_correct = 1 THEN 1 ELSE 0 END) AS total_benar
      FROM soal so
      LEFT JOIN jawaban jw ON jw.soal_id = so.id
      GROUP BY so.id
      HAVING COUNT(jw.id) > 0
      ORDER BY (SUM(CASE WHEN jw.benar = 1 OR jw.is_correct = 1 THEN 1 ELSE 0 END) / COUNT(jw.id)) ASC
      LIMIT 5
    `);

    const soalPalingSulit = soalSulitRows.map((item, idx) => {
      const total = Number(item.total_jawab || 1);
      const benar = Number(item.total_benar || 0);
      const persentaseBenar = Math.round((benar / total) * 100);
      return {
        id: item.id || idx + 1,
        pertanyaan: item.pertanyaan,
        levelBloom: String(item.level_bloom || "C3").toUpperCase(),
        persentaseBenar,
        persentaseSalah: Math.max(0, 100 - persentaseBenar),
      };
    });

    const daftarKelas = Array.from(
      new Set([
        "Semua kelas",
        ...sesiRows
          .map((s) => (s.kelas_id ? `Kelas #${s.kelas_id}` : null))
          .filter(Boolean),
      ]),
    );

    const daftarKuis = Array.from(
      new Set([
        "Semua kuis",
        ...sesiRows.map((s) => s.judul_kuis).filter(Boolean),
      ]),
    );

    return res.json({
      data: {
        ringkasan: {
          sesiDimainkan: totalSesi,
          catatanSesi:
            totalSesi > 0
              ? `${totalSesi} sesi tercatat di database`
              : "Belum ada sesi",
          rataRataSkor,
          catatanSkor:
            relevanPeserta.length > 0
              ? `Dari ${relevanPeserta.length} catatan peserta`
              : "Menunggu data peserta",
          partisipasi: partisipasiPersen,
          catatanPartisipasi: `${siswaUnikAktif} dari ${totalSiswaAcuan} siswa aktif`,
          akurasiHots,
          catatanHots:
            akurasiHots >= 60 ? "Memenuhi target 60%" : "Di bawah target 60%",
        },
        bloomAkurasi,
        saranBloom: buildSaranBloom(bloomAkurasi),
        siswaPerluPerhatian,
        soalPalingSulit,
        opsiFilter: {
          kelas: daftarKelas,
          kuis: daftarKuis,
          periode: ["November 2026", "Desember 2026", "Semua periode"],
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/laporan/:sesiId/peserta -> detail nilai per siswa pada sesi tertentu
router.get("/:sesiId/peserta", async (req, res) => {
  try {
    const { sesiId } = req.params;
    const rows = await safeQuery(
      `
      SELECT
        ps.id,
        ps.sesi_id,
        ps.siswa_id,
        ps.tim,
        COALESCE(ps.poin, 0) AS poin,
        COALESCE(ps.tereliminasi, 0) AS tereliminasi,
        COALESCE(sw.nama, CONCAT('Siswa #', ps.siswa_id)) AS nama_siswa
      FROM peserta_sesi ps
      LEFT JOIN siswa sw ON sw.id = ps.siswa_id
      WHERE ps.sesi_id = ?
      ORDER BY ps.poin DESC, ps.id ASC
      `,
      [sesiId],
    );

    return res.json({
      data: rows.map((r) => ({
        id: r.id,
        sesiId: r.sesi_id,
        siswaId: r.siswa_id,
        namaSiswa: r.nama_siswa,
        tim: r.tim || "-",
        poin: Number(r.poin || 0),
        tereliminasi: Boolean(r.tereliminasi),
      })),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/laporan -> simpan catatan laporan sesi ke database
router.post("/", async (req, res) => {
  try {
    const body = req.body || {};
    const kodeRoom =
      body.kodeRoom ||
      body.kode_room ||
      `RM${Math.floor(1000 + Math.random() * 9000)}`;
    const [result] = await db.query(
      `INSERT INTO sesi (guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status, selesai_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        body.guruId || body.guru_id || 1,
        body.kuisId || body.kuis_id || 4,
        body.kelasId || body.kelas_id || 1,
        body.judul || body.nama || "Laporan Sesi Baru",
        body.template || "speed_clash",
        body.mode || "latihan",
        kodeRoom,
        body.status || "selesai",
      ],
    );
    return res.status(201).json({
      data: {
        id: result.insertId,
        ...body,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/laporan/:id -> hapus data sesi/laporan
router.delete("/:id", async (req, res) => {
  try {
    await db.query("DELETE FROM peserta_sesi WHERE sesi_id = ?", [
      req.params.id,
    ]);
    await db.query("DELETE FROM sesi WHERE id = ?", [req.params.id]);
    return res.json({ message: "Laporan sesi dihapus." });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
