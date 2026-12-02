import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function TambahSoal({ tambahSoal }) {
  const navigate = useNavigate();
  const [pertanyaan, setPertanyaan] = useState("");
  const [kategori, setKategori] = useState("Umum");
  const [jenisSoal, setJenisSoal] = useState("Pilihan Ganda");
  const [opsiA, setOpsiA] = useState("");
  const [opsiB, setOpsiB] = useState("");
  const [opsiC, setOpsiC] = useState("");
  const [opsiD, setOpsiD] = useState("");
  const [jawabanBenar, setJawabanBenar] = useState("");
  const [pesanError, setPesanError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!pertanyaan.trim() || !jawabanBenar) {
      setPesanError("Pertanyaan dan jawaban benar wajib diisi.");
      return;
    }

    if (typeof tambahSoal === "function") {
      tambahSoal({
        id: Date.now(),
        pertanyaan: pertanyaan.trim(),
        kategori,
        jenisSoal,
        opsi: {
          A: opsiA.trim(),
          B: opsiB.trim(),
          C: opsiC.trim(),
          D: opsiD.trim(),
        },
        jawabanBenar,
      });
    }

    navigate("/");
  };

  return (
    <section className="page-content">
      <div className="form-card">
        <div className="table-heading">
          <div>
            <h3>Tambah Soal Baru</h3>
            <p>Isi detail pertanyaan, kategori, dan kunci jawaban.</p>
          </div>
        </div>

        {pesanError && <p className="error-text">{pesanError}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="pertanyaan">Pertanyaan</label>
            <textarea
              id="pertanyaan"
              rows="3"
              value={pertanyaan}
              onChange={(e) => setPertanyaan(e.target.value)}
              placeholder="Tuliskan pertanyaan kuis di sini..."
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="kategori">Kategori Mata Pelajaran</label>
              <select
                id="kategori"
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
              >
                <option value="Umum">Pengetahuan Umum</option>
                <option value="Matematika">Matematika</option>
                <option value="IPA">Ilmu Pengetahuan Alam (IPA)</option>
                <option value="Informatika">Informatika</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="jenisSoal">Jenis Soal</label>
              <select
                id="jenisSoal"
                value={jenisSoal}
                onChange={(e) => setJenisSoal(e.target.value)}
              >
                <option value="Pilihan Ganda">Pilihan Ganda</option>
                <option value="Benar / Salah">Benar / Salah</option>
              </select>
            </div>
          </div>

          <div className="table-heading">
            <div>
              <h3>Pilihan Jawaban</h3>
              <p>Lengkapi opsi jawaban lalu pilih kunci jawaban yang benar.</p>
            </div>
          </div>

          <div className="opsi-grid">
            <div className="form-group">
              <label htmlFor="opsiA">Jawaban A</label>
              <input
                id="opsiA"
                type="text"
                value={opsiA}
                onChange={(e) => setOpsiA(e.target.value)}
                placeholder="Masukkan pilihan A..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="opsiB">Jawaban B</label>
              <input
                id="opsiB"
                type="text"
                value={opsiB}
                onChange={(e) => setOpsiB(e.target.value)}
                placeholder="Masukkan pilihan B..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="opsiC">Jawaban C</label>
              <input
                id="opsiC"
                type="text"
                value={opsiC}
                onChange={(e) => setOpsiC(e.target.value)}
                placeholder="Masukkan pilihan C..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="opsiD">Jawaban D</label>
              <input
                id="opsiD"
                type="text"
                value={opsiD}
                onChange={(e) => setOpsiD(e.target.value)}
                placeholder="Masukkan pilihan D..."
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="jawabanBenar">Jawaban Benar</label>
            <select
              id="jawabanBenar"
              value={jawabanBenar}
              onChange={(e) => setJawabanBenar(e.target.value)}
            >
              <option value="">Pilih jawaban benar</option>
              <option value="A">Pilihan A</option>
              <option value="B">Pilihan B</option>
              <option value="C">Pilihan C</option>
              <option value="D">Pilihan D</option>
            </select>
          </div>

          <div className="form-actions">
            <Link to="/" className="btn-secondary">
              Batal
            </Link>
            <button type="submit" className="btn-primary">
              Simpan Soal
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default TambahSoal;

