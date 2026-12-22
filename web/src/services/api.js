import { dummyKuis } from "../data/dummy";

const RAW_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";
const CLEAN_BASE = String(RAW_BASE).replace(/\/+$/, "");
const API_ROOT = CLEAN_BASE.endsWith("/api") ? CLEAN_BASE : `${CLEAN_BASE}/api`;

const PAKAI_DUMMY = false; // Ubah ke true jika ingin murni memakai data dummy

const STORAGE_KEYS = {
  kuis: "cerdasku_bank_kuis",
  kelas: "dolan_kelas_siswa_v1",
  sesi: "cerdasku_sesi_game",
  laporan: "cerdasku_laporan_sesi",
};

function bacaLocalStorage(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function tulisLocalStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan jika storage penuh atau diblokir browser
  }
}

function getAuthAndGuruHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };

  try {
    const token = localStorage.getItem("token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Abaikan error akses storage
  }

  try {
    const rawGuru =
      localStorage.getItem("cerdasku_guru_aktif_v1") ||
      localStorage.getItem("cerdasku_auth_user");
    if (rawGuru) {
      const guru = JSON.parse(rawGuru);
      if (guru?.id) {
        headers["x-guru-id"] = String(guru.id);
      }
    }
  } catch {
    // Abaikan error parse JSON
  }

  return headers;
}

async function panggil(url, opsi = {}) {
  const path = url.startsWith("/") ? url : `/${url}`;
  const res = await fetch(`${API_ROOT}${path}`, {
    ...opsi,
    headers: {
      ...getAuthAndGuruHeaders(),
      ...(opsi.headers || {}),
    },
  });

  const text = await res.text();
  let json = {};
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { pesan: text };
    }
  }

  if (!res.ok) {
    throw new Error(
      json.error || json.pesan || json.message || `HTTP ${res.status}`,
    );
  }

  return json.data !== undefined ? json.data : json;
}

// ==========================================
// KUIS & SOAL (BANK SOAL)
// ==========================================

export async function ambilDaftarKuis() {
  if (PAKAI_DUMMY) {
    return dummyKuis;
  }

  try {
    const data = await panggil("/kuis");
    if (Array.isArray(data)) {
      tulisLocalStorage(STORAGE_KEYS.kuis, data);
      return data;
    }
  } catch {
    // Fallback ke localStorage lalu dummyKuis saat API mati
  }

  const lokal = bacaLocalStorage(STORAGE_KEYS.kuis, null);
  return lokal ?? dummyKuis;
}

export async function simpanKuis(payloadKuis) {
  const data = await panggil("/kuis", {
    method: "POST",
    body: JSON.stringify(payloadKuis),
  });
  return data;
}

export async function hapusKuis(kuisId) {
  return panggil(`/kuis/${kuisId}`, {
    method: "DELETE",
  });
}

export async function simpanSoal(soal) {
  return panggil("/soal", {
    method: "POST",
    body: JSON.stringify(soal),
  });
}

export async function editSoal(soalId, payloadSoal) {
  return panggil(`/soal/${soalId}`, {
    method: "PUT",
    body: JSON.stringify(payloadSoal),
  });
}

export async function hapusSoal(soalId) {
  return panggil(`/soal/${soalId}`, {
    method: "DELETE",
  });
}

// ==========================================
// KELAS & SISWA
// ==========================================

export async function ambilDaftarKelas() {
  try {
    const data = await panggil("/kelas");
    if (Array.isArray(data)) {
      tulisLocalStorage(STORAGE_KEYS.kelas, data);
      return data;
    }
  } catch {
    // Fallback ke localStorage jika API belum aktif
  }

  return bacaLocalStorage(STORAGE_KEYS.kelas, []);
}

export async function tambahKelas(payloadKelas) {
  return panggil("/kelas", {
    method: "POST",
    body: JSON.stringify(payloadKelas),
  });
}

export async function editKelas(kelasId, payloadKelas) {
  return panggil(`/kelas/${kelasId}`, {
    method: "PUT",
    body: JSON.stringify(payloadKelas),
  });
}

export async function hapusKelas(kelasId) {
  return panggil(`/kelas/${kelasId}`, {
    method: "DELETE",
  });
}

export async function tambahSiswa(kelasId, payloadSiswa) {
  return panggil(`/siswa/kelas/${kelasId}`, {
    method: "POST",
    body: JSON.stringify(payloadSiswa),
  });
}

export async function editSiswa(siswaId, payloadSiswa) {
  return panggil(`/siswa/${siswaId}`, {
    method: "PUT",
    body: JSON.stringify(payloadSiswa),
  });
}

export async function hapusSiswa(siswaId) {
  return panggil(`/siswa/${siswaId}`, {
    method: "DELETE",
  });
}

// ==========================================
// SESI GAME
// ==========================================

export async function ambilDaftarSesi() {
  try {
    const data = await panggil("/sesi");
    if (Array.isArray(data)) {
      tulisLocalStorage(STORAGE_KEYS.sesi, data);
      return data;
    }
  } catch {
    // Fallback ke localStorage jika endpoint /sesi belum tersedia atau API mati
  }

  return bacaLocalStorage(STORAGE_KEYS.sesi, []);
}

export async function simpanSesi(payloadSesi) {
  return panggil("/sesi", {
    method: "POST",
    body: JSON.stringify(payloadSesi),
  });
}

export async function editSesi(sesiId, payloadSesi) {
  return panggil(`/sesi/${sesiId}`, {
    method: "PUT",
    body: JSON.stringify(payloadSesi),
  });
}

export async function hapusSesi(sesiId) {
  return panggil(`/sesi/${sesiId}`, {
    method: "DELETE",
  });
}

// ==========================================
// LAPORAN SESI & HASIL GAME
// ==========================================

export async function ambilDaftarLaporan() {
  try {
    const data = await panggil("/laporan");
    if (Array.isArray(data)) {
      tulisLocalStorage(STORAGE_KEYS.laporan, data);
      return data;
    }
  } catch {
    // Fallback ke localStorage jika endpoint /laporan belum tersedia atau API mati
  }

  return bacaLocalStorage(STORAGE_KEYS.laporan, []);
}

export async function simpanLaporan(payloadLaporan) {
  return panggil("/laporan", {
    method: "POST",
    body: JSON.stringify(payloadLaporan),
  });
}

export async function hapusLaporan(laporanId) {
  return panggil(`/laporan/${laporanId}`, {
    method: "DELETE",
  });
}

export async function ambilPesertaLaporan(sesiId) {
  if (!sesiId) return [];
  try {
    const data = await panggil(`/laporan/${sesiId}/peserta`);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// ==========================================
// PENGATURAN GURU & APLIKASI
// ==========================================

export async function ambilPengaturan() {
  try {
    const data = await panggil("/pengaturan");
    if (data && typeof data === "object" && !Array.isArray(data)) {
      try {
        localStorage.setItem(STORAGE_KEYS.pengaturan, JSON.stringify(data));
      } catch {
        // Abaikan jika storage penuh
      }
      return data;
    }
  } catch {
    // Fallback ke localStorage jika endpoint /pengaturan belum ada atau API mati
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pengaturan);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function simpanPengaturan(payloadPengaturan) {
  try {
    localStorage.setItem(
      STORAGE_KEYS.pengaturan,
      JSON.stringify(payloadPengaturan),
    );
  } catch {
    // Abaikan jika storage penuh
  }

  try {
    return await panggil("/pengaturan", {
      method: "PUT",
      body: JSON.stringify(payloadPengaturan),
    });
  } catch {
    return payloadPengaturan;
  }
}
export async function ambilAnalitikLaporan(filter = {}) {
  const params = new URLSearchParams();
  if (filter.kelas) params.set("kelas", filter.kelas);
  if (filter.kuis) params.set("kuis", filter.kuis);
  if (filter.periode) params.set("periode", filter.periode);

  const qs = params.toString();
  const data = await panggil(`/laporan/analitik${qs ? `?${qs}` : ""}`);
  return data || null;
}

export { bacaLocalStorage, tulisLocalStorage, STORAGE_KEYS };
