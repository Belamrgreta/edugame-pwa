import { Outlet, useNavigate } from "react-router-dom";
import Navbar from "../components/guru/Navbar";
import Sidebar from "../components/guru/Sidebar";

function getGuruAktif() {
  try {
    const raw = localStorage.getItem("edugame_guru");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function GuruLayout() {
  const navigate = useNavigate();
  const guru = getGuruAktif();

  function handleGantiAkun() {
    localStorage.removeItem("edugame_guru");
    navigate("/guru/login", { replace: true });
  }

  return (
    <div className="guru-layout">
      <Sidebar />

      <div className="guru-content">
        <Navbar />

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 12,
            padding: "8px 20px",
            borderBottom: "1px solid #e5e7eb",
            background: "#ffffff",
            fontSize: 13,
          }}
        >
          <span>
            Login sebagai: <strong>{guru?.nama || "Guru"}</strong>
            {guru?.email ? ` (${guru.email})` : ""}
          </span>
          <button
            type="button"
            onClick={handleGantiAkun}
            style={{
              padding: "5px 12px",
              borderRadius: 6,
              border: "1px solid #d1d5db",
              background: "#f9fafb",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            Ganti Akun / Keluar
          </button>
        </div>

        <main className="guru-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default GuruLayout;
