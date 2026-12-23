import { Routes, Route, Navigate } from "react-router-dom";

import GuruLayout from "./layouts/GuruLayout";
import ArenaLayout from "./layouts/ArenaLayout";

import LoginGuru from "./pages/guru/LoginGuru";

// Halaman guru
import Dashboard from "./pages/guru/Dashboard";
import BankSoal from "./pages/guru/BankSoal";
import TambahSoal from "./pages/guru/TambahSoal";
import KuisBaru from "./pages/guru/KuisBaru";
import SesiGame from "./pages/guru/SesiGame";
import KelasSiswa from "./pages/guru/KelasSiswa";
import Laporan from "./pages/guru/Laporan";
import Pengaturan from "./pages/guru/Pengaturan";

// Halaman smartboard & game siswa
import SmartboardGame from "./pages/guru/SmartboardGame";
import MainGame from "./pages/siswa/MainGame";

function getGuruSession() {
  try {
    const raw = localStorage.getItem("edugame_guru");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

function RequireGuru({ children }) {
  const guru = getGuruSession();
  if (!guru) {
    return <Navigate to="/guru/login" replace />;
  }
  return children;
}

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/guru" replace />} />

      {/* Halaman login & daftar akun guru */}
      <Route path="/guru/login" element={<LoginGuru />} />

      {/* Alias rute agar /Edu.Game/tambah-soal tidak blank */}
      <Route
        path="/tambah-soal"
        element={<Navigate to="/guru/tambah-soal" replace />}
      />
      <Route
        path="/soal/baru"
        element={<Navigate to="/guru/soal/baru" replace />}
      />

      {/* Halaman guru */}
      <Route
        path="/guru"
        element={
          <RequireGuru>
            <GuruLayout />
          </RequireGuru>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="bank-soal" element={<BankSoal />} />
        <Route path="tambah-soal" element={<TambahSoal />} />
        <Route path="soal/baru" element={<TambahSoal />} />
        <Route path="soal/:id/edit" element={<TambahSoal />} />
        <Route path="kuis-baru" element={<KuisBaru />} />
        <Route path="kuis/baru" element={<KuisBaru />} />
        <Route path="sesi" element={<SesiGame />} />
        <Route path="kelas" element={<KelasSiswa />} />
        <Route path="laporan" element={<Laporan />} />
        <Route path="pengaturan" element={<Pengaturan />} />
      </Route>

      {/* Halaman game siswa (dari link join & QR) */}
      <Route path="/main" element={<MainGame />} />
      <Route path="/Edu.Game/main" element={<MainGame />} />

      {/* Halaman smartboard */}
      <Route path="/smartboard" element={<SmartboardGame />} />
      <Route path="/Edu.Game/smartboard" element={<SmartboardGame />} />
      <Route path="/arena" element={<ArenaLayout />}>
        <Route index element={<SmartboardGame />} />
      </Route>

      {/* Fallback rute tidak dikenal */}
      <Route path="*" element={<Navigate to="/guru" replace />} />
    </Routes>
  );
}

export default AppRouter;
