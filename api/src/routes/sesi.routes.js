import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

function getPool() {
  if (!db) return null;
  if (typeof db.query === "function") return db;
  if (db.pool && typeof db.pool.query === "function") return db.pool;
  return null;
}

function generateRoomCode6Digit() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function generateUniqueRoomCode(pool) {
  for (let i = 0; i < 20; i += 1) {
    const code = generateRoomCode6Digit();
    const [rows] = await pool.query(
      "SELECT id FROM sesi_game WHERE kode_room = ? LIMIT 1",
      [code],
    );
    if (!rows || rows.length === 0) return code;
  }
  return `${Date.now()}`.slice(-6);
}

async function simpanSnapshotSesi(pool, sesiId, kuisId, limitSoal) {
  const safeLimit = Math.max(1, Number(limitSoal || 1));
  const [soalRows] = await pool.query(
    "SELECT * FROM soal WHERE kuis_id = ? ORDER BY id ASC LIMIT ?",
    [kuisId, safeLimit],
  );
  if (!soalRows || soalRows.length === 0) return;

  const soalIds = soalRows.map((s) => s.id);
  const placeholders = soalIds.map(() => "?").join(",");
  const [opsiRows] = await pool.query(
    `SELECT * FROM opsi WHERE soal_id IN (${placeholders}) ORDER BY huruf ASC, id ASC`,
    soalIds,
  );

  const opsiMap = new Map();
  for (const o of opsiRows || []) {
    const arr = opsiMap.get(o.soal_id) || [];
    arr.push(o);
    opsiMap.set(o.soal_id, arr);
  }

  for (let i = 0; i < soalRows.length; i += 1) {
    const s = soalRows[i];
    const opts = opsiMap.get(s.id) || [];
    const foundIdx = opts.findIndex((o) => Number(o.is_kunci) === 1);
    const kunciIdx = foundIdx >= 0 ? foundIdx : 0;

    await pool.query(
      `INSERT IGNORE INTO sesi_soal_snapshot
        (sesi_id, soal_id, urutan, teks_soal, tipe, durasi_detik, opsi_json, kunci_index)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sesiId,
        s.id,
        i + 1,
        s.teks,
        s.tipe || "pilihan_ganda",
        Number(s.durasi_detik || 20),
        JSON.stringify(opts.map((o) => o.teks)),
        kunciIdx,
      ],
    );
  }
}

function parseOpsiJson(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// GET /api/kuis -> daftar paket kuis + jumlah soal aktual dari DB
router.get("/kuis", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  try {
    const [rows] = await pool.query(`
      SELECT
        k.id,
        k.judul,
        COUNT(s.id) AS jumlah_soal
      FROM kuis k
      LEFT JOIN soal s ON s.kuis_id = k.id
      GROUP BY k.id, k.judul
      ORDER BY k.id DESC
    `);

    return res.json({ source: "database", data: rows || [] });
  } catch (err) {
    console.error("[GET /api/kuis]", err);
    return res.status(500).json({ message: "Gagal mengambil daftar kuis." });
  }
});

// GET /api/kuis/:id/soal -> ambil seluruh soal + opsi dari tabel soal & opsi
router.get("/kuis/:id/soal", async (req, res) => {
  const kuisId = Number(req.params.id);
  if (!Number.isInteger(kuisId) || kuisId <= 0) {
    return res.status(400).json({ message: "ID kuis tidak valid." });
  }

  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  try {
    const [kuisRows] = await pool.query(
      "SELECT * FROM kuis WHERE id = ? LIMIT 1",
      [kuisId],
    );
    if (!kuisRows || kuisRows.length === 0) {
      return res.status(404).json({ message: "Kuis tidak ditemukan." });
    }

    const [soalRows] = await pool.query(
      "SELECT * FROM soal WHERE kuis_id = ? ORDER BY id ASC",
      [kuisId],
    );

    if (!soalRows || soalRows.length === 0) {
      return res.json({
        source: "database",
        data: { kuis: kuisRows[0], soal: [], empty: true },
      });
    }

    const soalIds = soalRows.map((s) => s.id);
    const placeholders = soalIds.map(() => "?").join(",");
    const [opsiRows] = await pool.query(
      `SELECT * FROM opsi WHERE soal_id IN (${placeholders}) ORDER BY huruf ASC, id ASC`,
      soalIds,
    );

    const opsiMap = new Map();
    for (const o of opsiRows || []) {
      const list = opsiMap.get(o.soal_id) || [];
      list.push(o);
      opsiMap.set(o.soal_id, list);
    }

    const soalFormatted = soalRows.map((s) => {
      const opts = opsiMap.get(s.id) || [];
      const foundIdx = opts.findIndex((o) => Number(o.is_kunci) === 1);
      const hasKunci = foundIdx >= 0;
      const jawaban = hasKunci ? foundIdx : 0;

      return {
        id: s.id,
        pertanyaan: s.teks,
        tipe: s.tipe,
        durasiDetik: Number(s.durasi_detik || 20),
        pembahasan: s.pembahasan || "",
        opsi: opts.map((o) => o.teks),
        jawaban,
        hasKunci,
      };
    });

    return res.json({
      source: "database",
      data: {
        kuis: kuisRows[0],
        soal: soalFormatted,
        empty: false,
      },
    });
  } catch (err) {
    console.error("[GET /api/kuis/:id/soal]", err);
    return res
      .status(500)
      .json({ message: "Gagal memuat soal dari database." });
  }
});

// GET /api/sesi -> daftar sesi (mendukung filter ?status=) + jumlah soal bank sinkron
router.get("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  const statusFilter = String(req.query?.status || "").trim();

  try {
    const baseSelect = `
      SELECT
        s.*,
        k.judul AS judul_kuis,
        COUNT(so.id) AS total_soal_bank
      FROM sesi_game s
      LEFT JOIN kuis k ON k.id = s.kuis_id
      LEFT JOIN soal so ON so.kuis_id = s.kuis_id
    `;
    const groupOrder = `
      GROUP BY s.id, k.judul
      ORDER BY s.id DESC
    `;

    const [rows] =
      statusFilter && statusFilter !== "Semua"
        ? await pool.query(`${baseSelect} WHERE s.status = ? ${groupOrder}`, [
            statusFilter,
          ])
        : await pool.query(`${baseSelect} ${groupOrder}`);

    return res.json({ data: rows || [] });
  } catch (err) {
    console.error("[GET /api/sesi]", err);
    return res.status(500).json({ message: "Gagal memuat daftar sesi." });
  }
});

// GET /api/sesi/:kodeRoom/main -> paket sesi + soal dari snapshot (fallback soal & opsi)
router.get("/:kodeRoom/main", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  const kodeRoom = String(req.params.kodeRoom || "")
    .trim()
    .toUpperCase();
  if (!kodeRoom) {
    return res.status(400).json({ message: "Kode room wajib diisi." });
  }

  try {
    const [sesiRows] = await pool.query(
      "SELECT * FROM sesi_game WHERE kode_room = ? LIMIT 1",
      [kodeRoom],
    );
    if (!sesiRows || sesiRows.length === 0) {
      return res.status(404).json({ message: "Sesi tidak ditemukan." });
    }

    const sesi = sesiRows[0];
    const [kuisRows] = await pool.query(
      "SELECT * FROM kuis WHERE id = ? LIMIT 1",
      [sesi.kuis_id],
    );
    const kuis = kuisRows?.[0] || null;

    // 1. Coba baca dari snapshot sesi terlebih dahulu
    try {
      const [snapRows] = await pool.query(
        `SELECT * FROM sesi_soal_snapshot
         WHERE sesi_id = ?
         ORDER BY urutan ASC, id ASC`,
        [sesi.id],
      );
      if (Array.isArray(snapRows) && snapRows.length > 0) {
        const soalFormatted = snapRows.map((row) => {
          const opsiArr = parseOpsiJson(row.opsi_json);
          const kunciIdx = Number(row.kunci_index ?? 0);
          return {
            id: row.soal_id,
            pertanyaan: row.teks_soal,
            tipe: row.tipe,
            durasiDetik: Number(row.durasi_detik || 20),
            pembahasan: "",
            opsi: opsiArr,
            jawaban: kunciIdx >= 0 ? kunciIdx : 0,
            hasKunci: kunciIdx >= 0,
          };
        });

        return res.json({
          source: "snapshot",
          data: { sesi, kuis, soal: soalFormatted, empty: false },
        });
      }
    } catch {
      // Fallback ke tabel soal + opsi jika snapshot belum tersedia
    }

    // 2. Fallback ke tabel soal & opsi
    const [soalRows] = await pool.query(
      "SELECT * FROM soal WHERE kuis_id = ? ORDER BY id ASC",
      [sesi.kuis_id],
    );

    const limitSoal = Math.max(
      1,
      Number(sesi.jumlah_soal || soalRows.length || 1),
    );
    const slicedSoal = (soalRows || []).slice(0, limitSoal);

    if (slicedSoal.length === 0) {
      return res.json({
        source: "database",
        data: { sesi, kuis, soal: [], empty: true },
      });
    }

    const soalIds = slicedSoal.map((s) => s.id);
    const placeholders = soalIds.map(() => "?").join(",");
    const [opsiRows] = await pool.query(
      `SELECT * FROM opsi WHERE soal_id IN (${placeholders}) ORDER BY huruf ASC, id ASC`,
      soalIds,
    );

    const opsiMap = new Map();
    for (const o of opsiRows || []) {
      const list = opsiMap.get(o.soal_id) || [];
      list.push(o);
      opsiMap.set(o.soal_id, list);
    }

    const soalFormatted = slicedSoal.map((s) => {
      const opts = opsiMap.get(s.id) || [];
      const foundIdx = opts.findIndex((o) => Number(o.is_kunci) === 1);
      return {
        id: s.id,
        pertanyaan: s.teks,
        tipe: s.tipe,
        durasiDetik: Number(s.durasi_detik || 20),
        pembahasan: s.pembahasan || "",
        opsi: opts.map((o) => o.teks),
        jawaban: foundIdx >= 0 ? foundIdx : 0,
        hasKunci: foundIdx >= 0,
      };
    });

    return res.json({
      source: "database",
      data: { sesi, kuis, soal: soalFormatted, empty: false },
    });
  } catch (err) {
    console.error("[GET /api/sesi/:kodeRoom/main]", err);
    return res.status(500).json({ message: "Gagal memuat paket game." });
  }
});

// POST /api/sesi -> buat sesi baru + snapshot soal dari Bank Soal (E2–E6)
router.post("/", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  const body = req.body || {};
  const kuisId = Number(body.kuisId ?? body.kuis_id);
  const kelas = String(body.kelas || "").trim();

  if (!kuisId || !kelas) {
    return res.status(400).json({ message: "Kuis dan kelas wajib dipilih." });
  }

  try {
    const [kuisRows] = await pool.query(
      "SELECT id, judul FROM kuis WHERE id = ? LIMIT 1",
      [kuisId],
    );
    if (!kuisRows || kuisRows.length === 0) {
      return res.status(404).json({ message: "Kuis tidak ditemukan." });
    }

    const [countRows] = await pool.query(
      "SELECT COUNT(*) AS total FROM soal WHERE kuis_id = ?",
      [kuisId],
    );
    const totalSoalKuis = Number(countRows?.[0]?.total || 0);

    if (totalSoalKuis <= 0) {
      return res.status(400).json({ message: "Kuis belum punya soal" });
    }

    const requestedJumlah = Number(
      body.jumlahSoal ?? body.jumlah_soal ?? totalSoalKuis,
    );
    if (!Number.isFinite(requestedJumlah) || requestedJumlah <= 0) {
      return res.status(400).json({ message: "Jumlah soal tidak valid." });
    }
    if (requestedJumlah > totalSoalKuis) {
      return res.status(400).json({
        message: `Jumlah soal melebihi total soal di kuis (maksimal ${totalSoalKuis}).`,
      });
    }

    const kodeRoom = await generateUniqueRoomCode(pool);
    const judul = String(
      body.judul || kuisRows[0].judul || `Sesi ${kelas}`,
    ).trim();
    const jenisSoal = String(
      body.jenisSoal || body.jenis_soal || "Pilihan Ganda",
    ).trim();
    const mode = String(body.mode || "Speed Clash").trim();
    const template = String(body.template || "Rebut Sawah").trim();
    const jadwal = String(body.jadwal || "Belum dijadwalkan").trim();
    const status = ["Draf", "Terjadwal", "Berlangsung", "Selesai"].includes(
      body.status,
    )
      ? body.status
      : "Terjadwal";

    const [result] = await pool.query(
      `INSERT INTO sesi_game
        (kuis_id, kode_room, judul, jenis_soal, jumlah_soal, mode, template, kelas, jadwal, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        kuisId,
        kodeRoom,
        judul,
        jenisSoal,
        requestedJumlah,
        mode,
        template,
        kelas,
        jadwal,
        status,
      ],
    );

    try {
      await simpanSnapshotSesi(pool, result.insertId, kuisId, requestedJumlah);
    } catch (snapErr) {
      console.warn("[POST /api/sesi] snapshot warning:", snapErr?.message);
    }

    const [createdRows] = await pool.query(
      "SELECT * FROM sesi_game WHERE id = ? LIMIT 1",
      [result.insertId],
    );

    return res.status(201).json({
      data: createdRows?.[0] || { id: result.insertId, kode_room: kodeRoom },
    });
  } catch (err) {
    if (err?.code === "ER_DUP_ENTRY" || err?.errno === 1062) {
      return res.status(409).json({ message: "Kode room bentrok, coba lagi." });
    }
    console.error("[POST /api/sesi]", err);
    return res.status(500).json({ message: "Gagal membuat sesi game." });
  }
});

// PUT /api/sesi/:id -> edit sesi yang belum dimulai (E7)
router.put("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  const sesiId = Number(req.params.id);
  if (!Number.isInteger(sesiId) || sesiId <= 0) {
    return res.status(400).json({ message: "ID sesi tidak valid." });
  }

  try {
    const [rows] = await pool.query(
      "SELECT * FROM sesi_game WHERE id = ? LIMIT 1",
      [sesiId],
    );
    const existing = rows?.[0];
    if (!existing) {
      return res.status(404).json({ message: "Sesi tidak ditemukan." });
    }

    if (existing.status === "Berlangsung" || existing.status === "Selesai") {
      return res.status(409).json({
        message: "Sesi yang sudah dimulai atau selesai tidak dapat diubah.",
      });
    }

    const body = req.body || {};
    const kelas = String(body.kelas ?? existing.kelas).trim();
    const jadwal = String(body.jadwal ?? existing.jadwal).trim();
    const mode = String(body.mode ?? existing.mode).trim();
    const template = String(body.template ?? existing.template).trim();
    const judul = String(body.judul ?? existing.judul).trim();

    const [countRows] = await pool.query(
      "SELECT COUNT(*) AS total FROM soal WHERE kuis_id = ?",
      [existing.kuis_id],
    );
    const totalSoalKuis = Number(countRows?.[0]?.total || 0);
    const requestedJumlah = Number(
      body.jumlahSoal ?? body.jumlah_soal ?? existing.jumlah_soal,
    );

    if (totalSoalKuis > 0 && requestedJumlah > totalSoalKuis) {
      return res.status(400).json({
        message: `Jumlah soal melebihi total soal di kuis (maksimal ${totalSoalKuis}).`,
      });
    }

    await pool.query(
      `UPDATE sesi_game
       SET judul = ?, kelas = ?, jadwal = ?, mode = ?, template = ?, jumlah_soal = ?
       WHERE id = ?`,
      [judul, kelas, jadwal, mode, template, requestedJumlah, sesiId],
    );

    const [updatedRows] = await pool.query(
      "SELECT * FROM sesi_game WHERE id = ? LIMIT 1",
      [sesiId],
    );

    return res.json({ data: updatedRows?.[0] });
  } catch (err) {
    console.error("[PUT /api/sesi/:id]", err);
    return res.status(500).json({ message: "Gagal memperbarui sesi." });
  }
});

// DELETE /api/sesi/:id -> hapus sesi (E8)
router.delete("/:id", async (req, res) => {
  const pool = getPool();
  if (!pool) {
    return res.status(503).json({ message: "Database tidak terhubung." });
  }

  const sesiId = Number(req.params.id);
  if (!Number.isInteger(sesiId) || sesiId <= 0) {
    return res.status(400).json({ message: "ID sesi tidak valid." });
  }

  try {
    const [result] = await pool.query("DELETE FROM sesi_game WHERE id = ?", [
      sesiId,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Sesi tidak ditemukan." });
    }
    return res.json({ deleted: true, id: sesiId });
  } catch (err) {
    console.error("[DELETE /api/sesi/:id]", err);
    return res.status(500).json({ message: "Gagal menghapus sesi." });
  }
});

export default router;
