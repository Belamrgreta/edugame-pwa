import { Router } from "express";
import { db } from "../config/db.js";

const router = Router();

function parseSmartboard(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatRowToState(row) {
  return {
    id: row.id,
    guruId: row.guru_id ?? null,
    inisial: row.inisial || "RZ",
    fotoUrl: row.foto_url || "",
    namaLengkap: row.nama_lengkap || "",
    email: row.email || "",
    mapelUtama: row.mapel_utama || "Matematika",
    sekolah: row.sekolah || "",
    smartboardTerhubung: parseSmartboard(row.smartboard_terhubung),
    durasiDefault: row.durasi_default || "30 detik",
    modeDefault: row.mode_default || "Latihan (semua main sampai akhir)",
    tampilkanPembahasan: Boolean(row.tampilkan_pembahasan),
    efekSuaraSmartboard: Boolean(row.efek_suara_smartboard),
    acakUrutanOpsi: Boolean(row.acak_urutan_opsi),
    keluarOtomatisSmartboard:
      row.keluar_otomatis_smartboard || "30 menit tidak aktif",
    pengingatSesiTerjadwal: Boolean(row.pengingat_sesi_terjadwal),
    ringkasanMingguanEmail: Boolean(row.ringkasan_mingguan_email),
  };
}

router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM pengaturan_guru ORDER BY id ASC LIMIT 1",
    );
    if (!rows || rows.length === 0) {
      return res.json({ data: null });
    }
    return res.json({ data: formatRowToState(rows[0]) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.put("/", async (req, res) => {
  try {
    const body = req.body || {};
    const smartboardJson = JSON.stringify(
      Array.isArray(body.smartboardTerhubung) ? body.smartboardTerhubung : [],
    );

    const [existing] = await db.query(
      "SELECT id FROM pengaturan_guru ORDER BY id ASC LIMIT 1",
    );

    if (existing.length > 0) {
      const targetId = existing[0].id;
      await db.query(
        `UPDATE pengaturan_guru SET
          inisial = ?,
          foto_url = ?,
          nama_lengkap = ?,
          email = ?,
          mapel_utama = ?,
          sekolah = ?,
          smartboard_terhubung = ?,
          durasi_default = ?,
          mode_default = ?,
          tampilkan_pembahasan = ?,
          efek_suara_smartboard = ?,
          acak_urutan_opsi = ?,
          keluar_otomatis_smartboard = ?,
          pengingat_sesi_terjadwal = ?,
          ringkasan_mingguan_email = ?
        WHERE id = ?`,
        [
          body.inisial || "RZ",
          body.fotoUrl || "",
          body.namaLengkap || "",
          body.email || "",
          body.mapelUtama || "Matematika",
          body.sekolah || "",
          smartboardJson,
          body.durasiDefault || "30 detik",
          body.modeDefault || "Latihan (semua main sampai akhir)",
          body.tampilkanPembahasan ? 1 : 0,
          body.efekSuaraSmartboard ? 1 : 0,
          body.acakUrutanOpsi ? 1 : 0,
          body.keluarOtomatisSmartboard || "30 menit tidak aktif",
          body.pengingatSesiTerjadwal ? 1 : 0,
          body.ringkasanMingguanEmail ? 1 : 0,
          targetId,
        ],
      );
    } else {
      await db.query(
        `INSERT INTO pengaturan_guru (
          inisial, foto_url, nama_lengkap, email, mapel_utama, sekolah,
          smartboard_terhubung, durasi_default, mode_default,
          tampilkan_pembahasan, efek_suara_smartboard, acak_urutan_opsi,
          keluar_otomatis_smartboard, pengingat_sesi_terjadwal, ringkasan_mingguan_email
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          body.inisial || "RZ",
          body.fotoUrl || "",
          body.namaLengkap || "",
          body.email || "",
          body.mapelUtama || "Matematika",
          body.sekolah || "",
          smartboardJson,
          body.durasiDefault || "30 detik",
          body.modeDefault || "Latihan (semua main sampai akhir)",
          body.tampilkanPembahasan ? 1 : 0,
          body.efekSuaraSmartboard ? 1 : 0,
          body.acakUrutanOpsi ? 1 : 0,
          body.keluarOtomatisSmartboard || "30 menit tidak aktif",
          body.pengingatSesiTerjadwal ? 1 : 0,
          body.ringkasanMingguanEmail ? 1 : 0,
        ],
      );
    }

    const [updated] = await db.query(
      "SELECT * FROM pengaturan_guru ORDER BY id ASC LIMIT 1",
    );
    return res.json({ data: formatRowToState(updated[0]) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
