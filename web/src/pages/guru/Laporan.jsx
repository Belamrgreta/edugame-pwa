import { useState, useMemo } from "react";
import * as apiModule from "../../services/api";

const DATA_LAPORAN_CONTOH = {
  "XI IPA 2": {
    "Semua kuis": {
      "November 2026": {
        sesiDimainkan: 12,
        subSesi: "4 sesi per minggu",
        rataRataSkor: 71,
        subSkor: "+6 dari Oktober",
        partisipasi: "94%",
        subPartisipasi: "30 dari 32 siswa aktif",
        akurasiHots: "44%",
        subHots: "Di bawah target 60%",
        bloom: [
          { level: "C1", persen: 88, rendah: false },
          { level: "C2", persen: 79, rendah: false },
          { level: "C3", persen: 64, rendah: false },
          { level: "C4", persen: 48, rendah: true },
          { level: "C5", persen: 35, rendah: true },
        ],
        saran:
          "Saran: tambah 2–3 soal C4 per sesi, dan pakai Rebut Sawah supaya soal analisis dikerjakan berdiskusi.",
        siswaPerluPerhatian: [
          {
            inisial: "BP",
            nama: "Bagas Pratama",
            catatan: "Akurasi C3 rendah, sering menjawab di 2 detik pertama",
            nilai: "48",
          },
          {
            inisial: "IP",
            nama: "Intan Permata",
            catatan: "Tidak ikut 3 sesi terakhir",
            nilai: "—",
          },
          {
            inisial: "FR",
            nama: "Fajar Ramadhan",
            catatan: "Skor turun 15 poin dalam 2 minggu",
            nilai: "55",
          },
          {
            inisial: "RM",
            nama: "Risky Maulana",
            catatan: "Benar di C1–C2, hampir selalu salah di C4",
            nilai: "58",
          },
        ],
        soalPalingSulit: [
          {
            id: 1,
            soal: "Tabungan naik Rp5.000 per minggu dari Rp20.000. Kapan mencapai Rp100.000?",
            bloom: "C4",
            benar: "31%",
            pengecoh: "Jawaban 20 minggu (lupa nilai awal)",
          },
          {
            id: 2,
            soal: "Model mana yang cocok untuk pertumbuhan bakteri: aritmetika atau geometri?",
            bloom: "C5",
            benar: "35%",
            pengecoh: "Aritmetika",
          },
          {
            id: 3,
            soal: "Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?",
            bloom: "C3",
            benar: "52%",
            pengecoh: "100 (lupa suku pertama)",
          },
        ],
      },
    },
  },
};

function escapeCsv(val) {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function Laporan({ onTinjauSoal }) {
  const [kelas, setKelas] = useState("XI IPA 2");
  const [kuis, setKuis] = useState("Semua kuis");
  const [periode, setPeriode] = useState("November 2026");
  const [soalTinjau, setSoalTinjau] = useState(null);

  const laporanAktif = useMemo(() => {
    const byKelas =
      DATA_LAPORAN_CONTOH[kelas] || DATA_LAPORAN_CONTOH["XI IPA 2"];
    const byKuis = byKelas[kuis] || byKelas["Semua kuis"];
    return byKuis[periode] || byKuis["November 2026"];
  }, [kelas, kuis, periode]);

  const handleEksporExcel = () => {
    const lines = [
      ["Ringkasan Laporan", kelas, kuis, periode],
      ["Sesi dimainkan", laporanAktif.sesiDimainkan, laporanAktif.subSesi],
      ["Rata-rata skor", laporanAktif.rataRataSkor, laporanAktif.subSkor],
      ["Partisipasi", laporanAktif.partisipasi, laporanAktif.subPartisipasi],
      ["Akurasi soal HOTS", laporanAktif.akurasiHots, laporanAktif.subHots],
      [],
      ["Level Bloom", "Persentase Benar (%)"],
      ...laporanAktif.bloom.map((b) => [b.level, `${b.persen}%`]),
      [],
      ["Soal", "Bloom", "Benar", "Pengecoh terbanyak"],
      ...laporanAktif.soalPalingSulit.map((s) => [
        s.soal,
        s.bloom,
        s.benar,
        s.pengecoh,
      ]),
    ];

    const csv = lines.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-${kelas.toLowerCase().replace(/\s+/g, "-")}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleEksporPdf = () => {
    window.print();
  };

  const handleKlikTinjau = (item) => {
    if (typeof onTinjauSoal === "function") {
      onTinjauSoal(item);
    } else {
      setSoalTinjau(item);
    }
  };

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
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "12px",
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
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            onClick={handleEksporExcel}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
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

      {/* Filter Bar */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "14px 16px",
          display: "flex",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "16px",
        }}
      >
        <div>
          <div
            style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}
          >
            Kelas
          </div>
          <select
            value={kelas}
            onChange={(e) => setKelas(e.target.value)}
            style={{
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "13px",
            }}
          >
            <option value="XI IPA 2">XI IPA 2</option>
            <option value="XI IPA 1">XI IPA 1</option>
          </select>
        </div>

        <div>
          <div
            style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}
          >
            Kuis
          </div>
          <select
            value={kuis}
            onChange={(e) => setKuis(e.target.value)}
            style={{
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "13px",
            }}
          >
            <option value="Semua kuis">Semua kuis</option>
            <option value="Barisan dan Deret">Barisan dan Deret</option>
          </select>
        </div>

        <div>
          <div
            style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}
          >
            Periode
          </div>
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
            style={{
              padding: "7px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "13px",
            }}
          >
            <option value="November 2026">November 2026</option>
            <option value="Oktober 2026">Oktober 2026</option>
          </select>
        </div>
      </div>

      {/* 4 Kartu Metrik */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "14px 16px",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Sesi dimainkan
          </div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
            {laporanAktif.sesiDimainkan}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
            {laporanAktif.subSesi}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "14px 16px",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Rata-rata skor
          </div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
            {laporanAktif.rataRataSkor}
          </div>
          <div style={{ fontSize: "11px", color: "#16a34a", marginTop: "4px" }}>
            {laporanAktif.subSkor}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "14px 16px",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b" }}>Partisipasi</div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
            {laporanAktif.partisipasi}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
            {laporanAktif.subPartisipasi}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "14px 16px",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Akurasi soal HOTS
          </div>
          <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px" }}>
            {laporanAktif.akurasiHots}
          </div>
          <div style={{ fontSize: "11px", color: "#ea580c", marginTop: "4px" }}>
            {laporanAktif.subHots}
          </div>
        </div>
      </div>

      {/* Baris Tengah: Grafik Bloom & Siswa Perlu Perhatian */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "16px",
          marginBottom: "18px",
        }}
      >
        {/* Grafik Bloom */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "18px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
            Akurasi turun tajam mulai level C4
          </h2>
          <p
            style={{ margin: "4px 0 18px", fontSize: "12px", color: "#64748b" }}
          >
            Persentase jawaban benar per level Bloom, {kelas}, {periode}
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "12px",
              height: "180px",
              padding: "12px 8px 6px",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            {laporanAktif.bloom.map((b) => (
              <div
                key={b.level}
                style={{
                  flex: 1,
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
                    marginBottom: "4px",
                  }}
                >
                  {b.persen}%
                </span>
                <div
                  style={{
                    width: "100%",
                    maxWidth: "46px",
                    height: `${Math.max(b.persen, 12)}%`,
                    background: b.rendah ? "#f97316" : "#2563eb",
                    borderRadius: "6px 6px 0 0",
                  }}
                />
                <span
                  style={{
                    fontSize: "11px",
                    color: "#64748b",
                    marginTop: "6px",
                  }}
                >
                  {b.level}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: "14px",
              padding: "10px 12px",
              borderRadius: "8px",
              background: "#fffbeb",
              border: "1px solid #fde68a",
              fontSize: "12px",
              color: "#92400e",
            }}
          >
            {laporanAktif.saran}
          </div>
        </div>

        {/* Siswa Perlu Perhatian */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "18px",
          }}
        >
          <h2 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700 }}>
            Siswa perlu perhatian
          </h2>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            {laporanAktif.siswaPerluPerhatian.map((s) => (
              <div
                key={s.nama}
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
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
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
                    {s.inisial}
                  </div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700 }}>
                      {s.nama}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                      {s.catatan}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>
                  {s.nilai}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel Soal Paling Sulit */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
          padding: "18px",
          overflowX: "auto",
        }}
      >
        <h2 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: 700 }}>
          Soal paling sulit
        </h2>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
            fontSize: "13px",
            minWidth: "650px",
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
              <th style={{ padding: "10px 8px" }}>Soal</th>
              <th style={{ padding: "10px 8px" }}>Bloom</th>
              <th style={{ padding: "10px 8px" }}>Benar</th>
              <th style={{ padding: "10px 8px" }}>Pengecoh terbanyak</th>
              <th style={{ padding: "10px 8px" }}></th>
            </tr>
          </thead>
          <tbody>
            {laporanAktif.soalPalingSulit.map((item) => (
              <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 8px", fontWeight: 500 }}>
                  {item.soal}
                </td>
                <td style={{ padding: "12px 8px" }}>{item.bloom}</td>
                <td style={{ padding: "12px 8px", fontWeight: 700 }}>
                  {item.benar}
                </td>
                <td style={{ padding: "12px 8px", color: "#64748b" }}>
                  {item.pengecoh}
                </td>
                <td style={{ padding: "12px 8px", textAlign: "right" }}>
                  <button
                    type="button"
                    onClick={() => handleKlikTinjau(item)}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#2563eb",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Tinjau soal
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Tinjau Soal jika tidak ada handler eksternal */}
      {soalTinjau && (
        <div
          onClick={() => setSoalTinjau(null)}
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
              borderRadius: "12px",
              padding: "20px",
              maxWidth: "460px",
              width: "100%",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: "16px" }}>
              Tinjau Soal ({soalTinjau.bloom})
            </h3>
            <p style={{ margin: "0 0 10px", fontSize: "14px" }}>
              {soalTinjau.soal}
            </p>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              <div>Tingkat benar: {soalTinjau.benar}</div>
              <div>Pengecoh terbanyak: {soalTinjau.pengecoh}</div>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "16px",
              }}
            >
              <button
                type="button"
                onClick={() => setSoalTinjau(null)}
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
