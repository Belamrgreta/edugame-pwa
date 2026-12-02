
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./KuisBaru.css";

function KuisBaru() {
  const navigate = useNavigate();

  const [namaKuis, setNamaKuis] = useState("");
  const [kategori, setKategori] = useState("Matematika");
  const [deskripsi, setDeskripsi] = useState("");
  const [durasi, setDurasi] = useState(30);

  const simpanKuis = (e) => {
    e.preventDefault();

    const kuisBaru = {
      id: Date.now(),
      nama: namaKuis,
      kategori: kategori,
      deskripsi: deskripsi,
      durasi: Number(durasi),
      jumlahSoal: 0,
      tanggal: new Date().toLocaleDateString("id-ID"),
    };

    const dataLama = JSON.parse(
      localStorage.getItem("dataKuis") || "[]"
    );

    localStorage.setItem(
      "dataKuis",
      JSON.stringify([...dataLama, kuisBaru])
    );

    alert("Kuis berhasil dibuat!");

    navigate("/bank-soal");
  };

  return (
    <div className="kuis-baru-page">

      <div className="kuis-baru-header">
        <div>
          <h2>Buat Kuis Baru</h2>
          <p>
            Buat dan atur kuis pembelajaran untuk siswa.
          </p>
        </div>
      </div>

      <div className="kuis-form-card">

        <form onSubmit={simpanKuis}>

          <div className="form-group">
            <label>Nama Kuis</label>
            <input
              type="text"
              placeholder="Contoh: Kuis Matematika Bab 1"
              value={namaKuis}
              onChange={(e) => setNamaKuis(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Kategori Pelajaran</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
            >
              <option>Matematika</option>
              <option>Biologi</option>
              <option>Sejarah</option>
              <option>Informatika</option>
              <option>Bahasa Indonesia</option>
              <option>Bahasa Inggris</option>
            </select>
          </div>

          <div className="form-group">
            <label>Deskripsi Kuis</label>
            <textarea
              placeholder="Masukkan deskripsi kuis..."
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              rows="4"
            />
          </div>

          <div className="form-group">
            <label>Durasi Pengerjaan (Menit)</label>
            <input
              type="number"
              min="1"
              value={durasi}
              onChange={(e) => setDurasi(e.target.value)}
              required
            />
          </div>

          <div className="kuis-form-actions">

            <button
              type="button"
              className="btn-batal"
              onClick={() => navigate("/bank-soal")}
            >
              Batal
            </button>

            <button
              type="submit"
              className="btn-simpan"
            >
              Simpan Kuis
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}

export default KuisBaru;
