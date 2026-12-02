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

import Sidebar from "./components/Sidebar.jsx";
import Navbar from "./components/Navbar.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import TambahSoal from "./pages/BankSoal.jsx";
import BankSoal from "./pages/BankSoal";
import "./App.css";

const STORAGE_KEY = "edugame_soal";

function App() {
  const [soal, setSoal] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(soal));
    } catch {
      // Abaikan jika penyimpanan penuh atau diblokir
    }
  }, [soal]);

  const tambahSoal = (dataBaru) => {
    if (!dataBaru || !dataBaru.pertanyaan) return;
    setSoal((prev) => [...prev, dataBaru]);
  };

  return (
    <BrowserRouter>
      <div className="app-container">
        <Sidebar />

        <main className="main-content">
          <Navbar />

          <Routes>
            <Route path="/" element={<Dashboard soal={soal} />} />
            <Route
              path="/tambah-soal"
              element={<TambahSoal tambahSoal={tambahSoal} />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/bank-soal" element={<BankSoal />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
>>>>>>> 30d71c84abbe36f1adcba044b9746bb66e5528d9
