// api/src/utils/helpers.js
import { db } from "../config/db.js";

export async function resolveGuruId(req) {
  const rawId =
    req.headers["x-guru-id"] || req.query.guru_id || req.body?.guru_id;
  if (rawId && !Number.isNaN(Number(rawId))) {
    return Number(rawId);
  }

  const [rows] = await db.query("SELECT id FROM guru ORDER BY id ASC LIMIT 1");
  if (rows.length > 0) {
    return rows[0].id;
  }

  const [insertRes] = await db.query(
    "INSERT INTO guru (nama, email, password_hash, mapel, sekolah) VALUES (?, ?, ?, ?, ?)",
    [
      "Guru Demo",
      "guru.demo@sekolah.sch.id",
      "demo-hash-ganti-di-produksi",
      "Matematika",
      "SMA Negeri 1",
    ],
  );
  return insertRes.insertId;
}

const TIM_KE_KODE = {
  Komering: "K",
  Ogan: "O",
  Lematang: "L",
  Musi: "M",
};

const KODE_KE_TIM = {
  K: "Komering",
  O: "Ogan",
  L: "Lematang",
  M: "Musi",
};

export function normalisasiTimKeKode(tim) {
  if (!tim) return "K";
  const upper = String(tim).trim().toUpperCase();
  if (["K", "O", "L", "M"].includes(upper)) return upper;
  return TIM_KE_KODE[String(tim).trim()] || upper.slice(0, 1);
}

export function normalisasiKodeKeTim(kode) {
  if (!kode) return "Komering";
  const upper = String(kode).trim().toUpperCase();
  return KODE_KE_TIM[upper] || upper;
}
