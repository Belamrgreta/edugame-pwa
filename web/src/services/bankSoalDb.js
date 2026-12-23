const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

export async function fetchDaftarKuisDb() {
  const res = await fetch(`${API_BASE}/kuis`);
  if (!res.ok) {
    throw new Error("Gagal mengambil daftar kuis dari database.");
  }
  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : [];
}

export async function fetchSoalKuisDb(kuisId) {
  const cleanId = String(kuisId || "").trim();
  if (!cleanId) {
    return { kuis: null, soal: [], source: "database", empty: true };
  }

  const res = await fetch(
    `${API_BASE}/kuis/${encodeURIComponent(cleanId)}/soal`,
  );
  if (!res.ok) {
    throw new Error("Gagal memuat soal kuis dari database.");
  }
  const json = await res.json();
  return {
    kuis: json?.data?.kuis || null,
    soal: Array.isArray(json?.data?.soal) ? json.data.soal : [],
    source: json?.source || "database",
    empty: Boolean(json?.data?.empty),
  };
}

export async function fetchPaketGameDb({ room, kuisId }) {
  const cleanRoom = String(room || "")
    .trim()
    .toUpperCase();

  if (cleanRoom) {
    try {
      const res = await fetch(
        `${API_BASE}/sesi/${encodeURIComponent(cleanRoom)}/main`,
      );
      if (res.ok) {
        const json = await res.json();
        const sesi = json?.data?.sesi || null;
        const kuis = json?.data?.kuis || null;
        const soal = Array.isArray(json?.data?.soal) ? json.data.soal : [];

        if (soal.length > 0) {
          return {
            sesi,
            kuis,
            soal,
            source: "database",
            empty: false,
          };
        }

        const fallbackKuisId = sesi?.kuis_id || kuisId;
        if (fallbackKuisId) {
          const fromBank = await fetchSoalKuisDb(fallbackKuisId);
          return {
            sesi,
            kuis: fromBank.kuis || kuis,
            soal: fromBank.soal,
            source: "database",
            empty: fromBank.soal.length === 0,
          };
        }

        return { sesi, kuis, soal: [], source: "database", empty: true };
      }
    } catch {
      // Coba lanjut ke fetchSoalKuisDb jika kuisId tersedia
    }
  }

  if (kuisId) {
    const fromBank = await fetchSoalKuisDb(kuisId);
    return {
      sesi: null,
      kuis: fromBank.kuis,
      soal: fromBank.soal,
      source: "database",
      empty: fromBank.soal.length === 0,
    };
  }

  return { sesi: null, kuis: null, soal: [], source: "database", empty: true };
}
