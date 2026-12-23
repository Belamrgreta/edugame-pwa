import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL || "";

export default function LoginGuru() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mapel, setMapel] = useState("Informatika");
  const [sekolah, setSekolah] = useState("");

  const [daftarGuru, setDaftarGuru] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/auth/guru`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setDaftarGuru(rows);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Email atau password salah.");
        return;
      }

      localStorage.setItem("edugame_guru", JSON.stringify(data));
      navigate("/guru", { replace: true });
    } catch {
      setError("Tidak dapat terhubung ke server backend.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, email, password, mapel, sekolah }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mendaftarkan akun guru.");
        return;
      }

      localStorage.setItem("edugame_guru", JSON.stringify(data));
      setInfo("Akun guru berhasil dibuat. Mengalihkan ke dashboard...");
      navigate("/guru", { replace: true });
    } catch {
      setError("Tidak dapat terhubung ke server backend.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        background:
          "radial-gradient(circle at top left, #e0e7ff 0%, #f8fafc 45%, #ecfeff 100%)",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 860,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          background: "#ffffff",
          borderRadius: 20,
          overflow: "hidden",
          boxShadow: "0 20px 50px rgba(15, 23, 42, 0.10)",
          border: "1px solid #e2e8f0",
        }}
      >
        {/* Panel Kiri: Branding & Info Guru */}
        <div
          style={{
            padding: "36px 32px",
            background: "linear-gradient(135deg, #1d4ed8 0%, #2563eb 55%, #0284c7 100%)",
            color: "#ffffff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 12px",
                borderRadius: 999,
                background: "rgba(255, 255, 255, 0.16)",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.03em",
              }}
            >
              <span>CerdasKu</span>
            </div>

            <h1
              style={{
                margin: "20px 0 12px",
                fontSize: 28,
                lineHeight: 1.2,
                fontWeight: 700,
              }}
            >
              Portal Ruang Guru
            </h1>

            <p
              style={{
                margin: 0,
                fontSize: 14,
                lineHeight: 1.6,
                color: "rgba(255, 255, 255, 0.9)",
              }}
            >
              Kelola bank soal, buat kuis, buka sesi room permainan siswa, dan
              pantau rekap laporan hasil belajar secara terpusat.
            </p>
          </div>

          <div
            style={{
              marginTop: 28,
              padding: 16,
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.12)",
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              Dukungan Multi-Akun Guru
            </div>
            <div style={{ color: "rgba(255, 255, 255, 0.85)" }}>
              Setiap guru dapat masuk menggunakan akunnya masing-masing atau
              mendaftarkan akun baru kapan saja.
            </div>
          </div>
        </div>

        {/* Panel Kanan: Form Login / Register */}
        <div style={{ padding: "36px 32px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 6,
              padding: 4,
              borderRadius: 12,
              background: "#f1f5f9",
              marginBottom: 24,
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setInfo("");
              }}
              style={{
                padding: "9px 12px",
                borderRadius: 9,
                border: "none",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 600,
                transition: "all 0.15s ease",
                background: mode === "login" ? "#ffffff" : "transparent",
                color: mode === "login" ? "#0f172a" : "#64748b",
                boxShadow:
                  mode === "login" ? "0 2px 6px rgba(15,23,42,0.08)" : "none",
              }}
            >
              Masuk Akun
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setInfo("");
              }}
              style={{
                padding: "9px 12px",
                borderRadius: 9,
                border: "none",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 600,
                transition: "all 0.15s ease",
                background: mode === "register" ? "#ffffff" : "transparent",
                color: mode === "register" ? "#0f172a" : "#64748b",
                boxShadow:
                  mode === "register" ? "0 2px 6px rgba(15,23,42,0.08)" : "none",
              }}
            >
              Daftar Guru Baru
            </button>
          </div>

          <h2
            style={{
              margin: "0 0 6px",
              fontSize: 20,
              fontWeight: 700,
              color: "#0f172a",
            }}
          >
            {mode === "login" ? "Selamat Datang Kembali" : "Buat Akun Guru"}
          </h2>
          <p
            style={{
              margin: "0 0 20px",
              fontSize: 13,
              color: "#64748b",
            }}
          >
            {mode === "login"
              ? "Masukkan email dan password yang terdaftar di sistem."
              : "Lengkapi data profil guru untuk mulai menggunakan aplikasi."}
          </p>

          {error && (
            <div
              style={{
                padding: "11px 14px",
                borderRadius: 10,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          {info && (
            <div
              style={{
                padding: "11px 14px",
                borderRadius: 10,
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                color: "#15803d",
                fontSize: 13,
                marginBottom: 16,
              }}
            >
              {info}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: 14 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 6,
                  }}
                >
                  Email
                </label>
                <input
                  type="email"
                  placeholder="nama.guru@sekolah.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "11px 13px",
                    borderRadius: 10,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 6,
                  }}
                >
                  Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "11px 68px 11px 13px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                      outline: "none",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    style={{
                      position: "absolute",
                      right: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      border: "none",
                      background: "transparent",
                      color: "#2563eb",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      padding: "4px 6px",
                    }}
                  >
                    {showPassword ? "Sembunyi" : "Lihat"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: 10,
                  border: "none",
                  background: loading ? "#93c5fd" : "#2563eb",
                  color: "#ffffff",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                {loading ? "Sedang masuk..." : "Masuk ke Dashboard"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 5,
                  }}
                >
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Bu Sari"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                  }}
                />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 5,
                  }}
                >
                  Email
                </label>
                <input
                  type="email"
                  placeholder="guru2@sekolah.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                  }}
                />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 5,
                  }}
                >
                  Password
                </label>
                <input
                  type="password"
                  placeholder="Buat password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  marginBottom: 18,
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: 5,
                    }}
                  >
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    value={mapel}
                    onChange={(e) => setMapel(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: 5,
                    }}
                  >
                    Sekolah
                  </label>
                  <input
                    type="text"
                    placeholder="Nama sekolah"
                    value={sekolah}
                    onChange={(e) => setSekolah(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: 10,
                  border: "none",
                  background: loading ? "#86efac" : "#16a34a",
                  color: "#ffffff",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                {loading ? "Menyimpan..." : "Daftar & Masuk"}
              </button>
            </form>
          )}

          {mode === "login" && daftarGuru.length > 0 && (
            <div
              style={{
                marginTop: 22,
                paddingTop: 16,
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#64748b",
                  marginBottom: 8,
                }}
              >
                Akun guru terdaftar (klik untuk isi cepat email):
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {daftarGuru.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setEmail(g.email || "")}
                    style={{
                      fontSize: 12,
                      padding: "5px 10px",
                      borderRadius: 999,
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    {g.nama} {g.email ? `• ${g.email}` : ""}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}