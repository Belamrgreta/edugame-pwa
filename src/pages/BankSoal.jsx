<<<<<<< HEAD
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

    return cocokSearch && cocokKategori;
  });

  return (
    <section className="bank-soal-page">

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

        <input
          type="text"
          placeholder="Cari kuis atau bab..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* FILTER KATEGORI */}
        <div className="bank-filter">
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

      </div>

      {/* DAFTAR KUIS */}
      <div className="bank-grid">

        {hasilFilter.length > 0 ? (
          hasilFilter.map((kuis) => (
            <div className="kuis-card" key={kuis.id}>
              <div className="kuis-card-header">
                <div className="kuis-icon">
                  {kuis.kategori.substring(0, 2).toUpperCase()}
                </div>

                <span className="kuis-status">
                  Siap
                </span>
              </div>

              <h3>{kuis.nama}</h3>

              <p>{kuis.kategori}</p>

              <div className="kuis-info">
                {kuis.jumlahSoal} soal
              </div>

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
              Belum ada kuis yang tersedia.
              Silakan buat kuis baru untuk mulai mengelola soal.
            </p>
          </div>
        )}

      </div>

    </section>
  );
}

export default BankSoal;
=======
import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
=======
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./BankSoal.css";
>>>>>>> main

function BankSoal() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");

  // Data awal masih kosong
  const [daftarKuis] = useState([]);

  const hasilFilter = daftarKuis.filter((kuis) => {
    const cocokSearch = kuis.nama.toLowerCase().includes(search.toLowerCase());

    const cocokKategori = kategori === "Semua" || kuis.kategori === kategori;

    return cocokSearch && cocokKategori;
  });

  return (
    <section className="bank-soal-page">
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
        <input
          type="text"
          placeholder="Cari kuis atau bab..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* FILTER KATEGORI */}
        <div className="bank-filter">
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
      </div>

      {/* DAFTAR KUIS */}
      <div className="bank-grid">
        {hasilFilter.length > 0 ? (
          hasilFilter.map((kuis) => (
            <div className="kuis-card" key={kuis.id}>
              <div className="kuis-card-header">
                <div className="kuis-icon">
                  {kuis.kategori.substring(0, 2).toUpperCase()}
                </div>

                <span className="kuis-status">Siap</span>
              </div>

              <h3>{kuis.nama}</h3>

              <p>{kuis.kategori}</p>

              <div className="kuis-info">{kuis.jumlahSoal} soal</div>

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
              Belum ada kuis yang tersedia. Silakan buat kuis baru untuk mulai
              mengelola soal.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

<<<<<<< HEAD
export default App;
>>>>>>> main
=======
export default BankSoal;
>>>>>>> main
