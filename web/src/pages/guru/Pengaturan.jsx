import { useState, useEffect, useRef } from "react";
import * as apiModule from "../../services/api";

const STORAGE_KEY_PENGATURAN =
  apiModule.STORAGE_KEYS?.pengaturan || "dolan_pengaturan_guru_v1";

const INITIAL_STATE = {
  inisial: "RZ",
  fotoUrl: "",
  namaLengkap: "",
  email: "",
  mapelUtama: "Matematika",
  sekolah: "",
  smartboardTerhubung: [
    {
      id: "sb-1",
      nama: "Smartboard ruang XI IPA 2",
      status: "Aktif sekarang · terhubung 07.31",
      aksiLabel: "Putuskan",
    },
    {
      id: "sb-2",
      nama: "Smartboard laboratorium",
      status: "Terakhir dipakai Jumat 26 Nov",
      aksiLabel: "Putuskan",
    },
  ],
  durasiDefault: "30 detik",
  modeDefault: "Latihan (semua main sampai akhir)",
  tampilkanPembahasan: true,
  efekSuaraSmartboard: true,
  acakUrutanOpsi: true,
  keluarOtomatisSmartboard: "30 menit tidak aktif",
  pengingatSesiTerjadwal: true,
  ringkasanMingguanEmail: false,
};

function bacaPengaturanLokal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PENGATURAN);
    if (!raw) return INITIAL_STATE;
    return { ...INITIAL_STATE, ...JSON.parse(raw) };
  } catch {
    return INITIAL_STATE;
  }
}

function ToggleSwitch({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: "42px",
        height: "24px",
        borderRadius: "999px",
        border: "none",
        background: checked ? "#2563eb" : "#cbd5e1",
        position: "relative",
        cursor: "pointer",
        padding: 0,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: "3px",
          left: checked ? "21px" : "3px",
          width: "18px",
          height: "18px",
          borderRadius: "999px",
          background: "#ffffff",
          transition: "left 0.15s ease",
        }}
      />
    </button>
  );
}

function Pengaturan() {
  const [state, setState] = useState(bacaPengaturanLokal);
  const [pesan, setPesan] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    let aktif = true;
    const muatDariDb = async () => {
      if (typeof apiModule.ambilPengaturan !== "function") return;
      try {
        const data = await apiModule.ambilPengaturan();
        if (aktif && data && typeof data === "object") {
          const gabungan = { ...INITIAL_STATE, ...data };
          setState(gabungan);
          localStorage.setItem(
            STORAGE_KEY_PENGATURAN,
            JSON.stringify(gabungan),
          );
        }
      } catch {
        // Gunakan data lokal
      }
    };
    muatDariDb();
    return () => {
      aktif = false;
    };
  }, []);

  const simpanKeDbDanLokal = async (
    nextState,
    infoText = "Perubahan disimpan.",
  ) => {
    setState(nextState);
    try {
      localStorage.setItem(STORAGE_KEY_PENGATURAN, JSON.stringify(nextState));
    } catch {
      // Abaikan jika storage penuh
    }

    if (typeof apiModule.simpanPengaturan === "function") {
      try {
        await apiModule.simpanPengaturan(nextState);
        setPesan(`${infoText} (tersimpan ke database)`);
        return;
      } catch {
        setPesan(`${infoText} (tersimpan lokal)`);
        return;
      }
    }
    setPesan(infoText);
  };

  const handleField = (key, value) => {
    setPesan("");
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const handleGantiFoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        simpanKeDbDanLokal(
          { ...state, fotoUrl: reader.result },
          "Foto profil diperbarui.",
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSimpanProfil = (e) => {
    e.preventDefault();
    const namaBersih = state.namaLengkap.trim();
    const inisialBaru = namaBersih
      ? namaBersih
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || "")
          .join("")
      : "RZ";
    simpanKeDbDanLokal(
      { ...state, inisial: inisialBaru || "RZ" },
      "Profil guru berhasil disimpan.",
    );
  };

  const handleHubungkanSmartboard = () => {
    const baru = {
      id: `sb-${Date.now()}`,
      nama: `Smartboard ruang ${state.smartboardTerhubung.length + 1}`,
      status: "Terhubung sekarang",
      aksiLabel: "Putuskan",
    };
    simpanKeDbDanLokal(
      {
        ...state,
        smartboardTerhubung: [...state.smartboardTerhubung, baru],
      },
      "Smartboard baru ditambahkan.",
    );
  };

  const handlePutuskanSmartboard = (id) => {
    simpanKeDbDanLokal(
      {
        ...state,
        smartboardTerhubung: state.smartboardTerhubung.filter(
          (s) => s.id !== id,
        ),
      },
      "Koneksi smartboard diputuskan.",
    );
  };

  return (
    <section
      style={{
        padding: "24px 28px",
        background: "#f8fafc",
        minHeight: "100%",
        boxSizing: "border-box",
        color: "#0f172a",
      }}
    >
      <h1 style={{ margin: "0 0 18px", fontSize: "24px", fontWeight: 700 }}>
        Pengaturan
      </h1>

      {pesan && (
        <div
          style={{
            marginBottom: "14px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#ecfdf5",
            color: "#047857",
            fontSize: "13px",
            fontWeight: 600,
            maxWidth: "820px",
          }}
        >
          {pesan}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          maxWidth: "820px",
        }}
      >
        {/* 1. Profil guru */}
        <form
          onSubmit={handleSimpanProfil}
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <h2 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700 }}>
            Profil guru
          </h2>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            {state.fotoUrl ? (
              <img
                src={state.fotoUrl}
                alt="Profil"
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: "#0d9488",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {state.inisial}
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                padding: "6px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Ganti foto
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleGantiFoto}
              style={{ display: "none" }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "14px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                Nama lengkap
              </label>
              <input
                type="text"
                placeholder="(Nama Guru)"
                value={state.namaLengkap}
                onChange={(e) => handleField("namaLengkap", e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                Email
              </label>
              <input
                type="email"
                placeholder="guru@sekolah.sch.id"
                value={state.email}
                onChange={(e) => handleField("email", e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                Mapel utama
              </label>
              <select
                value={state.mapelUtama}
                onChange={(e) => handleField("mapelUtama", e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              >
                <option value="Matematika">Matematika</option>
                <option value="Biologi">Biologi</option>
                <option value="Informatika">Informatika</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                Sekolah
              </label>
              <input
                type="text"
                placeholder="SMA (Nama Sekolah)"
                value={state.sekolah}
                onChange={(e) => handleField("sekolah", e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "14px",
            }}
          >
            <button
              type="submit"
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Simpan profil
            </button>
          </div>
        </form>

        {/* 2. Smartboard terhubung */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              marginBottom: "14px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
              Smartboard terhubung
            </h2>
            <button
              type="button"
              onClick={handleHubungkanSmartboard}
              style={{
                padding: "7px 14px",
                borderRadius: "8px",
                border: "none",
                background: "#059669",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Hubungkan smartboard
            </button>
          </div>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "10px" }}
          >
            {state.smartboardTerhubung.map((sb) => (
              <div
                key={sb.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #f1f5f9",
                  background: "#f8fafc",
                }}
              >
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700 }}>
                    {sb.nama}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    {sb.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePutuskanSmartboard(sb.id)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid #fecaca",
                    background: "#ffffff",
                    color: "#dc2626",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {sb.aksiLabel}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Preferensi game */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <h2 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700 }}>
            Preferensi game
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "14px",
              marginBottom: "16px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                Durasi default per soal
              </label>
              <select
                value={state.durasiDefault}
                onChange={(e) =>
                  simpanKeDbDanLokal({
                    ...state,
                    durasiDefault: e.target.value,
                  })
                }
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "13px",
                }}
              >
                <option value="30 detik">30 detik</option>
                <option value="45 detik">45 detik</option>
                <option value="60 detik">60 detik</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                Mode default
              </label>
              <select
                value={state.modeDefault}
                onChange={(e) =>
                  simpanKeDbDanLokal({ ...state, modeDefault: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "13px",
                }}
              >
                <option value="Latihan (semua main sampai akhir)">
                  Latihan (semua main sampai akhir)
                </option>
                <option value="Kompetisi">Kompetisi</option>
              </select>
            </div>
          </div>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>
                  Tampilkan pembahasan
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  Pembahasan muncul di HP siswa setelah jawaban dibuka
                </div>
              </div>
              <ToggleSwitch
                checked={state.tampilkanPembahasan}
                onChange={(val) =>
                  simpanKeDbDanLokal({ ...state, tampilkanPembahasan: val })
                }
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>
                  Efek suara di smartboard
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  Bunyi saat timer habis dan saat petak direbut
                </div>
              </div>
              <ToggleSwitch
                checked={state.efekSuaraSmartboard}
                onChange={(val) =>
                  simpanKeDbDanLokal({ ...state, efekSuaraSmartboard: val })
                }
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>
                  Acak urutan opsi jawaban
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  Mengurangi siswa saling menyontek pilihan huruf
                </div>
              </div>
              <ToggleSwitch
                checked={state.acakUrutanOpsi}
                onChange={(val) =>
                  simpanKeDbDanLokal({ ...state, acakUrutanOpsi: val })
                }
              />
            </div>
          </div>
        </div>

        {/* 4. Keamanan dan notifikasi */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <h2 style={{ margin: "0 0 14px", fontSize: "16px", fontWeight: 700 }}>
            Keamanan dan notifikasi
          </h2>

          <div style={{ marginBottom: "14px" }}>
            <label
              style={{
                display: "block",
                fontSize: "12px",
                marginBottom: "5px",
              }}
            >
              Keluar otomatis di smartboard
            </label>
            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <select
                value={state.keluarOtomatisSmartboard}
                onChange={(e) =>
                  simpanKeDbDanLokal({
                    ...state,
                    keluarOtomatisSmartboard: e.target.value,
                  })
                }
                style={{
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "13px",
                  minWidth: "220px",
                }}
              >
                <option value="30 menit tidak aktif">
                  30 menit tidak aktif
                </option>
                <option value="15 menit tidak aktif">
                  15 menit tidak aktif
                </option>
                <option value="60 menit tidak aktif">
                  60 menit tidak aktif
                </option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setPesan("Tautan ganti kata sandi dikirim ke email.")
                }
                style={{
                  padding: "7px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Ganti kata sandi
              </button>
            </div>
          </div>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>
                  Pengingat sebelum sesi terjadwal
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  Notifikasi 10 menit sebelum sesi dimulai
                </div>
              </div>
              <ToggleSwitch
                checked={state.pengingatSesiTerjadwal}
                onChange={(val) =>
                  simpanKeDbDanLokal({ ...state, pengingatSesiTerjadwal: val })
                }
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700 }}>
                  Ringkasan mingguan lewat email
                </div>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  Rekap capaian kelas setiap Senin pagi
                </div>
              </div>
              <ToggleSwitch
                checked={state.ringkasanMingguanEmail}
                onChange={(val) =>
                  simpanKeDbDanLokal({ ...state, ringkasanMingguanEmail: val })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Pengaturan;
