
import React, { useState } from "react";
import "./TambahSoal.jsx";

function TambahSoal() {
  const [jenisSoal, setJenisSoal] = useState("pilihan_ganda");

  const [pertanyaan, setPertanyaan] = useState("");
  const [kategori, setKategori] = useState("Pengetahuan Umum");
  const [jawabanBenar, setJawabanBenar] = useState("");
  const [pilihan, setPilihan] = useState({
    A: "",
    B: "",
    C: "",
    D: ""
  });

  const handlePilihan = (huruf, nilai) => {
    setPilihan({
      ...pilihan,
      [huruf]: nilai
    });
  };

  const handleSimpan = (e) => {
    e.preventDefault();

    const soalBaru = {
      id: Date.now(),
      pertanyaan,
      kategori,
      jenisSoal,
      pilihan: jenisSoal === "pilihan_ganda" ? pilihan : null,
      jawabanBenar
    };

    const dataLama = JSON.parse(
      localStorage.getItem("dataSoal") || "[]"
    );

    localStorage.setItem(
      "dataSoal",
      JSON.stringify([...dataLama, soalBaru])
    );

    alert("Soal berhasil disimpan!");

    setPertanyaan("");
    setJawabanBenar("");
    setPilihan({ A: "", B: "", C: "", D: "" });
  };

  return (
    <div className="soal-container">
      <div className="soal-card">
        <h3>Tambah Soal Baru</h3>
        <p>Isi detail pertanyaan, kategori, dan kunci jawaban.</p>

        <form onSubmit={handleSimpan}>

          <label>Pertanyaan</label>
          <textarea
            placeholder="Tuliskan pertanyaan kuis di sini..."
            value={pertanyaan}
            onChange={(e) => setPertanyaan(e.target.value)}
            required
          />

          <label>Kategori Mata Pelajaran</label>
          <select
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
          >
            <option>Pengetahuan Umum</option>
            <option>Matematika</option>
            <option>Bahasa Indonesia</option>
            <option>IPA</option>
            <option>IPS</option>
            <option>Informatika</option>
          </select>

          <label>Jenis Soal</label>
          <select
            value={jenisSoal}
            onChange={(e) => {
              setJenisSoal(e.target.value);
              setJawabanBenar("");
            }}
          >
            <option value="pilihan_ganda">Pilihan Ganda</option>
            <option value="essay">Essay</option>
          </select>

          {jenisSoal === "pilihan_ganda" && (
            <div className="pilihan-area">
              <h4>Pilihan Jawaban</h4>

              {["A", "B", "C", "D"].map((huruf) => (
                <div className="pilihan-item" key={huruf}>
                  <label>Jawaban {huruf}</label>
                  <input
                    type="text"
                    placeholder={`Masukkan pilihan ${huruf}...`}
                    value={pilihan[huruf]}
                    onChange={(e) =>
                      handlePilihan(huruf, e.target.value)
                    }
                    required
                  />
                </div>
              ))}

              <label>Jawaban Benar</label>
              <select
                value={jawabanBenar}
                onChange={(e) => setJawabanBenar(e.target.value)}
                required
              >
                <option value="">Pilih jawaban benar</option>
                {["A", "B", "C", "D"].map((huruf) => (
                  <option key={huruf} value={huruf}>
                    Jawaban {huruf}
                  </option>
                ))}
              </select>
            </div>
          )}

          {jenisSoal === "essay" && (
            <div className="essay-area">
              <h4>Kunci Jawaban Essay</h4>
              <textarea
                placeholder="Tuliskan pedoman atau kunci jawaban essay..."
                value={jawabanBenar}
                onChange={(e) => setJawabanBenar(e.target.value)}
                required
              />
            </div>
          )}

          <div className="tombol-area">
            <button
              type="button"
              className="btn-batal"
              onClick={() => window.history.back()}
            >
              Batal
            </button>

            <button type="submit" className="btn-simpan">
              Simpan Soal
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default TambahSoal;
