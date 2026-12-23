import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

let cachedColumns = null;

async function getTableColumns() {
  if (cachedColumns) return cachedColumns;
  const [rows] = await db.query("SHOW COLUMNS FROM pengaturan_guru");
  cachedColumns = new Set(rows.map((r) => r.Field));
  return cachedColumns;
}

function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapRowToResponse(row = {}) {
  const namaLengkap = row.nama_lengkap ?? row.nama ?? "";
  const mapelUtama = row.mapel_utama ?? row.mapel ?? "Matematika";
  const inisial =
    row.inisial ||
    (namaLengkap
      ? namaLengkap
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || "")
          .join("")
      : "BM") ||
    "BM";

  return {
    id: row.id ?? 1,
    guruId: row.guru_id ?? null,
    inisial,
    fotoUrl: row.foto_url ?? "",
    namaLengkap,
    email: row.email ?? "",
    mapelUtama,
    sekolah: row.sekolah ?? "",
    smartboardTerhubung: parseJsonArray(row.smartboard_terhubung),
    durasiDefault: row.durasi_default ?? "30 detik",
    modeDefault: row.mode_default ?? "Latihan (semua main sampai akhir)",
    tampilkanPembahasan:
      row.tampilkan_pembahasan !== undefined
        ? Boolean(row.tampilkan_pembahasan)
        : true,
    efekSuaraSmartboard:
      row.efek_suara_smartboard !== undefined
        ? Boolean(row.efek_suara_smartboard)
        : true,
    acakUrutanOpsi:
      row.acak_urutan_opsi !== undefined ? Boolean(row.acak_urutan_opsi) : true,
    keluarOtomatisSmartboard:
      row.keluar_otomatis_smartboard ?? "30 menit tidak aktif",
    pengingatSesiTerjadwal:
      row.pengingat_sesi_terjadwal !== undefined
        ? Boolean(row.pengingat_sesi_terjadwal)
        : true,
    ringkasanMingguanEmail:
      row.ringkasan_mingguan_email !== undefined
        ? Boolean(row.ringkasan_mingguan_email)
        : false,
  };
}

function buildFieldEntries(body = {}, columns = new Set()) {
  const namaLengkap = String(body.namaLengkap ?? body.nama ?? "").trim();
  const mapelUtama = String(
    body.mapelUtama ?? body.mapel ?? "Matematika",
  ).trim();
  const inisial =
    String(body.inisial || "").trim() ||
    (namaLengkap
      ? namaLengkap
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || "")
          .join("")
      : "BM") ||
    "BM";

  const candidatePairs = [
    ["inisial", inisial],
    ["foto_url", String(body.fotoUrl ?? "")],
    ["nama_lengkap", namaLengkap],
    ["nama", namaLengkap],
    ["email", String(body.email ?? "").trim()],
    ["mapel_utama", mapelUtama],
    ["mapel", mapelUtama],
    ["sekolah", String(body.sekolah ?? "").trim()],
    [
      "smartboard_terhubung",
      JSON.stringify(
        Array.isArray(body.smartboardTerhubung) ? body.smartboardTerhubung : [],
      ),
    ],
    ["durasi_default", String(body.durasiDefault ?? "30 detik")],
    [
      "mode_default",
      String(body.modeDefault ?? "Latihan (semua main sampai akhir)"),
    ],
    ["tampilkan_pembahasan", body.tampilkanPembahasan ? 1 : 0],
    ["efek_suara_smartboard", body.efekSuaraSmartboard ? 1 : 0],
    ["acak_urutan_opsi", body.acakUrutanOpsi ? 1 : 0],
    [
      "keluar_otomatis_smartboard",
      String(body.keluarOtomatisSmartboard ?? "30 menit tidak aktif"),
    ],
    ["pengingat_sesi_terjadwal", body.pengingatSesiTerjadwal ? 1 : 0],
    ["ringkasan_mingguan_email", body.ringkasanMingguanEmail ? 1 : 0],
  ];

  // Jika tabel punya nama dan nama_lengkap, atau mapel dan mapel_utama, pastikan nilai sinkron
  const uniqueMap = new Map();
  for (const [col, val] of candidatePairs) {
    if (columns.has(col) && !uniqueMap.has(col)) {
      uniqueMap.set(col, val);
    }
  }
  return Array.from(uniqueMap.entries());
}

router.get("/", async (_req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM pengaturan_guru ORDER BY id ASC LIMIT 1",
    );
    if (!rows || rows.length === 0) {
      return res.json({ data: null });
    }
    return res.json({ data: mapRowToResponse(rows[0]) });
  } catch (err) {
    cachedColumns = null;
    return res.status(500).json({ error: err.message });
  }
});

router.put("/", async (req, res) => {
  try {
    const columns = await getTableColumns();
    const entries = buildFieldEntries(req.body || {}, columns);

    if (entries.length === 0) {
      return res
        .status(400)
        .json({
          error: "Tidak ada kolom valid yang cocok pada pengaturan_guru.",
        });
    }

    const [existing] = await db.query(
      "SELECT id FROM pengaturan_guru ORDER BY id ASC LIMIT 1",
    );

    if (existing.length > 0) {
      const targetId = existing[0].id;
      const setClause = entries.map(([col]) => `${col} = ?`).join(", ");
      const values = [...entries.map(([, val]) => val), targetId];
      await db.query(
        `UPDATE pengaturan_guru SET ${setClause} WHERE id = ?`,
        values,
      );
    } else {
      const colsSql = entries.map(([col]) => col).join(", ");
      const placeholders = entries.map(() => "?").join(", ");
      const values = entries.map(([, val]) => val);
      await db.query(
        `INSERT INTO pengaturan_guru (${colsSql}) VALUES (${placeholders})`,
        values,
      );
    }

    const [updated] = await db.query(
      "SELECT * FROM pengaturan_guru ORDER BY id ASC LIMIT 1",
    );
    return res.json({
      message: "Pengaturan berhasil disimpan ke database.",
      data: mapRowToResponse(updated[0]),
    });
  } catch (err) {
    cachedColumns = null;
    return res.status(500).json({ error: err.message });
  }
});

export default router;
