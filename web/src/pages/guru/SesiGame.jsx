import { useState, useEffect, useMemo } from "react";
import * as apiModule from "../../services/api";

const SESI_STORAGE_KEY = apiModule.STORAGE_KEYS?.sesi || "cerdasku_sesi_game";
const KUIS_STORAGE_KEY = apiModule.STORAGE_KEYS?.kuis || "cerdasku_bank_kuis";
const KELAS_STORAGE_KEY =
  apiModule.STORAGE_KEYS?.kelas || "dolan_kelas_siswa_v1";

const INITIAL_SESI = [
  {
    id: 1,
    judul: "Pemanasan Bab 3",
    bab: "Bab 3 · Barisan dan deret",
    mode: "Latihan",
    template: "Speed Clash",
    kelas: "XI IPA 2",
    jadwal: "Hari ini, 07.30",
    status: "Berlangsung",
    kuisId: "",
  },
  {
    id: 2,
    judul: "Turnamen fungsi",
    bab: "Bab 2 · Fungsi",
    mode: "Arena",
    template: "Rebut Sawah",
    kelas: "X IPA 1",
    jadwal: "Kamis 3 Des, 09.00",
    status: "Terjadwal",
    kuisId: "",
  },
  {
    id: 3,
    judul: "Remedial Bab 3",
    bab: "Bab 3 · Barisan dan deret",
    mode: "Latihan",
    template: "Speed Clash",
    kelas: "XI IPA 2",
    jadwal: "Jumat 4 Des, 10.15",
    status: "Terjadwal",
    kuisId: "",
  },
  {
    id: 4,
    judul: "Kuis gerak manusia",
    bab: "Sistem gerak manusia",
    mode: "Latihan",
    template: "Speed Clash",
    kelas: "XI IPA 1",
    jadwal: "Senin 30 Nov, 08.00",
    status: "Selesai",
    kuisId: "",
  },
  {
    id: 5,
    judul: "Rebut Sawah eksponen",
    bab: "Bab 1 · Eksponen dan logaritma",
    mode: "Arena",
    template: "Rebut Sawah",
    kelas: "X IPA 1",
    jadwal: "Belum dijadwalkan",
    status: "Draf",
    kuisId: "",
  },
];

const EMPTY_FORM = {
  id: null,
  judul: "",
  bab: "",
  mode: "Latihan",
  template: "Speed Clash",
  kelas: "XI IPA 1",
  jadwal: "",
  status: "Terjadwal",
  kuisId: "",
};

const TEMPLATE_STYLES = {
  "Speed Clash": {
    bg: "#fef3c7",
    color: "#b45309",
  },
  "Rebut Sawah": {
    bg: "#dcfce7",
    color: "#15803d",
  },
};

const STATUS_STYLES = {
  Berlangsung: {
    bg: "#d1fae5",
    color: "#047857",
  },
  Terjadwal: {
    bg: "#dbeafe",
    color: "#1d4ed8",
  },
  Selesai: {
    bg: "#f1f5f9",
    color: "#475569",
  },
  Draf: {
    bg: "#ffedd5",
    color: "#c2410c",
  },
};

function simpanKeLokal(key, data) {
  try {
    if (typeof apiModule.tulisLocalStorage === "function") {
      apiModule.tulisLocalStorage(key, data);
      return;
    }
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

function normalisasiSesi(item, idx = 0) {
  return {
    id: item?.id ?? Date.now() + idx,
    judul: item?.judul ?? item?.nama_sesi ?? `Sesi ${idx + 1}`,
    bab: item?.bab ?? item?.topik ?? "Bab Umum",
    mode: item?.mode ?? "Latihan",
    template: item?.template ?? item?.template_game ?? "Speed Clash",
    kelas: item?.kelas ?? item?.nama_kelas ?? "XI IPA 1",
    jadwal: item?.jadwal ?? "Belum dijadwalkan",
    status: item?.status ?? "Terjadwal",
    kuisId: item?.kuisId ?? item?.kuis_id ?? "",
  };
}

function SesiGame({ onBukaSmartboard, onLihatLaporan }) {
  const [sesiList, setSesiList] = useState(() => {
    try {
      const saved = localStorage.getItem(SESI_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item, idx) => normalisasiSesi(item, idx));
        }
      }
    } catch {
      // Abaikan jika gagal membaca localStorage
    }
    return INITIAL_SESI;
  });

  const [kuisOptions, setKuisOptions] = useState(() => {
    try {
      const savedKuis = localStorage.getItem(KUIS_STORAGE_KEY);
      if (savedKuis) {
        const parsed = JSON.parse(savedKuis);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Abaikan jika gagal membaca localStorage
    }
    return [];
  });

  const [kelasOptions, setKelasOptions] = useState(() => {
    try {
      const savedKelas = localStorage.getItem(KELAS_STORAGE_KEY);
      if (savedKelas) {
        const parsed = JSON.parse(savedKelas);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((k) => k?.nama || k?.nama_kelas).filter(Boolean);
        }
      }
    } catch {
      // Abaikan jika gagal membaca localStorage
    }
    return ["XI IPA 1", "XI IPA 2", "X IPA 1"];
  });

  const [activeTab, setActiveTab] = useState("Semua");
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [infoBanner, setInfoBanner] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let aktif = true;

    if (typeof apiModule.ambilDaftarSesi === "function") {
      apiModule
        .ambilDaftarSesi()
        .then((data) => {
          if (!aktif || !Array.isArray(data) || data.length === 0) return;
          const ternormalisasi = data.map((item, idx) =>
            normalisasiSesi(item, idx),
          );
          setSesiList(ternormalisasi);
          simpanKeLokal(SESI_STORAGE_KEY, ternormalisasi);
        })
        .catch(() => {
          // Tetap gunakan state / localStorage jika API sesi belum tersedia
        });
    }

    if (typeof apiModule.ambilDaftarKuis === "function") {
      apiModule
        .ambilDaftarKuis()
        .then((data) => {
          if (!aktif || !Array.isArray(data)) return;
          setKuisOptions(data);
          simpanKeLokal(KUIS_STORAGE_KEY, data);
        })
        .catch(() => {});
    }

    if (typeof apiModule.ambilDaftarKelas === "function") {
      apiModule
        .ambilDaftarKelas()
        .then((data) => {
          if (!aktif || !Array.isArray(data) || data.length === 0) return;
          simpanKeLokal(KELAS_STORAGE_KEY, data);
          const namaKelas = data
            .map((k) => k?.nama || k?.nama_kelas)
            .filter(Boolean);
          if (namaKelas.length > 0) setKelasOptions(namaKelas);
        })
        .catch(() => {});
    }

    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    simpanKeLokal(SESI_STORAGE_KEY, sesiList);
  }, [sesiList]);

  useEffect(() => {
    try {
      const savedKuis = localStorage.getItem(KUIS_STORAGE_KEY);
      if (savedKuis) {
        const parsed = JSON.parse(savedKuis);
        if (Array.isArray(parsed)) setKuisOptions(parsed);
      }
      const savedKelas = localStorage.getItem(KELAS_STORAGE_KEY);
      if (savedKelas) {
        const parsedKelas = JSON.parse(savedKelas);
        if (Array.isArray(parsedKelas) && parsedKelas.length > 0) {
          const namaKelas = parsedKelas
            .map((k) => k?.nama || k?.nama_kelas)
            .filter(Boolean);
          if (namaKelas.length > 0) setKelasOptions(namaKelas);
        }
      }
    } catch {
      // Abaikan jika gagal membaca localStorage
    }
  }, [showModal]);

  const counts = useMemo(() => {
    return {
      Semua: sesiList.length,
      Berlangsung: sesiList.filter((s) => s.status === "Berlangsung").length,
      Terjadwal: sesiList.filter((s) => s.status === "Terjadwal").length,
      Selesai: sesiList.filter((s) => s.status === "Selesai").length,
      Draf: sesiList.filter((s) => s.status === "Draf").length,
    };
  }, [sesiList]);

  const filteredSesi = useMemo(() => {
    if (activeTab === "Semua") return sesiList;
    return sesiList.filter((s) => s.status === activeTab);
  }, [sesiList, activeTab]);

  const bukaModalBuat = () => {
    setFormData({
      ...EMPTY_FORM,
      kelas: kelasOptions[0] || "XI IPA 1",
      kuisId: kuisOptions[0] ? String(kuisOptions[0].id) : "",
    });
    setShowModal(true);
  };

  const bukaModalEdit = (sesi) => {
    setFormData({
      id: sesi.id,
      judul: sesi.judul,
      bab: sesi.bab,
      mode: sesi.mode || "Latihan",
      template: sesi.template || "Speed Clash",
      kelas: sesi.kelas || kelasOptions[0] || "XI IPA 1",
      jadwal: sesi.jadwal || "",
      status: sesi.status || "Terjadwal",
      kuisId: sesi.kuisId ? String(sesi.kuisId) : "",
    });
    setShowModal(true);
  };

  const handleSimpanSesi = async (e) => {
    e.preventDefault();
    const judulBersih = formData.judul.trim();
    if (!judulBersih) return;

    const kuisTerpilih = kuisOptions.find(
      (k) => String(k.id) === String(formData.kuisId),
    );

    const babBersih =
      formData.bab.trim() ||
      (kuisTerpilih
        ? `${kuisTerpilih.bab} · ${kuisTerpilih.judul}`
        : "Bab Umum");

    const jadwalBersih =
      formData.jadwal.trim() ||
      (formData.status === "Draf" ? "Belum dijadwalkan" : "Hari ini, 13.00");

    const kelasBersih = formData.kelas.trim() || kelasOptions[0] || "XI IPA 1";

    const payload = {
      judul: judulBersih,
      nama_sesi: judulBersih,
      bab: babBersih,
      topik: babBersih,
      mode: formData.mode,
      template: formData.template,
      template_game: formData.template,
      kelas: kelasBersih,
      nama_kelas: kelasBersih,
      jadwal: jadwalBersih,
      status: formData.status,
      kuisId: formData.kuisId || null,
      kuis_id: formData.kuisId || null,
    };

    setIsSaving(true);
    try {
      if (formData.id !== null) {
        if (typeof apiModule.editSesi === "function") {
          try {
            await apiModule.editSesi(formData.id, payload);
          } catch {
            // Fallback lokal jika API gagal
          }
        }

        setSesiList((prev) => {
          const next = prev.map((item) =>
            item.id === formData.id
              ? {
                  ...item,
                  judul: judulBersih,
                  bab: babBersih,
                  mode: formData.mode,
                  template: formData.template,
                  kelas: kelasBersih,
                  jadwal: jadwalBersih,
                  status: formData.status,
                  kuisId: formData.kuisId,
                }
              : item,
          );
          simpanKeLokal(SESI_STORAGE_KEY, next);
          return next;
        });
        setInfoBanner(`Sesi "${judulBersih}" berhasil diperbarui.`);
      } else {
        let sesiBaru = {
          id: Date.now(),
          judul: judulBersih,
          bab: babBersih,
          mode: formData.mode,
          template: formData.template,
          kelas: kelasBersih,
          jadwal: jadwalBersih,
          status: formData.status,
          kuisId: formData.kuisId,
        };

        if (typeof apiModule.simpanSesi === "function") {
          try {
            const tersimpan = await apiModule.simpanSesi(payload);
            if (
              tersimpan &&
              (tersimpan.id || tersimpan.judul || tersimpan.nama_sesi)
            ) {
              sesiBaru = normalisasiSesi({ ...sesiBaru, ...tersimpan }, 0);
            }
          } catch {
            // Fallback lokal jika API gagal
          }
        }

        setSesiList((prev) => {
          const next = [sesiBaru, ...prev];
          simpanKeLokal(SESI_STORAGE_KEY, next);
          return next;
        });
        setInfoBanner(`Sesi "${judulBersih}" berhasil ditambahkan.`);
      }
    } finally {
      setIsSaving(false);
      setShowModal(false);
      setFormData(EMPTY_FORM);
    }
  };

  const handleDuplikat = async (sesi) => {
    const salinanLokal = {
      ...sesi,
      id: Date.now(),
      judul: `${sesi.judul} (Salinan)`,
      status: "Draf",
      jadwal: "Belum dijadwalkan",
    };

    let salinanFinal = salinanLokal;
    if (typeof apiModule.simpanSesi === "function") {
      try {
        const tersimpan = await apiModule.simpanSesi({
          judul: salinanLokal.judul,
          nama_sesi: salinanLokal.judul,
          bab: salinanLokal.bab,
          mode: salinanLokal.mode,
          template: salinanLokal.template,
          kelas: salinanLokal.kelas,
          jadwal: salinanLokal.jadwal,
          status: salinanLokal.status,
          kuisId: salinanLokal.kuisId || null,
          kuis_id: salinanLokal.kuisId || null,
        });
        if (tersimpan && (tersimpan.id || tersimpan.judul)) {
          salinanFinal = normalisasiSesi({ ...salinanLokal, ...tersimpan });
        }
      } catch {
        // Fallback lokal
      }
    }

    setSesiList((prev) => {
      const next = [salinanFinal, ...prev];
      simpanKeLokal(SESI_STORAGE_KEY, next);
      return next;
    });
    setInfoBanner(`Sesi "${sesi.judul}" diduplikasi menjadi Draf.`);
  };

  const handleHapus = async (id, judul) => {
    if (typeof apiModule.hapusSesi === "function") {
      try {
        await apiModule.hapusSesi(id);
      } catch {
        // Fallback lokal
      }
    }

    setSesiList((prev) => {
      const next = prev.filter((item) => item.id !== id);
      simpanKeLokal(SESI_STORAGE_KEY, next);
      return next;
    });
    setInfoBanner(`Sesi "${judul}" dihapus.`);
  };

  const handleMulaiSekarang = async (sesi) => {
    const jadwalBaru = "Hari ini, Sedang berlangsung";
    if (typeof apiModule.editSesi === "function") {
      try {
        await apiModule.editSesi(sesi.id, {
          ...sesi,
          status: "Berlangsung",
          jadwal: jadwalBaru,
        });
      } catch {
        // Fallback lokal
      }
    }

    setSesiList((prev) => {
      const next = prev.map((item) =>
        item.id === sesi.id
          ? {
              ...item,
              status: "Berlangsung",
              jadwal: jadwalBaru,
            }
          : item,
      );
      simpanKeLokal(SESI_STORAGE_KEY, next);
      return next;
    });
    setInfoBanner(`Sesi "${sesi.judul}" sekarang Berlangsung.`);
  };

  const handleBukaSmartboard = (sesi) => {
    if (typeof onBukaSmartboard === "function") {
      onBukaSmartboard(sesi);
      return;
    }
    setInfoBanner(
      `Smartboard dibuka untuk sesi "${sesi.judul}" (${sesi.kelas}).`,
    );
  };

  const handleLihatLaporan = (sesi) => {
    if (typeof onLihatLaporan === "function") {
      onLihatLaporan(sesi);
      return;
    }
    setInfoBanner(`Menampilkan laporan hasil sesi "${sesi.judul}".`);
  };

  const renderPrimaryAction = (sesi) => {
    if (sesi.status === "Berlangsung") {
      return (
        <button
          type="button"
          onClick={() => handleBukaSmartboard(sesi)}
          style={{
            padding: "6px 12px",
            borderRadius: "8px",
            border: "none",
            background: "#10b981",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Buka di smartboard
        </button>
      );
    }

    if (sesi.status === "Terjadwal") {
      return (
        <button
          type="button"
          onClick={() => handleMulaiSekarang(sesi)}
          style={{
            padding: "6px 12px",
            borderRadius: "8px",
            border: "1px solid #bfdbfe",
            background: "#eff6ff",
            color: "#1d4ed8",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Mulai sekarang
        </button>
      );
    }

    if (sesi.status === "Selesai") {
      return (
        <button
          type="button"
          onClick={() => handleLihatLaporan(sesi)}
          style={{
            padding: "6px 12px",
            borderRadius: "8px",
            border: "1px solid #c7d2fe",
            background: "#eef2ff",
            color: "#4338ca",
            fontSize: "12px",
            fontWeight: 600,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Lihat laporan
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => bukaModalEdit(sesi)}
        style={{
          padding: "6px 12px",
          borderRadius: "8px",
          border: "1px solid #bfdbfe",
          background: "#eff6ff",
          color: "#1d4ed8",
          fontSize: "12px",
          fontWeight: 600,
          cursor: "pointer",
          whiteSpace: "nowrap",
        }}
      >
        Lanjutkan
      </button>
    );
  };

  const tabs = ["Semua", "Berlangsung", "Terjadwal", "Selesai", "Draf"];

  return (
    <section
      style={{
        padding: "24px 28px",
        background: "#f8fafc",
        minHeight: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: "24px",
              fontWeight: 700,
              color: "#0f172a",
            }}
          >
            Sesi game
          </h1>
          <p
            style={{
              margin: "6px 0 0",
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            Sesi = kuis + template game + kelas + jadwal. Buka sesi di
            smartboard saat pelajaran dimulai.
          </p>
        </div>

        <button
          type="button"
          onClick={bukaModalBuat}
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            border: "none",
            background: "#2563eb",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          + Buat sesi
        </button>
      </div>

      {infoBanner && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#eef2ff",
            border: "1px solid #c7d2fe",
            color: "#3730a3",
            padding: "10px 14px",
            borderRadius: "10px",
            fontSize: "13px",
            marginBottom: "18px",
          }}
        >
          <span>{infoBanner}</span>
          <button
            type="button"
            onClick={() => setInfoBanner("")}
            style={{
              border: "none",
              background: "transparent",
              color: "#3730a3",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* 3 Kartu Ringkasan */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "16px",
          marginBottom: "20px",
        }}
      >
        <div
          onClick={() => setActiveTab("Berlangsung")}
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "16px 18px",
            display: "flex",
            alignItems: "center",
            gap: "14px",
            cursor: "pointer",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#d1fae5",
              color: "#059669",
              fontWeight: 700,
              fontSize: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {counts.Berlangsung}
          </div>
          <div>
            <div
              style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}
            >
              Berlangsung
            </div>
            <div
              style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}
            >
              Sedang dimainkan
            </div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("Terjadwal")}
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "16px 18px",
            display: "flex",
            alignItems: "center",
            gap: "14px",
            cursor: "pointer",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#dbeafe",
              color: "#2563eb",
              fontWeight: 700,
              fontSize: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {counts.Terjadwal}
          </div>
          <div>
            <div
              style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}
            >
              Terjadwal
            </div>
            <div
              style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}
            >
              Minggu ini
            </div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab("Draf")}
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "16px 18px",
            display: "flex",
            alignItems: "center",
            gap: "14px",
            cursor: "pointer",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#ffedd5",
              color: "#ea580c",
              fontWeight: 700,
              fontSize: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {counts.Draf}
          </div>
          <div>
            <div
              style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}
            >
              Draf
            </div>
            <div
              style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}
            >
              Belum lengkap
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                border: isActive ? "none" : "1px solid #e2e8f0",
                background: isActive ? "#1e293b" : "#ffffff",
                color: isActive ? "#ffffff" : "#475569",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {tab} ({counts[tab]})
            </button>
          );
        })}
      </div>

      {/* Tabel Sesi */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          overflowX: "auto",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            minWidth: "780px",
          }}
        >
          <thead>
            <tr
              style={{
                borderBottom: "1px solid #e2e8f0",
                color: "#64748b",
                fontSize: "12px",
              }}
            >
              <th style={{ padding: "14px 18px", fontWeight: 600 }}>Sesi</th>
              <th style={{ padding: "14px 14px", fontWeight: 600 }}>
                Template
              </th>
              <th style={{ padding: "14px 14px", fontWeight: 600 }}>Kelas</th>
              <th style={{ padding: "14px 14px", fontWeight: 600 }}>Jadwal</th>
              <th style={{ padding: "14px 14px", fontWeight: 600 }}>Status</th>
              <th style={{ padding: "14px 18px", fontWeight: 600 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredSesi.length === 0 ? (
              <tr>
                <td
                  colSpan="6"
                  style={{
                    padding: "40px 18px",
                    textAlign: "center",
                    color: "#64748b",
                    fontSize: "13px",
                  }}
                >
                  Belum ada sesi untuk status "{activeTab}".
                </td>
              </tr>
            ) : (
              filteredSesi.map((sesi) => {
                const tplStyle = TEMPLATE_STYLES[sesi.template] || {
                  bg: "#f1f5f9",
                  color: "#334155",
                };
                const stStyle = STATUS_STYLES[sesi.status] || {
                  bg: "#f1f5f9",
                  color: "#475569",
                };

                return (
                  <tr
                    key={sesi.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      verticalAlign: "middle",
                    }}
                  >
                    <td style={{ padding: "16px 18px", maxWidth: "240px" }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: "14px",
                          color: "#0f172a",
                          marginBottom: "3px",
                        }}
                      >
                        {sesi.judul}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          lineHeight: 1.4,
                        }}
                      >
                        {sesi.bab} · mode {sesi.mode}
                      </div>
                    </td>

                    <td style={{ padding: "16px 14px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 10px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: tplStyle.bg,
                          color: tplStyle.color,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {sesi.template}
                      </span>
                    </td>

                    <td
                      style={{
                        padding: "16px 14px",
                        fontSize: "13px",
                        color: "#334155",
                        whiteSpace: "pre-line",
                      }}
                    >
                      {sesi.kelas.replace(" ", "\n")}
                    </td>

                    <td
                      style={{
                        padding: "16px 14px",
                        fontSize: "13px",
                        color: "#334155",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {sesi.jadwal}
                    </td>

                    <td style={{ padding: "16px 14px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 10px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: stStyle.bg,
                          color: stStyle.color,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {sesi.status}
                      </span>
                    </td>

                    <td style={{ padding: "16px 18px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          flexWrap: "nowrap",
                        }}
                      >
                        {renderPrimaryAction(sesi)}

                        <button
                          type="button"
                          onClick={() => bukaModalEdit(sesi)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            color: "#334155",
                            fontSize: "12px",
                            fontWeight: 500,
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDuplikat(sesi)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            color: "#334155",
                            fontSize: "12px",
                            fontWeight: 500,
                            cursor: "pointer",
                          }}
                        >
                          Duplikat
                        </button>

                        <button
                          type="button"
                          onClick={() => handleHapus(sesi.id, sesi.judul)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "8px",
                            border: "1px solid #fecaca",
                            background: "#fff5f5",
                            color: "#dc2626",
                            fontSize: "12px",
                            fontWeight: 500,
                            cursor: "pointer",
                          }}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Buat / Edit Sesi */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "460px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 14px", fontSize: "18px" }}>
              {formData.id !== null ? "Edit Sesi Game" : "Buat Sesi Baru"}
            </h3>

            <form onSubmit={handleSimpanSesi}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Judul Sesi
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={formData.judul}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, judul: e.target.value }))
                  }
                  placeholder="Contoh: Pemanasan Bab 3"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {kuisOptions.length > 0 && (
                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Pilih Kuis dari Bank Soal
                  </label>
                  <select
                    value={formData.kuisId}
                    onChange={(e) => {
                      const val = e.target.value;
                      const found = kuisOptions.find(
                        (k) => String(k.id) === val,
                      );
                      setFormData((prev) => ({
                        ...prev,
                        kuisId: val,
                        bab: found ? `${found.bab} · ${found.judul}` : prev.bab,
                      }));
                    }}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="">-- Pilih Kuis (Opsional) --</option>
                    {kuisOptions.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.judul} ({k.mapel})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Bab / Topik
                </label>
                <input
                  type="text"
                  value={formData.bab}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, bab: e.target.value }))
                  }
                  placeholder="Contoh: Bab 3 · Barisan dan deret"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Template Game
                  </label>
                  <select
                    value={formData.template}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        template: e.target.value,
                      }))
                    }
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Speed Clash">Speed Clash</option>
                    <option value="Rebut Sawah">Rebut Sawah</option>
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Mode
                  </label>
                  <select
                    value={formData.mode}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, mode: e.target.value }))
                    }
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Latihan">Latihan</option>
                    <option value="Arena">Arena</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Kelas
                  </label>
                  <input
                    type="text"
                    list="daftar-kelas-sesi"
                    value={formData.kelas}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        kelas: e.target.value,
                      }))
                    }
                    placeholder="Contoh: XI IPA 1"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      boxSizing: "border-box",
                    }}
                  />
                  <datalist id="daftar-kelas-sesi">
                    {kelasOptions.map((namaKls) => (
                      <option key={namaKls} value={namaKls} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Berlangsung">Berlangsung</option>
                    <option value="Terjadwal">Terjadwal</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Draf">Draf</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Jadwal
                </label>
                <input
                  type="text"
                  value={formData.jadwal}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, jadwal: e.target.value }))
                  }
                  placeholder="Contoh: Hari ini, 07.30 atau Kamis 3 Des, 09.00"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: "9px 18px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#2563eb",
                    color: "#ffffff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {isSaving ? "Menyimpan..." : "Simpan Sesi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default SesiGame;
