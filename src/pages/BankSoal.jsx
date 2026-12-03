<<<<<<< HEAD

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BankSoal.css";

function BankSoal() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");

  // Data awal masih kosong
  const [daftarKuis] = useState([]);

  const hasilFilter = daftarKuis.filter((kuis) => {
    const cocokSearch =
      kuis.nama.toLowerCase().includes(search.toLowerCase());

    const cocokKategori =
      kategori === "Semua" || kuis.kategori === kategori;
=======
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BankSoal.css";

function BankSoal() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");

  // Data awal masih kosong
  const [daftarKuis] = useState([]);

  const hasilFilter = daftarKuis.filter((kuis) => {
    const cocokSearch = kuis.nama.toLowerCase().includes(search.toLowerCase());

    const cocokKategori = kategori === "Semua" || kuis.kategori === kategori;
>>>>>>> main

    return cocokSearch && cocokKategori;
  });

  return (
    <section className="bank-soal-page">
<<<<<<< HEAD

      {/* HEADER */}
      <div className="bank-header">
        <div>
          <h2>Bank Soal</h2>
          <p>
            Kuis adalah kumpulan soal per bab.
            Satu kuis bisa dipakai di banyak sesi game.
          </p>
        </div>

        <div className="bank-actions">
          <button
            className="btn-tambah-soal"
            onClick={() => navigate("/tambah-soal")}
          >
            + Tambah Soal
          </button>

=======
      {/* HEADER */}
      <div className="bank-header">
        <div>
          <h2>Bank Soal</h2>
          <p>
            Kuis adalah kumpulan soal per bab. Satu kuis bisa dipakai di banyak
            sesi game.
          </p>
        </div>

        <div className="bank-actions">
          <button
            className="btn-tambah-soal"
            onClick={() => navigate("/tambah-soal")}
          >
            + Tambah Soal
          </button>

>>>>>>> main
          <button
            className="btn-kuis-baru"
            onClick={() => navigate("/kuis-baru")}
          >
            + Kuis Baru
          </button>
        </div>
      </div>

      {/* PENCARIAN */}
      <div className="bank-toolbar">
<<<<<<< HEAD

=======
>>>>>>> main
        <input
          type="text"
          placeholder="Cari kuis atau bab..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* FILTER KATEGORI */}
        <div className="bank-filter">
<<<<<<< HEAD
          {["Semua", "Matematika", "Biologi", "Sejarah"].map(
            (item) => (
              <button
                key={item}
                className={
                  kategori === item ? "active" : ""
                }
                onClick={() => setKategori(item)}
              >
                {item}
              </button>
            )
          )}
        </div>

=======
          {["Semua", "Matematika", "Biologi", "Sejarah"].map((item) => (
            <button
              key={item}
              className={kategori === item ? "active" : ""}
              onClick={() => setKategori(item)}
            >
              {item}
            </button>
          ))}
        </div>
>>>>>>> main
      </div>

      {/* DAFTAR KUIS */}
      <div className="bank-grid">
<<<<<<< HEAD

=======
>>>>>>> main
        {hasilFilter.length > 0 ? (
          hasilFilter.map((kuis) => (
            <div className="kuis-card" key={kuis.id}>
              <div className="kuis-card-header">
                <div className="kuis-icon">
                  {kuis.kategori.substring(0, 2).toUpperCase()}
                </div>

<<<<<<< HEAD
                <span className="kuis-status">
                  Siap
                </span>
=======
                <span className="kuis-status">Siap</span>
>>>>>>> main
              </div>

              <h3>{kuis.nama}</h3>

              <p>{kuis.kategori}</p>

<<<<<<< HEAD
              <div className="kuis-info">
                {kuis.jumlahSoal} soal
              </div>
=======
              <div className="kuis-info">{kuis.jumlahSoal} soal</div>
>>>>>>> main

              <div className="kuis-card-actions">
                <button>Lihat Soal</button>
                <button>Edit</button>
              </div>
            </div>
          ))
        ) : (
          <div className="bank-empty">
            <div className="bank-empty-icon">📚</div>
            <h3>Belum Ada Kuis</h3>
            <p>
<<<<<<< HEAD
              Belum ada kuis yang tersedia.
              Silakan buat kuis baru untuk mulai mengelola soal.
            </p>
          </div>
        )}

      </div>

=======
              Belum ada kuis yang tersedia. Silakan buat kuis baru untuk mulai
              mengelola soal.
            </p>
          </div>
        )}
      </div>
>>>>>>> main
    </section>
  );
}

export default BankSoal;
