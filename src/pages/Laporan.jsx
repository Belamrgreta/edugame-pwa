
import React, { useState } from "react";
import "./Laporan.jsx";

function Laporan() {
  const [kelas, setKelas] = useState("XII IPA 2");
  const [kuis, setKuis] = useState("Semua kuis");
  const [periode, setPeriode] = useState("November 2026");

  const statistik = [
    {
      judul: "Sesi dimainkan",
      angka: "12",
      keterangan: "4 sesi per minggu",
    },
    {
      judul: "Rata-rata skor",
      angka: "71",
      keterangan: "+6 dari Oktober",
    },
    {
      judul: "Partisipasi",
      angka: "94%",
      keterangan: "30 dari 32 siswa aktif",
    },
    {
      judul: "Akurasi soal HOTS",
      angka: "44%",
      keterangan: "Di bawah target 60%",
      warning: true,
    },
  ];

  const grafik = [
    { level: "C1", nilai: 88 },
    { level: "C2", nilai: 79 },
    { level: "C3", nilai: 64 },
    { level: "C4", nilai: 48 },
    { level: "C5", nilai: 35 },
  ];

  const siswa = [
    {
      nama: "Bagas Pratama",
      inisial: "BP",
      keterangan: "Akurasi C3 rendah, sering menjawab di 2 detik pertama",
      nilai: 48,
    },
    {
      nama: "Intan Permata",
      inisial: "IP",
      keterangan: "Tidak ikut 3 sesi terakhir",
      nilai: "-",
    },
    {
      nama: "Fajar Ramadhan",
      inisial: "FR",
      keterangan: "Skor turun 5 poin dalam 2 minggu",
      nilai: 55,
    },
    {
      nama: "Rizky Maulana",
      inisial: "RM",
      keterangan: "Benar di C1-C2, hampir selalu salah di C4",
      nilai: 58,
    },
  ];

  const soalSulit = [
    {
      soal: "Tabungan naik Rp5.000 per minggu dari Rp20.000. Kapan mencapai Rp100.000?",
      bloom: "C4",
      benar: "31%",
      pengecoh: "Jawaban 20 minggu (lupa nilai awal)",
    },
    {
      soal: "Model mana yang cocok untuk pertumbuhan bakteri: aritmetika atau geometri?",
      bloom: "C5",
      benar: "35%",
      pengecoh: "Aritmetika",
    },
    {
      soal: "Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?",
      bloom: "C3",
      benar: "52%",
      pengecoh: "100 (lupa suku pertama)",
    },
  ];

  const eksporExcel = () => {
    const baris = [
      ["LAPORAN EDUGAME"],
      ["Kelas", kelas],
      ["Kuis", kuis],
      ["Periode", periode],
      [],
      ["Statistik", "Nilai"],
      ...statistik.map((item) => [item.judul, item.angka]),
      [],
      ["Level Bloom", "Akurasi"],
      ...grafik.map((item) => [item.level, item.nilai + "%"]),
      [],
      ["Nama Siswa", "Keterangan", "Nilai"],
      ...siswa.map((item) => [
        item.nama,
        item.keterangan,
        item.nilai,
      ]),
      [],
      ["Soal", "Bloom", "Benar", "Pengecoh"],
      ...soalSulit.map((item) => [
        item.soal,
        item.bloom,
        item.benar,
        item.pengecoh,
      ]),
    ];

    const csv = baris
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.href = url;
    link.download = "Laporan-EduGame.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const eksporPDF = () => {
    window.print();
  };

  return (
    <div className="laporan-page">

      {/* HEADER */}
      <div className="laporan-header">
        <div>
          <h1>Laporan</h1>
          <p>
            Capaian kelas per level Bloom, dari semua sesi
            yang sudah selesai.
          </p>
        </div>

        <div className="laporan-export">
          <button
            className="btn-export-excel"
            onClick={eksporExcel}
          >
            Ekspor Excel
          </button>

          <button
            className="btn-export-pdf"
            onClick={eksporPDF}
          >
            Ekspor PDF
          </button>
        </div>
      </div>

      {/* FILTER */}
      <div className="laporan-filter">
        <div className="filter-item">
          <label>Kelas</label>
          <select
            value={kelas}
            onChange={(e) => setKelas(e.target.value)}
          >
            <option>XII IPA 2</option>
            <option>XII IPA 1</option>
            <option>XI IPA 1</option>
            <option>XI IPA 2</option>
            <option>X IPS 1</option>
          </select>
        </div>

        <div className="filter-item">
          <label>Kuis</label>
          <select
            value={kuis}
            onChange={(e) => setKuis(e.target.value)}
          >
            <option>Semua kuis</option>
            <option>Matematika</option>
            <option>Biologi</option>
            <option>Sejarah</option>
          </select>
        </div>

        <div className="filter-item">
          <label>Periode</label>
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
          >
            <option>November 2026</option>
            <option>Oktober 2026</option>
            <option>September 2026</option>
            <option>Agustus 2026</option>
          </select>
        </div>
      </div>

      {/* STATISTIK */}
      <div className="laporan-statistik">
        {statistik.map((item, index) => (
          <div className="statistik-card" key={index}>
            <p>{item.judul}</p>
            <h2>{item.angka}</h2>
            <span className={item.warning ? "warning-text" : ""}>
              {item.keterangan}
            </span>
          </div>
        ))}
      </div>

      {/* GRAFIK DAN SISWA */}
      <div className="laporan-content-grid">

        {/* GRAFIK */}
        <div className="laporan-card grafik-card">
          <h3>Akurasi turun tajam mulai level C4</h3>
          <p className="laporan-subtitle">
            Persentase jawaban benar per level Bloom, {kelas},
            {" "}{periode}
          </p>

          <div className="grafik-area">
            {grafik.map((item) => (
              <div className="grafik-column" key={item.level}>
                <span className="grafik-value">
                  {item.nilai}%
                </span>

                <div className="grafik-bar-wrapper">
                  <div
                    className={`grafik-bar ${
                      item.nilai < 60 ? "bar-warning" : ""
                    }`}
                    style={{ height: `${item.nilai}%` }}
                  />
                </div>

                <span className="grafik-label">
                  {item.level}
                </span>
              </div>
            ))}
          </div>

          <div className="grafik-catatan">
            <strong>Saran:</strong> Tambahkan 2–3 soal C4 per pekan,
            dan perkuat Bab Satuan supaya soal analisis dikerjakan
            lebih baik.
          </div>
        </div>

        {/* SISWA PERLU PERHATIAN */}
        <div className="laporan-card siswa-card">
          <h3>Siswa perlu perhatian</h3>

          <div className="siswa-list">
            {siswa.map((item, index) => (
              <div className="siswa-item" key={index}>
                <div className="siswa-avatar">
                  {item.inisial}
                </div>

                <div className="siswa-detail">
                  <h4>{item.nama}</h4>
                  <p>{item.keterangan}</p>
                </div>

                <strong className="siswa-nilai">
                  {item.nilai}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TABEL SOAL SULIT */}
      <div className="laporan-card soal-card">
        <h3>Soal paling sulit</h3>

        <div className="tabel-responsive">
          <table className="laporan-table">
            <thead>
              <tr>
                <th>Soal</th>
                <th>Bloom</th>
                <th>Benar</th>
                <th>Pengecoh terbanyak</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {soalSulit.map((item, index) => (
                <tr key={index}>
                  <td>{item.soal}</td>
                  <td>
                    <span className="bloom-badge">
                      {item.bloom}
                    </span>
                  </td>
                  <td className="nilai-benar">
                    {item.benar}
                  </td>
                  <td>{item.pengecoh}</td>
                  <td>
                    <button
                      className="btn-tinjau"
                      onClick={() =>
                        alert("Meninjau soal: " + item.soal)
                      }
                    >
                      Tinjau soal
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

export default Laporan;
