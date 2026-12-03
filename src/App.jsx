import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar.jsx";
import Navbar from "./components/Navbar.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import BankSoal from "./pages/BankSoal.jsx";
import TambahSoal from "./pages/TambahSoal.jsx";
import SesiGame from "./pages/SesiGame.jsx";
<<<<<<< HEAD
import Pengaturan from "./pages/Pengaturan.jsx";
import KelasSiswa from "./pages/KelasSiswa.jsx";
import Laporan from "./pages/Laporan.jsx";
=======
import Laporan from "./pages/Laporan.jsx";
import KelasSiswa from "./pages/KelasSiswa.jsx";
>>>>>>> main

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
            <Route
              path="/tambah-soal"
              element={<TambahSoal tambahSoal={tambahSoal} />}
            />
            <Route path="/sesi-game" element={<SesiGame />} />
<<<<<<< HEAD
            <Route path="/pengaturan" element={<Pengaturan />} />
            <Route path="/Kelas-Siswa" element={<KelasSiswa />} />
            <Route path="/Laporan" element={<Laporan />} />
=======
            <Route path="/laporan" element={<Laporan />} />
            <Route path="/Kelas-Siswa" element={<KelasSiswa />} />
>>>>>>> main
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;