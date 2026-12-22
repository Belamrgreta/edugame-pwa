import { useState, useEffect, useRef } from "react";
import {
  ambilDaftarKelas,
  tambahKelas,
  editKelas,
  hapusKelas,
  tambahSiswa,
  editSiswa,
  hapusSiswa,
  tulisLocalStorage,
  STORAGE_KEYS,
} from "../../services/api";

const STORAGE_KEY = STORAGE_KEYS?.kelas || "dolan_kelas_siswa_v1";
const TIM_LIST = ["Komering", "Ogan", "Lematang", "Musi"];

const DATA_AWAL_KELAS = [
  {
    id: "kls-xi-ipa-2",
    nama: "XI IPA 2",
    mapel: "Matematika",
    kode: "KLS-7Q2",
    totalSiswa: 0,
    siswa: [],
  },
  {
    id: "kls-x-ipa-1",
    nama: "X IPA 1",
    mapel: "Matematika",
    kode: "KLS-4M8",
    totalSiswa: 0,
    siswa: [],
  },
  {
    id: "kls-xi-ipa-1",
    nama: "XI IPA 1",
    mapel: "Matematika",
    kode: "KLS-9T5",
    totalSiswa: 0,
    siswa: [],
  },
];

const KELAS_SISWA_CSS = `
  .ks-page {
    padding: 24px 28px;
    background: #f5f7fb;
    min-height: 100%;
    width: 100%;
    box-sizing: border-box;
    font-family: inherit;
  }

  .ks-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: 24px;
  }

  .ks-title {
    margin: 0 0 6px;
    font-size: 28px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-subtitle {
    margin: 0;
    font-size: 14px;
    color: #64748b;
  }

  .ks-toast {
    background: #eff6ff;
    color: #1d4ed8;
    border: 1px solid #bfdbfe;
    padding: 8px 14px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 500;
  }

  .ks-layout {
    display: grid;
    grid-template-columns: 250px minmax(0, 1fr);
    gap: 20px;
    align-items: start;
  }

  .ks-sidebar-panel {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .ks-panel-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .ks-panel-title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-class-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .ks-class-card {
    width: 100%;
    text-align: left;
    background: #ffffff;
    border: 1.5px solid #e2e8f0;
    border-radius: 14px;
    padding: 14px 16px;
    cursor: pointer;
    transition: all 0.15s ease;
    box-sizing: border-box;
  }

  .ks-class-card.is-active {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
  }

  .ks-class-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 6px;
  }

  .ks-class-name {
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-class-count {
    font-size: 13px;
    color: #64748b;
  }

  .ks-class-code {
    font-size: 13px;
    color: #64748b;
  }

  .ks-class-code strong {
    color: #1e293b;
  }

  .ks-detail-card {
    background: #ffffff;
    border-radius: 18px;
    padding: 22px;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
    border: 1px solid #eef2f6;
    box-sizing: border-box;
  }

  .ks-detail-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 14px;
    margin-bottom: 20px;
  }

  .ks-detail-title {
    margin: 0 0 6px;
    font-size: 22px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-detail-meta {
    margin: 0;
    font-size: 13px;
    color: #64748b;
  }

  .ks-action-group {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .ks-btn-primary {
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    padding: 9px 14px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .ks-btn-primary:hover {
    background: #1d4ed8;
  }

  .ks-btn-outline {
    background: #ffffff;
    color: #334155;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 9px 14px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }

  .ks-btn-outline:hover {
    background: #f8fafc;
  }

  .ks-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .ks-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 520px;
  }

  .ks-table th {
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    color: #64748b;
    padding: 10px 8px;
    border-bottom: 1px solid #e2e8f0;
  }

  .ks-table td {
    padding: 10px 8px;
    border-bottom: 1px solid #f1f5f9;
    font-size: 13px;
    vertical-align: middle;
  }

  .ks-nama-siswa {
    font-weight: 600;
    color: #0f172a;
  }

  .ks-muted {
    color: #64748b;
  }

  .ks-tim-badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
  }

  .tim-komering {
    background: #e0e7ff;
    color: #3730a3;
  }

  .tim-ogan {
    background: #ffedd5;
    color: #c2410c;
  }

  .tim-lematang {
    background: #d1fae5;
    color: #047857;
  }

  .tim-musi {
    background: #fce7f3;
    color: #be185d;
  }

  .ks-akun-aktif {
    color: #15803d;
    font-weight: 500;
    font-size: 13px;
  }

  .ks-akun-belum {
    color: #b45309;
    font-weight: 500;
    font-size: 13px;
  }

  .ks-aksi-cell {
    white-space: nowrap;
    text-align: right;
  }

  .ks-btn-mini {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    color: #334155;
    border-radius: 8px;
    padding: 4px 8px;
    font-size: 12px;
    cursor: pointer;
    margin-left: 4px;
  }

  .ks-btn-hapus {
    color: #dc2626;
    border-color: #fecaca;
    background: #fef2f2;
  }

  .ks-empty {
    text-align: center;
    padding: 28px 16px !important;
    color: #64748b;
  }

  .ks-modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 1000;
  }

  .ks-modal {
    background: #ffffff;
    border-radius: 16px;
    padding: 24px;
    width: 100%;
    max-width: 440px;
    box-shadow: 0 20px 40px rgba(15, 23, 42, 0.18);
  }

  .ks-modal h3 {
    margin: 0 0 16px;
    font-size: 18px;
    color: #0f172a;
  }

  .ks-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
    flex: 1;
  }

  .ks-field label {
    font-size: 13px;
    font-weight: 600;
    color: #334155;
  }

  .ks-field input,
  .ks-field select {
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 9px 12px;
    font-size: 14px;
  }

  .ks-field-row {
    display: flex;
    gap: 12px;
  }

  .ks-modal-actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
  }

  @media (max-width: 900px) {
    .ks-layout {
      grid-template-columns: 1fr;
    }
  }
`;

function buatKodeKelas() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let acak = "";
  for (let i = 0; i < 4; i++) {
    acak += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KLS-${acak}`;
}

function normalisasiKelasList(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((k, idx) => {
    const siswaArr = Array.isArray(k?.siswa) ? k.siswa : [];
    const total = Math.max(
      Number(k?.totalSiswa ?? k?.total_siswa ?? siswaArr.length) || 0,
      siswaArr.length,
    );
    return {
      id: k?.id ?? `kls-${Date.now()}-${idx}`,
      nama: k?.nama ?? k?.nama_kelas ?? `Kelas ${idx + 1}`,
      mapel: k?.mapel ?? k?.mata_pelajaran ?? "Umum",
      kode: k?.kode ?? k?.kode_kelas ?? buatKodeKelas(),
      totalSiswa: total,
      siswa: siswaArr.map((s, sIdx) => ({
        id: s?.id ?? `${Date.now()}-${idx}-${sIdx}`,
        nama: s?.nama ?? s?.nama_siswa ?? "Siswa",
        nis: s?.nis ?? "-",
        tim: TIM_LIST.includes(s?.tim ?? s?.tim_default)
          ? (s?.tim ?? s?.tim_default)
          : TIM_LIST[sIdx % TIM_LIST.length],
        akun:
          (s?.akun ?? s?.status_akun) === "Belum login"
            ? "Belum login"
            : "Aktif",
      })),
    };
  });
}

function simpanKelasKeLokal(data) {
  try {
    tulisLocalStorage(STORAGE_KEY, data);
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Abaikan error kuota penyimpanan
    }
  }
}

function KelasSiswa() {
  const fileInputRef = useRef(null);

  const [daftarKelas, setDaftarKelas] = useState(() => {
    try {
      const tersimpan = localStorage.getItem(STORAGE_KEY);
      if (tersimpan) {
        const parsed = JSON.parse(tersimpan);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return normalisasiKelasList(parsed);
        }
      }
    } catch {
      // Gunakan data awal jika gagal membaca localStorage
    }
    return DATA_AWAL_KELAS;
  });

  const [kelasAktifId, setKelasAktifId] = useState(() => {
    return daftarKelas[0]?.id || "";
  });

  // Modal Kelas (+ Kelas / Edit Kelas)
  const [modalKelasTerbuka, setModalKelasTerbuka] = useState(false);
  const [modeEditKelas, setModeEditKelas] = useState(false);
  const [formNamaKelas, setFormNamaKelas] = useState("");
  const [formMapelKelas, setFormMapelKelas] = useState("Matematika");
  const [formKodeKelas, setFormKodeKelas] = useState("");

  // Modal Siswa (+ Tambah siswa / Edit siswa)
  const [modalSiswaTerbuka, setModalSiswaTerbuka] = useState(false);
  const [siswaDieditId, setSiswaDieditId] = useState(null);
  const [formNamaSiswa, setFormNamaSiswa] = useState("");
  const [formNisSiswa, setFormNisSiswa] = useState("");
  const [formTimSiswa, setFormTimSiswa] = useState("Komering");
  const [formAkunSiswa, setFormAkunSiswa] = useState("Aktif");

  const [pesanInfo, setPesanInfo] = useState("");

  // Muat daftar kelas dari API saat komponen dibuka (fallback ke localStorage / DATA_AWAL_KELAS)
  useEffect(() => {
    let aktif = true;
    ambilDaftarKelas()
      .then((data) => {
        if (!aktif || !Array.isArray(data) || data.length === 0) return;
        const ternormalisasi = normalisasiKelasList(data);
        setDaftarKelas(ternormalisasi);
        simpanKelasKeLokal(ternormalisasi);
        setKelasAktifId((prev) =>
          ternormalisasi.some((k) => k.id === prev)
            ? prev
            : ternormalisasi[0]?.id || "",
        );
      })
      .catch(() => {
        // Tetap gunakan state / localStorage jika API tidak aktif
      });

    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    simpanKelasKeLokal(daftarKelas);
  }, [daftarKelas]);

  const kelasAktif =
    daftarKelas.find((k) => k.id === kelasAktifId) || daftarKelas[0] || null;

  const tampilkanInfo = (teks) => {
    setPesanInfo(teks);
    setTimeout(() => {
      setPesanInfo((prev) => (prev === teks ? "" : prev));
    }, 3000);
  };

  // --- Handler Kelas ---
  const bukaModalTambahKelas = () => {
    setModeEditKelas(false);
    setFormNamaKelas("");
    setFormMapelKelas("Matematika");
    setFormKodeKelas(buatKodeKelas());
    setModalKelasTerbuka(true);
  };

  const bukaModalEditKelas = () => {
    if (!kelasAktif) return;
    setModeEditKelas(true);
    setFormNamaKelas(kelasAktif.nama);
    setFormMapelKelas(kelasAktif.mapel);
    setFormKodeKelas(kelasAktif.kode);
    setModalKelasTerbuka(true);
  };

  const handleSimpanKelas = async (e) => {
    e.preventDefault();
    if (!formNamaKelas.trim()) return;

    const namaBersih = formNamaKelas.trim();
    const mapelBersih = formMapelKelas.trim() || "Umum";
    const kodeBersih = formKodeKelas.trim().toUpperCase();

    if (modeEditKelas && kelasAktif) {
      const kodeFinal = kodeBersih || kelasAktif.kode;
      const payloadEdit = {
        nama: namaBersih,
        nama_kelas: namaBersih,
        mapel: mapelBersih,
        mata_pelajaran: mapelBersih,
        kode: kodeFinal,
        kode_kelas: kodeFinal,
      };

      try {
        await editKelas(kelasAktif.id, payloadEdit);
      } catch {
        // Fallback ke state & localStorage jika API tidak aktif
      }

      setDaftarKelas((prev) => {
        const next = prev.map((k) =>
          k.id === kelasAktif.id
            ? {
                ...k,
                nama: namaBersih,
                mapel: mapelBersih,
                kode: kodeFinal,
              }
            : k,
        );
        simpanKelasKeLokal(next);
        return next;
      });
      tampilkanInfo(`Kelas "${namaBersih}" berhasil diperbarui.`);
    } else {
      const kodeFinal = kodeBersih || buatKodeKelas();
      const kelasBaruLokal = {
        id: `kls-${Date.now()}`,
        nama: namaBersih,
        mapel: mapelBersih,
        kode: kodeFinal,
        totalSiswa: 0,
        siswa: [],
      };

      const payloadTambah = {
        nama: namaBersih,
        nama_kelas: namaBersih,
        mapel: mapelBersih,
        mata_pelajaran: mapelBersih,
        kode: kodeFinal,
        kode_kelas: kodeFinal,
      };

      let kelasFinal = kelasBaruLokal;
      try {
        const tersimpan = await tambahKelas(payloadTambah);
        if (
          tersimpan &&
          (tersimpan.id || tersimpan.nama || tersimpan.nama_kelas)
        ) {
          kelasFinal = {
            ...kelasBaruLokal,
            id: tersimpan.id ?? kelasBaruLokal.id,
            nama: tersimpan.nama ?? tersimpan.nama_kelas ?? kelasBaruLokal.nama,
            mapel:
              tersimpan.mapel ??
              tersimpan.mata_pelajaran ??
              kelasBaruLokal.mapel,
            kode: tersimpan.kode ?? tersimpan.kode_kelas ?? kelasBaruLokal.kode,
            siswa: Array.isArray(tersimpan.siswa) ? tersimpan.siswa : [],
          };
        }
      } catch {
        // Fallback ke state & localStorage jika API tidak aktif
      }

      setDaftarKelas((prev) => {
        const next = [...prev, kelasFinal];
        simpanKelasKeLokal(next);
        return next;
      });
      setKelasAktifId(kelasFinal.id);
      tampilkanInfo(`Kelas "${kelasFinal.nama}" berhasil ditambahkan.`);
    }

    setModalKelasTerbuka(false);
  };

  const handleHapusKelas = async (kelasId) => {
    try {
      await hapusKelas(kelasId);
    } catch {
      // Fallback ke state & localStorage jika API tidak aktif
    }

    setDaftarKelas((prev) => {
      const tersisa = prev.filter((k) => k.id !== kelasId);
      simpanKelasKeLokal(tersisa);
      if (kelasAktifId === kelasId) {
        setKelasAktifId(tersisa[0]?.id || "");
      }
      return tersisa;
    });
    setModalKelasTerbuka(false);
    tampilkanInfo("Kelas berhasil dihapus.");
  };

  // --- Handler Siswa ---
  const bukaModalTambahSiswa = () => {
    setSiswaDieditId(null);
    setFormNamaSiswa("");
    setFormNisSiswa("");
    setFormTimSiswa(TIM_LIST[0]);
    setFormAkunSiswa("Aktif");
    setModalSiswaTerbuka(true);
  };

  const bukaModalEditSiswa = (item) => {
    setSiswaDieditId(item.id);
    setFormNamaSiswa(item.nama);
    setFormNisSiswa(item.nis);
    setFormTimSiswa(item.tim);
    setFormAkunSiswa(item.akun);
    setModalSiswaTerbuka(true);
  };

  const handleSimpanSiswa = async (e) => {
    e.preventDefault();
    if (!kelasAktif || !formNamaSiswa.trim() || !formNisSiswa.trim()) return;

    const namaSiswaBersih = formNamaSiswa.trim();
    const nisSiswaBersih = formNisSiswa.trim();

    if (siswaDieditId !== null) {
      const payloadEditSiswa = {
        nama: namaSiswaBersih,
        nama_siswa: namaSiswaBersih,
        nis: nisSiswaBersih,
        tim: formTimSiswa,
        tim_default: formTimSiswa,
        akun: formAkunSiswa,
        status_akun: formAkunSiswa,
      };

      try {
        await editSiswa(siswaDieditId, payloadEditSiswa);
      } catch {
        // Fallback ke state & localStorage jika API tidak aktif
      }

      setDaftarKelas((prev) => {
        const next = prev.map((k) => {
          if (k.id !== kelasAktif.id) return k;
          const daftarBaru = k.siswa.map((s) =>
            s.id === siswaDieditId
              ? {
                  ...s,
                  nama: namaSiswaBersih,
                  nis: nisSiswaBersih,
                  tim: formTimSiswa,
                  akun: formAkunSiswa,
                }
              : s,
          );
          return { ...k, siswa: daftarBaru };
        });
        simpanKelasKeLokal(next);
        return next;
      });

      setModalSiswaTerbuka(false);
      tampilkanInfo("Data siswa berhasil diperbarui.");
      return;
    }

    const siswaBaruLokal = {
      id: Date.now(),
      nama: namaSiswaBersih,
      nis: nisSiswaBersih,
      tim: formTimSiswa,
      akun: formAkunSiswa,
    };

    const payloadTambahSiswa = {
      nama: namaSiswaBersih,
      nama_siswa: namaSiswaBersih,
      nis: nisSiswaBersih,
      tim: formTimSiswa,
      tim_default: formTimSiswa,
      akun: formAkunSiswa,
      status_akun: formAkunSiswa,
    };

    let siswaFinal = siswaBaruLokal;
    try {
      const tersimpan = await tambahSiswa(kelasAktif.id, payloadTambahSiswa);
      if (
        tersimpan &&
        (tersimpan.id || tersimpan.nama || tersimpan.nama_siswa)
      ) {
        siswaFinal = {
          ...siswaBaruLokal,
          id: tersimpan.id ?? siswaBaruLokal.id,
          nama: tersimpan.nama ?? tersimpan.nama_siswa ?? siswaBaruLokal.nama,
          nis: tersimpan.nis ?? siswaBaruLokal.nis,
          tim: tersimpan.tim ?? tersimpan.tim_default ?? siswaBaruLokal.tim,
          akun: tersimpan.akun ?? tersimpan.status_akun ?? siswaBaruLokal.akun,
        };
      }
    } catch {
      // Fallback ke state & localStorage jika API tidak aktif
    }

    setDaftarKelas((prev) => {
      const next = prev.map((k) => {
        if (k.id !== kelasAktif.id) return k;
        const siswaUpdated = [...k.siswa, siswaFinal];
        return {
          ...k,
          siswa: siswaUpdated,
          totalSiswa: siswaUpdated.length,
        };
      });
      simpanKelasKeLokal(next);
      return next;
    });

    setModalSiswaTerbuka(false);
    tampilkanInfo("Siswa baru berhasil ditambahkan ke kelas.");
  };

  const handleHapusSiswa = async (siswaId) => {
    if (!kelasAktif) return;

    try {
      await hapusSiswa(siswaId);
    } catch {
      // Fallback ke state & localStorage jika API tidak aktif
    }

    setDaftarKelas((prev) => {
      const next = prev.map((k) => {
        if (k.id !== kelasAktif.id) return k;
        const tersisa = k.siswa.filter((s) => s.id !== siswaId);
        return {
          ...k,
          siswa: tersisa,
          totalSiswa: tersisa.length,
        };
      });
      simpanKelasKeLokal(next);
      return next;
    });
    tampilkanInfo("Data siswa dihapus.");
  };

  // --- Bagi Tim Acak ---
  const handleBagiTimAcak = async () => {
    if (!kelasAktif || kelasAktif.siswa.length === 0) return;

    const diacak = kelasAktif.siswa.map((s, idx) => ({
      ...s,
      tim: TIM_LIST[
        (idx + Math.floor(Math.random() * TIM_LIST.length)) % TIM_LIST.length
      ],
    }));

    await Promise.allSettled(
      diacak.map((s) =>
        editSiswa(s.id, {
          nama: s.nama,
          nama_siswa: s.nama,
          nis: s.nis,
          tim: s.tim,
          tim_default: s.tim,
          akun: s.akun,
          status_akun: s.akun,
        }),
      ),
    );

    setDaftarKelas((prev) => {
      const next = prev.map((k) =>
        k.id !== kelasAktif.id ? k : { ...k, siswa: diacak },
      );
      simpanKelasKeLokal(next);
      return next;
    });
    tampilkanInfo(
      "Tim default siswa berhasil dibagi acak (Komering, Ogan, Lematang, Musi).",
    );
  };

  // --- Impor CSV (format: Nama,NIS,Tim,Akun) ---
  const handleFileCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file || !kelasAktif) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const teks = String(event.target?.result || "");
      const baris = teks
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter(Boolean);

      const hasilImpor = [];
      baris.forEach((line, idx) => {
        const kolom = line.split(",").map((c) => c.trim());
        if (idx === 0 && kolom[0]?.toLowerCase() === "nama") return;
        if (kolom.length >= 2 && kolom[0] && kolom[1]) {
          const timValid = TIM_LIST.includes(kolom[2])
            ? kolom[2]
            : TIM_LIST[idx % TIM_LIST.length];
          const akunValid =
            kolom[3] === "Belum login" ? "Belum login" : "Aktif";
          hasilImpor.push({
            id: Date.now() + idx,
            nama: kolom[0],
            nis: kolom[1],
            tim: timValid,
            akun: akunValid,
          });
        }
      });

      if (hasilImpor.length > 0) {
        const siswaTersimpan = await Promise.all(
          hasilImpor.map(async (item) => {
            try {
              const res = await tambahSiswa(kelasAktif.id, {
                nama: item.nama,
                nama_siswa: item.nama,
                nis: item.nis,
                tim: item.tim,
                tim_default: item.tim,
                akun: item.akun,
                status_akun: item.akun,
              });
              if (res && (res.id || res.nama || res.nama_siswa)) {
                return {
                  ...item,
                  id: res.id ?? item.id,
                  nama: res.nama ?? res.nama_siswa ?? item.nama,
                  nis: res.nis ?? item.nis,
                  tim: res.tim ?? res.tim_default ?? item.tim,
                  akun: res.akun ?? res.status_akun ?? item.akun,
                };
              }
            } catch {
              // Fallback ke item lokal jika API tidak aktif
            }
            return item;
          }),
        );

        setDaftarKelas((prev) => {
          const next = prev.map((k) => {
            if (k.id !== kelasAktif.id) return k;
            const gabungan = [...k.siswa, ...siswaTersimpan];
            return {
              ...k,
              siswa: gabungan,
              totalSiswa: gabungan.length,
            };
          });
          simpanKelasKeLokal(next);
          return next;
        });
        tampilkanInfo(
          `${siswaTersimpan.length} siswa berhasil diimpor dari CSV.`,
        );
      } else {
        tampilkanInfo(
          "Format CSV tidak terbaca. Gunakan format: Nama,NIS,Tim,Akun",
        );
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const jumlahTampil = kelasAktif?.siswa.length || 0;
  const jumlahTotal = kelasAktif
    ? Math.max(kelasAktif.totalSiswa ?? jumlahTampil, jumlahTampil)
    : 0;

  return (
    <section className="ks-page">
      <style>{KELAS_SISWA_CSS}</style>

      <div className="ks-header">
        <div>
          <h1 className="ks-title">Kelas &amp; siswa</h1>
          <p className="ks-subtitle">
            Siswa bergabung ke kelas dengan kode kelas. Tim default dipakai
            otomatis di Rebut Sawah.
          </p>
        </div>
        {pesanInfo && <div className="ks-toast">{pesanInfo}</div>}
      </div>

      <div className="ks-layout">
        {/* Panel Kiri: Kelas saya */}
        <aside className="ks-sidebar-panel">
          <div className="ks-panel-top">
            <h2 className="ks-panel-title">Kelas saya</h2>
            <button
              type="button"
              className="ks-btn-primary"
              onClick={bukaModalTambahKelas}
            >
              + Kelas
            </button>
          </div>

          <div className="ks-class-list">
            {daftarKelas.map((kls) => {
              const aktif = kelasAktif?.id === kls.id;
              const jmlSiswa = Math.max(
                kls.totalSiswa ?? kls.siswa.length,
                kls.siswa.length,
              );
              return (
                <button
                  key={kls.id}
                  type="button"
                  onClick={() => setKelasAktifId(kls.id)}
                  className={`ks-class-card ${aktif ? "is-active" : ""}`}
                >
                  <div className="ks-class-row">
                    <span className="ks-class-name">{kls.nama}</span>
                    <span className="ks-class-count">{jmlSiswa} siswa</span>
                  </div>
                  <div className="ks-class-code">
                    Kode bergabung: <strong>{kls.kode}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Panel Kanan: Detail Kelas & Tabel Siswa */}
        {kelasAktif && (
          <div className="ks-detail-card">
            <div className="ks-detail-top">
              <div>
                <h2 className="ks-detail-title">{kelasAktif.nama}</h2>
                <p className="ks-detail-meta">
                  {kelasAktif.mapel} · {jumlahTotal} siswa · kode bergabung{" "}
                  <strong>{kelasAktif.kode}</strong> (ditampilkan {jumlahTampil}{" "}
                  siswa)
                </p>
              </div>

              <div className="ks-action-group">
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={bukaModalEditKelas}
                >
                  Edit kelas
                </button>
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Impor CSV
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  style={{ display: "none" }}
                  onChange={handleFileCsv}
                />
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={handleBagiTimAcak}
                >
                  Bagi tim acak
                </button>
                <button
                  type="button"
                  className="ks-btn-primary"
                  onClick={bukaModalTambahSiswa}
                >
                  + Tambah siswa
                </button>
              </div>
            </div>

            <div className="ks-table-wrap">
              <table className="ks-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama</th>
                    <th>NIS</th>
                    <th>Tim default</th>
                    <th>Akun</th>
                    <th className="ks-aksi-cell">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {kelasAktif.siswa.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="ks-empty">
                        Belum ada data siswa di kelas ini. Klik{" "}
                        <strong>+ Tambah siswa</strong> atau{" "}
                        <strong>Impor CSV</strong>.
                      </td>
                    </tr>
                  ) : (
                    kelasAktif.siswa.map((item, index) => (
                      <tr key={item.id}>
                        <td className="ks-muted">{index + 1}</td>
                        <td className="ks-nama-siswa">{item.nama}</td>
                        <td className="ks-muted">{item.nis}</td>
                        <td>
                          <span
                            className={`ks-tim-badge tim-${item.tim.toLowerCase()}`}
                          >
                            {item.tim}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              item.akun === "Aktif"
                                ? "ks-akun-aktif"
                                : "ks-akun-belum"
                            }
                          >
                            {item.akun}
                          </span>
                        </td>
                        <td className="ks-aksi-cell">
                          <button
                            type="button"
                            className="ks-btn-mini"
                            onClick={() => bukaModalEditSiswa(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ks-btn-mini ks-btn-hapus"
                            onClick={() => handleHapusSiswa(item.id)}
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Kelas */}
      {modalKelasTerbuka && (
        <div className="ks-modal-backdrop">
          <div className="ks-modal">
            <h3>{modeEditKelas ? "Edit kelas" : "Tambah kelas baru"}</h3>
            <form onSubmit={handleSimpanKelas}>
              <div className="ks-field">
                <label>Nama Kelas</label>
                <input
                  type="text"
                  value={formNamaKelas}
                  onChange={(e) => setFormNamaKelas(e.target.value)}
                  placeholder="Contoh: XI IPA 3"
                  required
                />
              </div>
              <div className="ks-field">
                <label>Mata Pelajaran</label>
                <input
                  type="text"
                  value={formMapelKelas}
                  onChange={(e) => setFormMapelKelas(e.target.value)}
                  placeholder="Contoh: Matematika"
                />
              </div>
              <div className="ks-field">
                <label>Kode Bergabung</label>
                <input
                  type="text"
                  value={formKodeKelas}
                  onChange={(e) => setFormKodeKelas(e.target.value)}
                  placeholder="KLS-7Q2"
                />
              </div>
              <div className="ks-modal-actions">
                {modeEditKelas && kelasAktif && (
                  <button
                    type="button"
                    className="ks-btn-mini ks-btn-hapus"
                    style={{
                      marginRight: "auto",
                      marginLeft: 0,
                      padding: "8px 12px",
                    }}
                    onClick={() => handleHapusKelas(kelasAktif.id)}
                  >
                    Hapus kelas
                  </button>
                )}
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={() => setModalKelasTerbuka(false)}
                >
                  Batal
                </button>
                <button type="submit" className="ks-btn-primary">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Siswa */}
      {modalSiswaTerbuka && (
        <div className="ks-modal-backdrop">
          <div className="ks-modal">
            <h3>
              {siswaDieditId !== null ? "Edit data siswa" : "Tambah siswa"}
            </h3>
            <form onSubmit={handleSimpanSiswa}>
              <div className="ks-field">
                <label>Nama Lengkap</label>
                <input
                  type="text"
                  value={formNamaSiswa}
                  onChange={(e) => setFormNamaSiswa(e.target.value)}
                  placeholder="Masukkan nama siswa"
                  required
                />
              </div>
              <div className="ks-field">
                <label>NIS</label>
                <input
                  type="text"
                  value={formNisSiswa}
                  onChange={(e) => setFormNisSiswa(e.target.value)}
                  placeholder="Contoh: 20261048"
                  required
                />
              </div>
              <div className="ks-field-row">
                <div className="ks-field">
                  <label>Tim default</label>
                  <select
                    value={formTimSiswa}
                    onChange={(e) => setFormTimSiswa(e.target.value)}
                  >
                    {TIM_LIST.map((tim) => (
                      <option key={tim} value={tim}>
                        {tim}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ks-field">
                  <label>Status Akun</label>
                  <select
                    value={formAkunSiswa}
                    onChange={(e) => setFormAkunSiswa(e.target.value)}
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Belum login">Belum login</option>
                  </select>
                </div>
              </div>
              <div className="ks-modal-actions">
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={() => setModalSiswaTerbuka(false)}
                >
                  Batal
                </button>
                <button type="submit" className="ks-btn-primary">
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default KelasSiswa;
