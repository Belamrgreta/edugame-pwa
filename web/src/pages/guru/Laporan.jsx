import { useState, useEffect } from "react";
import * as apiModule from "../../services/api";

const FALLBACK_ANALITIK = {
  ringkasan: {
    sesiDimainkan: 12,
    catatanSesi: "4 sesi per minggu",
    rataRataSkor: 71,
    catatanSkor: "+6 dari Oktober",
    partisipasi: 94,
    catatanPartisipasi: "30 dari 32 siswa aktif",
    akurasiHots: 44,
    catatanHots: "Di bawah target 60%",
  },
  bloomAkurasi: [
    { level: "C1", akurasi: 88 },
    { level: "C2", akurasi: 79 },
    { level: "C3", akurasi: 64 },
    { level: "C4", akurasi: 48 },
    { level: "C5", akurasi: 35 },
  ],
  saranBloom:
    "Akurasi turun tajam pada level C4 & C5. Disarankan menambah latihan penalaran/analisis sebelum sesi kuis berikutnya.",
  siswaPerluPerhatian: [
    {
      id: "s-1",
      nama: "Bagas Pratama",
      skor: 48,
      catatan: "Akurasi C3 rendah, sering menjawab di 2 detik pertama",
    },
    {
      id: "s-2",
      nama: "Intan Permata",
      skor: null,
      catatan: "Tidak ikut 3 sesi terakhir",
    },
    {
      id: "s-3",
      nama: "Fajar Ramadhan",
      skor: 55,
      catatan: "Skor turun 15 poin dalam 2 minggu",
    },
    {
      id: "s-4",
      nama: "Risky Maulana",
      skor: 58,
      catatan: "Benar di C1–C2, hampir selalu salah di C4",
    },
  ],
  soalPalingSulit: [
    {
      id: "q-1",
      pertanyaan:
        "Analisis perubahan nilai fungsi kuadrat ketika koefisien a diubah dari positif menjadi negatif pada interval tertentu.",
      levelBloom: "C4",
      persentaseBenar: 32,
      persentaseSalah: 68,
    },
    {
      id: "q-2",
      pertanyaan:
        "Evaluasi strategi penyelesaian sistem pertidaksamaan linear dua variabel pada kasus optimasi produksi.",
      levelBloom: "C5",
      persentaseBenar: 27,
      persentaseSalah: 73,
    },
  ],
  opsiFilter: {
    kelas: ["XI IPA 2", "XI IPA 1", "XII IPA 1"],
    kuis: ["Semua kuis", "Kuis Fungsi & Persamaan", "Evaluasi HOTS Bab 2"],
    periode: ["November 2026", "Desember 2026", "Semua periode"],
  },
};

function getInisial(nama = "") {
  const bersih = String(nama).trim();
  if (!bersih) return "SW";
  return (
    bersih
      .split(/\s+/)
      .slice(0, 2)
      .map((bagian) => bagian[0]?.toUpperCase() || "")
      .join("") || "SW"
  );
}

function Laporan() {
  const [filterKelas, setFilterKelas] = useState("XI IPA 2");
  const [filterKuis, setFilterKuis] = useState("Semua kuis");
  const [filterPeriode, setFilterPeriode] = useState("November 2026");

  const [analitik, setAnalitik] = useState(FALLBACK_ANALITIK);
  const [daftarSesi, setDaftarSesi] = useState([]);
  const [sesiTerpilih, setSesiTerpilih] = useState(null);
  const [pesertaSesi, setPesertaSesi] = useState([]);
  const [soalModal, setSoalModal] = useState(null);
  const [memuat, setMemuat] = useState(false);

  useEffect(() => {
    let aktif = true;

    const muatDataLaporan = async () => {
      setMemuat(true);
      try {
        const [dataAnalitik, dataSesi] = await Promise.all([
          typeof apiModule.ambilAnalitikLaporan === "function"
            ? apiModule
                .ambilAnalitikLaporan({
                  kelas: filterKelas,
                  kuis: filterKuis,
                  periode: filterPeriode,
                })
                .catch(() => null)
            : Promise.resolve(null),
          typeof apiModule.ambilDaftarLaporan === "function"
            ? apiModule.ambilDaftarLaporan().catch(() => [])
            : Promise.resolve([]),
        ]);

        if (!aktif) return;

        if (dataAnalitik && typeof dataAnalitik === "object") {
          const punyaDataDb =
            Number(dataAnalitik?.ringkasan?.sesiDimainkan || 0) > 0 ||
            (Array.isArray(dataAnalitik?.soalPalingSulit) &&
              dataAnalitik.soalPalingSulit.length > 0);

          setAnalitik({
            ringkasan: {
              ...FALLBACK_ANALITIK.ringkasan,
              ...(dataAnalitik.ringkasan || {}),
              ...(punyaDataDb
                ? {}
                : {
                    sesiDimainkan: FALLBACK_ANALITIK.ringkasan.sesiDimainkan,
                    rataRataSkor: FALLBACK_ANALITIK.ringkasan.rataRataSkor,
                    partisipasi: FALLBACK_ANALITIK.ringkasan.partisipasi,
                    akurasiHots: FALLBACK_ANALITIK.ringkasan.akurasiHots,
                  }),
            },
            bloomAkurasi:
              Array.isArray(dataAnalitik.bloomAkurasi) &&
              dataAnalitik.bloomAkurasi.length > 0
                ? dataAnalitik.bloomAkurasi
                : FALLBACK_ANALITIK.bloomAkurasi,
            saranBloom: dataAnalitik.saranBloom || FALLBACK_ANALITIK.saranBloom,
            siswaPerluPerhatian:
              Array.isArray(dataAnalitik.siswaPerluPerhatian) &&
              dataAnalitik.siswaPerluPerhatian.length > 0
                ? dataAnalitik.siswaPerluPerhatian
                : FALLBACK_ANALITIK.siswaPerluPerhatian,
            soalPalingSulit:
              Array.isArray(dataAnalitik.soalPalingSulit) &&
              dataAnalitik.soalPalingSulit.length > 0
                ? dataAnalitik.soalPalingSulit
                : FALLBACK_ANALITIK.soalPalingSulit,
            opsiFilter: {
              kelas:
                dataAnalitik.opsiFilter?.kelas?.length > 0
                  ? dataAnalitik.opsiFilter.kelas
                  : FALLBACK_ANALITIK.opsiFilter.kelas,
              kuis:
                dataAnalitik.opsiFilter?.kuis?.length > 0
                  ? dataAnalitik.opsiFilter.kuis
                  : FALLBACK_ANALITIK.opsiFilter.kuis,
              periode:
                dataAnalitik.opsiFilter?.periode?.length > 0
                  ? dataAnalitik.opsiFilter.periode
                  : FALLBACK_ANALITIK.opsiFilter.periode,
            },
          });
        }

        if (Array.isArray(dataSesi)) {
          setDaftarSesi(dataSesi);
        }
      } finally {
        if (aktif) setMemuat(false);
      }
    };

    muatDataLaporan();
    return () => {
      aktif = false;
    };
  }, [filterKelas, filterKuis, filterPeriode]);

  const handleBukaDetailSesi = async (sesi) => {
    setSesiTerpilih(sesi);
    if (typeof apiModule.ambilPesertaLaporan === "function" && sesi?.id) {
      const daftar = await apiModule.ambilPesertaLaporan(sesi.id);
      setPesertaSesi(Array.isArray(daftar) ? daftar : []);
    } else {
      setPesertaSesi([]);
    }
  };

  const handleEksporExcel = () => {
    const barisCsv = [
      ["Metrik", "Nilai", "Keterangan"],
      [
        "Sesi dimainkan",
        analitik.ringkasan.sesiDimainkan,
        analitik.ringkasan.catatanSesi,
      ],
      [
        "Rata-rata skor",
        analitik.ringkasan.rataRataSkor,
        analitik.ringkasan.catatanSkor,
      ],
      [
        "Partisipasi",
        `${analitik.ringkasan.partisipasi}%`,
        analitik.ringkasan.catatanPartisipasi,
      ],
      [
        "Akurasi soal HOTS",
        `${analitik.ringkasan.akurasiHots}%`,
        analitik.ringkasan.catatanHots,
      ],
      [],
      ["Level Bloom", "Akurasi (%)"],
      ...analitik.bloomAkurasi.map((b) => [b.level, `${b.akurasi}%`]),
      [],
      ["Siswa Perlu Perhatian", "Skor", "Catatan"],
      ...analitik.siswaPerluPerhatian.map((s) => [
        s.nama,
        s.skor ?? "-",
        s.catatan,
      ]),
    ];

    const csvKonten = barisCsv
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvKonten], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-${filterKelas.replace(/\s+/g, "-")}-${filterPeriode.replace(/\s+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleEksporPdf = () => {
    window.print();
  };

  const {
    ringkasan,
    bloomAkurasi,
    saranBloom,
    siswaPerluPerhatian,
    soalPalingSulit,
    opsiFilter,
  } = analitik;

  return (
    <section
      style={{
        padding: "24px 28px",
        background: "#f8fafc",
        minHeight: "100%",
        boxSizing: "border-box",
        color: "#0f172a",
      }}
    >
      {/* Header Judul & Tombol Ekspor */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700 }}>
            Laporan
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
            Capaian kelas per level Bloom, dari semua sesi yang sudah selesai.
            {memuat ? " · Memperbarui data dari database..." : ""}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button
            type="button"
            onClick={handleEksporExcel}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={handleEksporPdf}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Ekspor PDF
          </button>
        </div>
      </div>

      {/* Baris Filter */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "16px 18px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <div>
          <label
            style={{
              display: "block",
              fontSize: "12px",
              fontWeight: 600,
              color: "#475569",
              marginBottom: "6px",
            }}
          >
            Kelas
          </label>
          <select
            value={filterKelas}
            onChange={(e) => setFilterKelas(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "13px",
            }}
          >
            {opsiFilter.kelas.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            style={{
              display: "block",
              fontSize: "12px",
              fontWeight: 600,
              color: "#475569",
              marginBottom: "6px",
            }}
          >
            Kuis
          </label>
          <select
            value={filterKuis}
            onChange={(e) => setFilterKuis(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "13px",
            }}
          >
            {opsiFilter.kuis.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            style={{
              display: "block",
              fontSize: "12px",
              fontWeight: 600,
              color: "#475569",
              marginBottom: "6px",
            }}
          >
            Periode
          </label>
          <select
            value={filterPeriode}
            onChange={(e) => setFilterPeriode(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "13px",
            }}
          >
            {opsiFilter.periode.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Kartu Ringkasan Metrik */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "14px",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "16px 18px",
          }}
        >
          <div
            style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}
          >
            Sesi dimainkan
          </div>
          <div
            style={{ fontSize: "24px", fontWeight: 700, marginBottom: "6px" }}
          >
            {ringkasan.sesiDimainkan}
          </div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            {ringkasan.catatanSesi}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "16px 18px",
          }}
        >
          <div
            style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}
          >
            Rata-rata skor
          </div>
          <div
            style={{ fontSize: "24px", fontWeight: 700, marginBottom: "6px" }}
          >
            {ringkasan.rataRataSkor}
          </div>
          <div style={{ fontSize: "12px", color: "#059669", fontWeight: 500 }}>
            {ringkasan.catatanSkor}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "16px 18px",
          }}
        >
          <div
            style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}
          >
            Partisipasi
          </div>
          <div
            style={{ fontSize: "24px", fontWeight: 700, marginBottom: "6px" }}
          >
            {ringkasan.partisipasi}%
          </div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            {ringkasan.catatanPartisipasi}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "16px 18px",
          }}
        >
          <div
            style={{ fontSize: "12px", color: "#64748b", marginBottom: "6px" }}
          >
            Akurasi soal HOTS
          </div>
          <div
            style={{ fontSize: "24px", fontWeight: 700, marginBottom: "6px" }}
          >
            {ringkasan.akurasiHots}%
          </div>
          <div style={{ fontSize: "12px", color: "#ea580c", fontWeight: 500 }}>
            {ringkasan.catatanHots}
          </div>
        </div>
      </div>

      {/* Grid Utama 2 Kolom: Grafik Bloom + Siswa Perlu Perhatian */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "16px",
          marginBottom: "18px",
        }}
      >
        {/* Kartu Grafik Level Bloom */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
            Akurasi turun tajam mulai level C4
          </h2>
          <p
            style={{ margin: "4px 0 18px", fontSize: "12px", color: "#64748b" }}
          >
            Persentase jawaban benar per level Bloom, {filterKelas},{" "}
            {filterPeriode}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${bloomAkurasi.length}, 1fr)`,
              alignItems: "end",
              gap: "12px",
              height: "190px",
              paddingTop: "24px",
              paddingBottom: "8px",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            {bloomAkurasi.map((item) => {
              const nilai = Math.max(
                0,
                Math.min(100, Number(item.akurasi || 0)),
              );
              const isRendah = nilai < 60;
              return (
                <div
                  key={item.level}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    height: "100%",
                    justifyContent: "flex-end",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      marginBottom: "6px",
                      color: "#0f172a",
                    }}
                  >
                    {nilai}%
                  </span>
                  <div
                    style={{
                      width: "100%",
                      maxWidth: "44px",
                      height: `${Math.max(8, nilai * 1.35)}px`,
                      background: isRendah ? "#f97316" : "#2563eb",
                      borderRadius: "4px 4px 0 0",
                      transition: "height 0.25s ease",
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${bloomAkurasi.length}, 1fr)`,
              gap: "12px",
              marginTop: "8px",
              textAlign: "center",
            }}
          >
            {bloomAkurasi.map((item) => (
              <span
                key={item.level}
                style={{ fontSize: "12px", color: "#64748b", fontWeight: 500 }}
              >
                {item.level}
              </span>
            ))}
          </div>

          <div
            style={{
              marginTop: "16px",
              padding: "12px 14px",
              borderRadius: "8px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
              color: "#334155",
              lineHeight: 1.5,
            }}
          >
            {saranBloom}
          </div>
        </div>

        {/* Kartu Siswa Perlu Perhatian */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <h2 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700 }}>
            Siswa perlu perhatian
          </h2>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            {siswaPerluPerhatian.map((siswa) => (
              <div
                key={siswa.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  paddingBottom: "10px",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "12px" }}
                >
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "999px",
                      background: "#eff6ff",
                      color: "#1d4ed8",
                      fontSize: "12px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {getInisial(siswa.nama)}
                  </div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700 }}>
                      {siswa.nama}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      {siswa.catatan}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "#0f172a",
                    flexShrink: 0,
                  }}
                >
                  {siswa.skor !== null && siswa.skor !== undefined
                    ? siswa.skor
                    : "—"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Soal Paling Sulit (Terhubung ke DB bila ada data soal & jawaban) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "20px",
          marginBottom: "18px",
        }}
      >
        <h2 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700 }}>
          Soal paling sulit
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {soalPalingSulit.map((soal) => (
            <div
              key={soal.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "14px",
                padding: "12px 14px",
                borderRadius: "10px",
                border: "1px solid #f1f5f9",
                background: "#f8fafc",
              }}
            >
              <div style={{ flex: 1 }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "2px 8px",
                    borderRadius: "6px",
                    background: "#fff7ed",
                    color: "#c2410c",
                    fontSize: "11px",
                    fontWeight: 700,
                    marginBottom: "4px",
                  }}
                >
                  {soal.levelBloom} · Benar {soal.persentaseBenar}%
                </span>
                <div style={{ fontSize: "13px", fontWeight: 500 }}>
                  {soal.pertanyaan}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSoalModal(soal)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                Tinjau soal
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Riwayat Sesi dari Tabel sesi_game & peserta_sesi */}
      {daftarSesi.length > 0 && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <h2 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700 }}>
            Riwayat sesi tersimpan di database
          </h2>

          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "13px",
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: "left",
                    borderBottom: "1px solid #e2e8f0",
                    color: "#64748b",
                  }}
                >
                  <th style={{ padding: "8px" }}>Sesi / Kuis</th>
                  <th style={{ padding: "8px" }}>Kelas</th>
                  <th style={{ padding: "8px" }}>Peserta</th>
                  <th style={{ padding: "8px" }}>Rata-rata Poin</th>
                  <th style={{ padding: "8px" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {daftarSesi.map((sesi) => (
                  <tr
                    key={sesi.id}
                    style={{ borderBottom: "1px solid #f1f5f9" }}
                  >
                    <td style={{ padding: "10px 8px", fontWeight: 600 }}>
                      {sesi.judul}
                    </td>
                    <td style={{ padding: "10px 8px" }}>{sesi.kelas}</td>
                    <td style={{ padding: "10px 8px" }}>
                      {sesi.jumlahPeserta} siswa
                    </td>
                    <td style={{ padding: "10px 8px" }}>{sesi.rataRataPoin}</td>
                    <td style={{ padding: "10px 8px" }}>
                      <button
                        type="button"
                        onClick={() => handleBukaDetailSesi(sesi)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Detail nilai
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tinjau Soal */}
      {soalModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "20px",
              maxWidth: "480px",
              width: "100%",
            }}
          >
            <h3
              style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 700 }}
            >
              Tinjau Soal ({soalModal.levelBloom})
            </h3>
            <p
              style={{ margin: "0 0 12px", fontSize: "13px", lineHeight: 1.5 }}
            >
              {soalModal.pertanyaan}
            </p>
            <p
              style={{ margin: "0 0 16px", fontSize: "12px", color: "#64748b" }}
            >
              Jawaban benar: <strong>{soalModal.persentaseBenar}%</strong> ·
              Salah: <strong>{soalModal.persentaseSalah}%</strong>
            </p>
            <div style={{ textAlign: "right" }}>
              <button
                type="button"
                onClick={() => setSoalModal(null)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail Nilai Peserta per Sesi */}
      {sesiTerpilih && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "20px",
              maxWidth: "520px",
              width: "100%",
            }}
          >
            <h3
              style={{ margin: "0 0 4px", fontSize: "16px", fontWeight: 700 }}
            >
              Detail Peserta: {sesiTerpilih.judul}
            </h3>
            <p
              style={{ margin: "0 0 12px", fontSize: "12px", color: "#64748b" }}
            >
              Kelas: {sesiTerpilih.kelas}
            </p>

            {pesertaSesi.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#64748b" }}>
                Belum ada data peserta pada sesi ini.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  maxHeight: "260px",
                  overflowY: "auto",
                }}
              >
                {pesertaSesi.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      background: "#f8fafc",
                      fontSize: "13px",
                    }}
                  >
                    <span>
                      <strong>{p.namaSiswa}</strong>{" "}
                      {p.tim && p.tim !== "-" ? `(${p.tim})` : ""}
                    </span>
                    <strong>{p.poin} poin</strong>
                  </div>
                ))}
              </div>
            )}

            <div style={{ textAlign: "right", marginTop: "14px" }}>
              <button
                type="button"
                onClick={() => setSesiTerpilih(null)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Laporan;
