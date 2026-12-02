
import { useState } from "react";
import { Link } from "react-router-dom";

function TambahSoal({ daftarSoal = [], hapusSoal }) {
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");

  const hasilFilter = daftarSoal.filter((soal) => {
    const cocokSearch =
      soal.pertanyaan?.toLowerCase().includes(search.toLowerCase());

    const cocokKategori =
      kategori === "Semua" || soal.kategori === kategori;

    return cocokSearch && cocokKategori;
  });

  return (
    <section className="page-content">
      <div className="form-card">

        {/* HEADER */}
        <div className="table-heading bank-heading">
          <div>
            <h3>Bank Soal</h3>
            <p>Kelola dan lihat semua kumpulan soal yang telah dibuat.</p>
          </div>

          <Link to="/tambah-soal" className="btn-primary">
            + Tambah Soal
          </Link>
        </div>

        {/* STATISTIK */}
        <div className="bank-stats">
          <div className="bank-stat-card">
            <span>Total Soal</span>
            <h2>{daftarSoal.length}</h2>
          </div>

          <div className="bank-stat-card">
            <span>Pilihan Ganda</span>
            <h2>
              {daftarSoal.filter(
                (s) => s.jenisSoal === "Pilihan Ganda"
              ).length}
            </h2>
          </div>

          <div className="bank-stat-card">
            <span>Benar / Salah</span>
            <h2>
              {daftarSoal.filter(
                (s) => s.jenisSoal === "Benar / Salah"
              ).length}
            </h2>
          </div>
        </div>

        {/* PENCARIAN */}
        <div className="bank-toolbar">
          <input
            type="text"
            placeholder="Cari pertanyaan soal..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
          >
            <option value="Semua">Semua Kategori</option>
            <option value="Umum">Pengetahuan Umum</option>
            <option value="Matematika">Matematika</option>
            <option value="IPA">IPA</option>
            <option value="Informatika">Informatika</option>
          </select>
        </div>

        {/* DAFTAR SOAL */}
        <div className="bank-list">
          <h3>Daftar Semua Soal</h3>

          {hasilFilter.length === 0 ? (
            <div className="bank-empty">
              <div className="bank-empty-icon">📚</div>
              <h3>Belum Ada Soal</h3>
              <p>
                Belum ada soal yang tersedia.
                Silakan tambahkan soal terlebih dahulu.
              </p>
              <Link to="/tambah-soal" className="btn-primary">
                + Buat Soal Pertama
              </Link>
            </div>
          ) : (
            hasilFilter.map((soal, index) => (
              <div className="bank-item" key={soal.id}>
                <div className="bank-number">
                  {index + 1}
                </div>

                <div className="bank-info">
                  <h4>{soal.pertanyaan}</h4>

                  <div className="bank-tags">
                    <span>{soal.kategori}</span>
                    <span>{soal.jenisSoal}</span>
                  </div>
                </div>

                <div className="bank-actions">
                  <button
                    className="bank-detail-btn"
                    onClick={() =>
                      alert(
                        `Pertanyaan: ${soal.pertanyaan}\nKategori: ${soal.kategori}\nJenis: ${soal.jenisSoal}\nJawaban: ${soal.jawabanBenar}`
                      )
                    }
                  >
                    Detail
                  </button>

                  <button
                    className="bank-delete-btn"
                    onClick={() => {
                      if (
                        window.confirm("Yakin ingin menghapus soal ini?")
                      ) {
                        hapusSoal?.(soal.id);
                      }
                    }}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="bank-footer">
          Menampilkan {hasilFilter.length} dari {daftarSoal.length} soal
        </div>

      </div>
    </section>
  );
}

export default TambahSoal;
