const SESI_STORAGE_KEY = "dolan_sesi_game_v1";
const LAPORAN_STORAGE_KEY = "dolan_laporan_game_v1";
const CHANNEL_NAME = "edugame_smartboard_sync_v1";

const BANK_SOAL_KEYS = [
  "dolan_bank_soal_v1",
  "edugame_bank_soal_v1",
  "edugame_kuis_v1",
  "bank_soal_v1",
];

const DEFAULT_PAKET = {
  "pg-1": {
    id: "pg-1",
    judul: "PG Matematika Dasar — Pecahan & Rasio",
    jenis: "Pilihan Ganda",
    soal: [
      {
        id: "pg-s1",
        pertanyaan: "Bentuk sederhana dari 6/8 adalah...",
        opsi: ["1/2", "3/4", "2/3", "4/5"],
        jawaban: 1,
      },
      {
        id: "pg-s2",
        pertanyaan:
          "Jika rasio siswa putra dan putri 2:3 dan ada 10 putra, berapa putri?",
        opsi: ["12", "15", "18", "20"],
        jawaban: 1,
      },
    ],
  },
  "es-1": {
    id: "es-1",
    judul: "Essay IPA — Studi Kasus Pencemaran Air",
    jenis: "Essay",
    soal: [
      {
        id: "es-s1",
        pertanyaan:
          "Sebutkan 2 sumber pencemaran air di sekitar permukiman dan dampaknya.",
      },
      {
        id: "es-s2",
        pertanyaan:
          "Bagaimana langkah sederhana sekolah mengurangi limbah plastik?",
      },
    ],
  },
};

function normalisasiSoal(rawSoal, fallbackJenis) {
  if (!Array.isArray(rawSoal)) return [];
  return rawSoal
    .map((s, idx) => {
      const pertanyaan = String(
        s?.pertanyaan ?? s?.soal ?? s?.teks ?? s?.question ?? "",
      ).trim();
      if (!pertanyaan) return null;

      const opsiRaw = Array.isArray(s?.opsi)
        ? s.opsi
        : Array.isArray(s?.pilihan)
          ? s.pilihan
          : Array.isArray(s?.options)
            ? s.options
            : [];
      const opsi = opsiRaw.map((o) => String(o));

      let jawabanIdx = Number(s?.jawaban ?? s?.kunci ?? s?.correctIndex ?? 0);
      if (typeof s?.jawaban === "string" && opsi.length > 0) {
        const letterIdx = s.jawaban.trim().toUpperCase().charCodeAt(0) - 65;
        if (letterIdx >= 0 && letterIdx < opsi.length) {
          jawabanIdx = letterIdx;
        } else {
          const found = opsi.findIndex((o) => o === s.jawaban);
          if (found >= 0) jawabanIdx = found;
        }
      }

      return {
        id: s?.id ?? `soal-${idx + 1}`,
        pertanyaan,
        jenis: fallbackJenis,
        opsi,
        jawaban: Number.isFinite(jawabanIdx) ? jawabanIdx : 0,
      };
    })
    .filter(Boolean);
}

export function ambilSemuaKuis() {
  const map = new Map();

  Object.values(DEFAULT_PAKET).forEach((p) => {
    map.set(String(p.id), p);
  });

  for (const key of BANK_SOAL_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.items)
          ? parsed.items
          : [];

      items.forEach((item, idx) => {
        const tipeRaw = String(
          item?.tipe ?? item?.jenis ?? item?.jenisSoal ?? "",
        ).toLowerCase();
        const jenis =
          tipeRaw.includes("essay") || tipeRaw.includes("esai")
            ? "Essay"
            : "Pilihan Ganda";
        const id = String(item?.id ?? item?.kode ?? `${key}-${idx}`);
        const judul = String(
          item?.judul ?? item?.nama ?? item?.paket ?? "Kuis Tanpa Judul",
        ).trim();

        const rawSoal = Array.isArray(item?.soal)
          ? item.soal
          : Array.isArray(item?.daftarSoal)
            ? item.daftarSoal
            : [];
        const soal = normalisasiSoal(rawSoal, jenis);

        map.set(id, {
          id,
          judul,
          jenis,
          soal,
          jumlahSoal:
            soal.length > 0
              ? soal.length
              : Number(item?.jumlahSoal ?? item?.jumlah_soal ?? 0),
        });
      });
    } catch {
      // Abaikan format storage tidak valid
    }
  }

  return Array.from(map.values());
}

export function cariSesiByRoom(roomCode) {
  const clean = String(roomCode || "")
    .trim()
    .toUpperCase();
  if (!clean) return null;
  try {
    const list = JSON.parse(localStorage.getItem(SESI_STORAGE_KEY) || "[]");
    if (!Array.isArray(list)) return null;
    return (
      list.find((s) => String(s?.kodeRoom || "").toUpperCase() === clean) ||
      null
    );
  } catch {
    return null;
  }
}

export function ambilPaketGame({ room, jenis, kuisId }) {
  const sesi = cariSesiByRoom(room);
  const semuaKuis = ambilSemuaKuis();

  const targetKuisId = sesi?.kuisId || kuisId;
  const jenisFinal =
    sesi?.jenisSoal ||
    (String(jenis).toLowerCase() === "essay" ? "Essay" : "Pilihan Ganda");

  let kuis = semuaKuis.find((q) => String(q.id) === String(targetKuisId));
  if (!kuis) {
    kuis =
      jenisFinal === "Essay" ? DEFAULT_PAKET["es-1"] : DEFAULT_PAKET["pg-1"];
  }

  const batas = sesi?.jumlahSoal
    ? Math.max(1, Math.min(Number(sesi.jumlahSoal), kuis.soal.length || 1))
    : kuis.soal.length;

  const soalAktif = kuis.soal.slice(0, batas);

  return {
    sesi,
    kuis,
    jenis: jenisFinal,
    soalAktif,
    statusSesi: sesi?.status || "Berlangsung",
  };
}

export function simpanLaporanDanBroadcast(record) {
  try {
    const existing = JSON.parse(
      localStorage.getItem(LAPORAN_STORAGE_KEY) || "[]",
    );
    const list = Array.isArray(existing) ? existing : [];
    const next = [record, ...list];
    localStorage.setItem(LAPORAN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan error storage
  }

  try {
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage({ type: "LAPORAN_UPDATED", room: record.room, record });
      bc.close();
    }
  } catch {
    // Abaikan jika BroadcastChannel tidak didukung
  }
}

export function bacaLaporanRoom(room) {
  const clean = String(room || "")
    .trim()
    .toUpperCase();
  try {
    const raw = JSON.parse(localStorage.getItem(LAPORAN_STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item) => String(item?.room || "").toUpperCase() === clean)
      .sort((a, b) => (b?.skor ?? -1) - (a?.skor ?? -1));
  } catch {
    return [];
  }
}
