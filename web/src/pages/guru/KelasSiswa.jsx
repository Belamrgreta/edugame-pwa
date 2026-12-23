import { useEffect, useMemo, useState } from "react";
import * as apiModule from "../../services/api";

const KELAS_STORAGE_KEY =
  apiModule.STORAGE_KEYS?.kelas || "dolan_kelas_siswa_v1";

const INITIAL_KELAS = [
  {
    id: 1,
    nama: "XI IPA 1",
    tingkat: "XI",
    waliKelas: "Bu Sari",
    siswa: [
      { id: 101, nama: "Alya Putri", nis: "240101", username: "alya.putri" },
      { id: 102, nama: "Bima Pratama", nis: "240102", username: "bima.p" },
    ],
  },
  {
    id: 2,
    nama: "XI IPA 2",
    tingkat: "XI",
    waliKelas: "Pak Hendra",
    siswa: [
      { id: 201, nama: "Citra Lestari", nis: "240201", username: "citra.l" },
    ],
  },
];

const inputStyle = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "9px 12px",
  borderRadius: "8px",
  border: "1px solid #cbd5e1",
  fontSize: "13px",
  background: "#ffffff",
};

function simpanKelasLokal(data) {
  try {
    if (typeof apiModule.tulisLocalStorage === "function") {
      apiModule.tulisLocalStorage(KELAS_STORAGE_KEY, data);
      return;
    }
    localStorage.setItem(KELAS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

function normalisasiKelas(item, idx = 0) {
  return {
    id: item?.id ?? Date.now() + idx,
    nama: String(item?.nama ?? item?.nama_kelas ?? `Kelas ${idx + 1}`).trim(),
    tingkat: String(item?.tingkat ?? "X").trim(),
    waliKelas: String(item?.waliKelas ?? item?.wali_kelas ?? "").trim(),
    siswa: Array.isArray(item?.siswa) ? item.siswa : [],
  };
}

function KelasSiswa() {
  const [kelasList, setKelasList] = useState(() => {
    try {
      const saved = localStorage.getItem(KELAS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((k, i) => normalisasiKelas(k, i));
        }
      }
    } catch {
      // Abaikan error parse
    }
    return INITIAL_KELAS;
  });

  const [selectedKelasId, setSelectedKelasId] = useState(
    () => kelasList[0]?.id ?? null,
  );

  const [editingKelasId, setEditingKelasId] = useState(null);
  const [namaKelas, setNamaKelas] = useState("");
  const [tingkatKelas, setTingkatKelas] = useState("XI");
  const [waliKelas, setWaliKelas] = useState("");
  const [kelasError, setKelasError] = useState("");

  const [namaSiswa, setNamaSiswa] = useState("");
  const [nisSiswa, setNisSiswa] = useState("");
  const [usernameSiswa, setUsernameSiswa] = useState("");
  const [siswaError, setSiswaError] = useState("");
  const [isSubmittingSiswa, setIsSubmittingSiswa] = useState(false);

  const [cariSiswa, setCariSiswa] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [warningMsg, setWarningMsg] = useState("");

  useEffect(() => {
    simpanKelasLokal(kelasList);
    if (
      kelasList.length > 0 &&
      !kelasList.some((k) => k.id === selectedKelasId)
    ) {
      setSelectedKelasId(kelasList[0].id);
    }
  }, [kelasList, selectedKelasId]);

  const kelasAktif = useMemo(
    () => kelasList.find((k) => k.id === selectedKelasId) || null,
    [kelasList, selectedKelasId],
  );

  const siswaTersaring = useMemo(() => {
    const daftar = Array.isArray(kelasAktif?.siswa) ? kelasAktif.siswa : [];
    const q = cariSiswa.trim().toLowerCase();
    if (!q) return daftar;
    return daftar.filter((s) =>
      String(s.nama || "")
        .toLowerCase()
        .includes(q),
    );
  }, [kelasAktif, cariSiswa]);

  const resetFormKelas = () => {
    setEditingKelasId(null);
    setNamaKelas("");
    setTingkatKelas("XI");
    setWaliKelas("");
    setKelasError("");
  };

  const handleSubmitKelas = async (e) => {
    e.preventDefault();
    setWarningMsg("");
    const namaTrim = namaKelas.trim();

    if (!namaTrim) {
      setKelasError("Nama kelas wajib diisi.");
      return;
    }

    setKelasError("");

    if (editingKelasId !== null) {
      const payload = {
        nama: namaTrim,
        nama_kelas: namaTrim,
        tingkat: tingkatKelas.trim() || "XI",
        waliKelas: waliKelas.trim(),
      };
      if (typeof apiModule.editKelas === "function") {
        try {
          await apiModule.editKelas(editingKelasId, payload);
        } catch {
          // Fallback lokal
        }
      }
      setKelasList((prev) =>
        prev.map((k) =>
          k.id === editingKelasId
            ? {
                ...k,
                nama: namaTrim,
                tingkat: payload.tingkat,
                waliKelas: payload.waliKelas,
              }
            : k,
        ),
      );
      setInfoMsg(`Nama kelas diperbarui menjadi "${namaTrim}".`);
      resetFormKelas();
      return;
    }

    const kelasBaru = {
      id: Date.now(),
      nama: namaTrim,
      tingkat: tingkatKelas.trim() || "XI",
      waliKelas: waliKelas.trim(),
      siswa: [],
    };

    if (typeof apiModule.simpanKelas === "function") {
      try {
        const res = await apiModule.simpanKelas(kelasBaru);
        if (res?.id) kelasBaru.id = res.id;
      } catch {
        // Fallback lokal
      }
    }

    setKelasList((prev) => [...prev, kelasBaru]);
    setSelectedKelasId(kelasBaru.id);
    setInfoMsg(`Kelas "${namaTrim}" berhasil ditambahkan.`);
    resetFormKelas();
  };

  const handleMulaiEditKelas = (kelas) => {
    setEditingKelasId(kelas.id);
    setNamaKelas(kelas.nama);
    setTingkatKelas(kelas.tingkat || "XI");
    setWaliKelas(kelas.waliKelas || "");
    setKelasError("");
  };

  const handleHapusKelas = async (kelas) => {
    setInfoMsg("");
    const jumlahSiswa = Array.isArray(kelas.siswa) ? kelas.siswa.length : 0;
    if (jumlahSiswa > 0) {
      setWarningMsg(
        `Kelas "${kelas.nama}" masih berisi ${jumlahSiswa} siswa. Pindahkan atau hapus siswa terlebih dahulu sebelum menghapus kelas.`,
      );
      return;
    }

    if (!window.confirm(`Hapus kelas "${kelas.nama}"?`)) return;

    if (typeof apiModule.hapusKelas === "function") {
      try {
        await apiModule.hapusKelas(kelas.id);
      } catch {
        // Fallback lokal
      }
    }

    setWarningMsg("");
    setKelasList((prev) => prev.filter((k) => k.id !== kelas.id));
    setInfoMsg(`Kelas "${kelas.nama}" berhasil dihapus.`);
  };

  const handleTambahSiswa = async (e) => {
    e.preventDefault();
    if (!kelasAktif || isSubmittingSiswa) return;

    const namaTrim = namaSiswa.trim();
    const nisTrim = nisSiswa.trim();
    const userTrim = usernameSiswa.trim().toLowerCase();

    if (!namaTrim || !nisTrim) {
      setSiswaError("Nama dan NIS siswa wajib diisi.");
      return;
    }

    // F5: Cek duplikat NIS, Nama, atau Username di semua kelas
    const semuaSiswa = kelasList.flatMap((k) =>
      Array.isArray(k.siswa) ? k.siswa : [],
    );
    const isDuplikat = semuaSiswa.some((s) => {
      const samaNis = String(s?.nis || "").trim() === nisTrim;
      const samaNama =
        String(s?.nama || "")
          .trim()
          .toLowerCase() === namaTrim.toLowerCase();
      const samaUser =
        userTrim &&
        String(s?.username || "")
          .trim()
          .toLowerCase() === userTrim;
      return samaNis || samaNama || samaUser;
    });

    if (isDuplikat) {
      setSiswaError("Data sudah terdaftar");
      return;
    }

    setSiswaError("");
    setWarningMsg("");
    setIsSubmittingSiswa(true);

    const payload = {
      nama: namaTrim,
      nis: nisTrim,
      ...(userTrim ? { username: userTrim } : {}),
    };

    try {
      let siswaBaru = null;

      if (typeof apiModule.tambahSiswaKelas === "function") {
        const res = await apiModule.tambahSiswaKelas(kelasAktif.id, payload);
        if (res?.status === 409 || res?.conflict) {
          setSiswaError(res?.message || "Data sudah terdaftar");
          return;
        }
        siswaBaru = res?.data || res;
      } else {
        const response = await fetch(`/api/kelas/${kelasAktif.id}/siswa`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          setSiswaError(
            response.status === 409
              ? "Data sudah terdaftar"
              : result?.message || "Gagal menyimpan siswa ke server.",
          );
          return;
        }
        siswaBaru = result?.data || result;
      }

      const itemFinal = {
        id: siswaBaru?.id ?? Date.now(),
        nama: siswaBaru?.nama ?? namaTrim,
        nis: String(siswaBaru?.nis ?? nisTrim),
        username: siswaBaru?.username ?? userTrim,
      };

      setKelasList((prev) =>
        prev.map((k) =>
          k.id === kelasAktif.id
            ? { ...k, siswa: [...(k.siswa || []), itemFinal] }
            : k,
        ),
      );

      setNamaSiswa("");
      setNisSiswa("");
      setUsernameSiswa("");
      setInfoMsg(`Siswa "${namaTrim}" ditambahkan ke ${kelasAktif.nama}.`);
    } catch (err) {
      const status = err?.status || err?.response?.status;
      const msg =
        err?.data?.message ||
        err?.response?.data?.message ||
        err?.message ||
        "Gagal menyimpan siswa ke server.";
      setSiswaError(status === 409 ? "Data sudah terdaftar" : msg);
    } finally {
      setIsSubmittingSiswa(false);
    }
  };

  const handleHapusSiswa = async (siswa) => {
    if (!kelasAktif) return;
    if (
      !window.confirm(
        `Hapus siswa "${siswa.nama}" (${siswa.nis}) dari ${kelasAktif.nama}?`,
      )
    ) {
      return;
    }

    if (typeof apiModule.hapusSiswaKelas === "function") {
      try {
        await apiModule.hapusSiswaKelas(kelasAktif.id, siswa.id);
      } catch {
        // Fallback lokal
      }
    }

    setKelasList((prev) =>
      prev.map((k) =>
        k.id === kelasAktif.id
          ? {
              ...k,
              siswa: (k.siswa || []).filter((s) => s.id !== siswa.id),
            }
          : k,
      ),
    );
    setInfoMsg(`Siswa "${siswa.nama}" berhasil dihapus.`);
  };

  return (
    <section
      style={{
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
        padding: "24px",
        background: "#f8fafc",
        minHeight: "100%",
        overflowX: "hidden",
      }}
    >
      <h1 style={{ margin: "0 0 6px", fontSize: "24px", color: "#0f172a" }}>
        Kelas dan Siswa
      </h1>
      <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: "13px" }}>
        CRUD kelas dan CRUD siswa per kelas. Perubahan nama kelas otomatis
        tersinkron ke form sesi.
      </p>

      {infoMsg && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "#eef2ff",
            color: "#3730a3",
            marginBottom: 12,
            fontSize: 13,
          }}
        >
          {infoMsg}
        </div>
      )}
      {warningMsg && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            marginBottom: 12,
            fontSize: 13,
          }}
        >
          {warningMsg}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 20,
          alignItems: "start",
          width: "100%",
          minWidth: 0,
        }}
      >
        <div
          style={{
            minWidth: 0,
            boxSizing: "border-box",
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: 18,
          }}
        >
          <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>
            {editingKelasId !== null ? "Edit Kelas" : "Tambah Kelas"}
          </h3>

          <form
            onSubmit={handleSubmitKelas}
            noValidate
            style={{ display: "grid", gap: 10, marginBottom: 16, minWidth: 0 }}
          >
            <div style={{ minWidth: 0 }}>
              <input
                type="text"
                placeholder="Nama kelas (wajib, mis. XI IPA 3)"
                value={namaKelas}
                aria-invalid={Boolean(kelasError)}
                onChange={(e) => {
                  setNamaKelas(e.target.value);
                  if (kelasError) setKelasError("");
                }}
                style={{
                  ...inputStyle,
                  border: kelasError
                    ? "2px solid #dc2626"
                    : "1px solid #cbd5e1",
                }}
              />
              {kelasError && (
                <div style={{ color: "#dc2626", fontSize: 12, marginTop: 4 }}>
                  * {kelasError}
                </div>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                gap: 8,
                minWidth: 0,
              }}
            >
              <input
                type="text"
                placeholder="Tingkat"
                value={tingkatKelas}
                onChange={(e) => setTingkatKelas(e.target.value)}
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Wali kelas"
                value={waliKelas}
                onChange={(e) => setWaliKelas(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="submit"
                style={{
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: "#2563eb",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                {editingKelasId !== null ? "Simpan Perubahan" : "Tambah Kelas"}
              </button>
              {editingKelasId !== null && (
                <button
                  type="button"
                  onClick={resetFormKelas}
                  style={{
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          <div style={{ display: "grid", gap: 8 }}>
            {kelasList.map((k) => {
              const aktif = k.id === selectedKelasId;
              const jml = Array.isArray(k.siswa) ? k.siswa.length : 0;
              return (
                <div
                  key={k.id}
                  onClick={() => {
                    setSelectedKelasId(k.id);
                    setSiswaError("");
                  }}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: aktif ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    background: aktif ? "#eff6ff" : "#fff",
                    cursor: "pointer",
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <strong style={{ wordBreak: "break-word" }}>
                      {k.nama}
                    </strong>
                    <span
                      style={{ fontSize: 12, color: "#475569", flexShrink: 0 }}
                    >
                      {jml} siswa
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", gap: 6, marginTop: 8 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleMulaiEditKelas(k)}
                      style={{
                        padding: "4px 9px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        background: "#fff",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHapusKelas(k)}
                      style={{
                        padding: "4px 9px",
                        borderRadius: 6,
                        border: "1px solid #fecaca",
                        background: "#fff5f5",
                        color: "#dc2626",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            minWidth: 0,
            boxSizing: "border-box",
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: 18,
          }}
        >
          {!kelasAktif ? (
            <p style={{ color: "#64748b" }}>
              Pilih atau buat kelas terlebih dahulu.
            </p>
          ) : (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 14,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ margin: 0, fontSize: 18 }}>
                    Siswa — {kelasAktif.nama}
                  </h3>
                  <div style={{ fontSize: 12, color: "#64748b" }}>
                    Total: {(kelasAktif.siswa || []).length} siswa
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Cari nama siswa..."
                  value={cariSiswa}
                  onChange={(e) => setCariSiswa(e.target.value)}
                  style={{
                    ...inputStyle,
                    width: "auto",
                    flex: "1 1 200px",
                    maxWidth: "280px",
                  }}
                />
              </div>

              <form
                onSubmit={handleTambahSiswa}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 8,
                  marginBottom: 10,
                  minWidth: 0,
                }}
              >
                <input
                  type="text"
                  placeholder="Nama siswa"
                  value={namaSiswa}
                  onChange={(e) => setNamaSiswa(e.target.value)}
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="NIS"
                  value={nisSiswa}
                  onChange={(e) => setNisSiswa(e.target.value)}
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="Username"
                  value={usernameSiswa}
                  onChange={(e) => setUsernameSiswa(e.target.value)}
                  style={inputStyle}
                />
                <button
                  type="submit"
                  disabled={isSubmittingSiswa}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: "#2563eb",
                    color: "#fff",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {isSubmittingSiswa ? "Menyimpan..." : "+ Tambah"}
                </button>
              </form>

              {siswaError && (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#dc2626",
                    fontSize: 13,
                    marginBottom: 12,
                  }}
                >
                  {siswaError}
                </div>
              )}

              <div style={{ width: "100%", overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    minWidth: "460px",
                    borderCollapse: "collapse",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        borderBottom: "1px solid #e2e8f0",
                        color: "#64748b",
                        fontSize: 12,
                      }}
                    >
                      <th style={{ padding: "10px 8px" }}>Nama</th>
                      <th style={{ padding: "10px 8px" }}>NIS</th>
                      <th style={{ padding: "10px 8px" }}>Username</th>
                      <th style={{ padding: "10px 8px" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {siswaTersaring.length === 0 ? (
                      <tr>
                        <td
                          colSpan="4"
                          style={{
                            padding: 20,
                            textAlign: "center",
                            color: "#64748b",
                            fontSize: 13,
                          }}
                        >
                          Tidak ada siswa yang cocok.
                        </td>
                      </tr>
                    ) : (
                      siswaTersaring.map((s) => (
                        <tr
                          key={s.id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            fontSize: 13,
                          }}
                        >
                          <td style={{ padding: "10px 8px", fontWeight: 600 }}>
                            {s.nama}
                          </td>
                          <td style={{ padding: "10px 8px" }}>{s.nis}</td>
                          <td style={{ padding: "10px 8px" }}>{s.username}</td>
                          <td style={{ padding: "10px 8px" }}>
                            <button
                              type="button"
                              onClick={() => handleHapusSiswa(s)}
                              style={{
                                padding: "5px 10px",
                                borderRadius: 6,
                                border: "1px solid #fecaca",
                                background: "#fff5f5",
                                color: "#dc2626",
                                fontSize: 12,
                                cursor: "pointer",
                              }}
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default KelasSiswa;
