import { useState, useEffect } from "react";

const KUIS_STORAGE_KEY = "cerdasku_bank_kuis";

function BankSoal({
  soal: soalEksternal = [],
  tambahSoal: tambahSoalEksternal,
}) {
  const [kuisList, setKuisList] = useState(() => {
    try {
      const saved = localStorage.getItem(KUIS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Abaikan jika gagal membaca localStorage
    }
    return [];
  });

  const [search, setSearch] = useState("");
  const [selectedMapel, setSelectedMapel] = useState("Semua");

  // State modal Kuis Baru
  const [showKuisModal, setShowKuisModal] = useState(false);
  const [judulKuis, setJudulKuis] = useState("");
  const [babKuis, setBabKuis] = useState("");
  const [mapelKuis, setMapelKuis] = useState("Matematika");

  // State modal Tambah Soal
  const [showSoalModal, setShowSoalModal] = useState(false);
  const [targetKuisId, setTargetKuisId] = useState("");
  const [tipeSoal, setTipeSoal] = useState("pilihan_ganda"); // "pilihan_ganda" | "essay"
  const [pertanyaan, setPertanyaan] = useState("");
  const [opsiPG, setOpsiPG] = useState({
    A: "",
    B: "",
    C: "",
    D: "",
  });
  const [kunciPG, setKunciPG] = useState("A");
  const [jawabanEssay, setJawabanEssay] = useState("");
  const [mapelSoal, setMapelSoal] = useState("Matematika");

  useEffect(() => {
    try {
      localStorage.setItem(KUIS_STORAGE_KEY, JSON.stringify(kuisList));
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }, [kuisList]);

  useEffect(() => {
    if (!Array.isArray(soalEksternal) || soalEksternal.length === 0) return;

    setKuisList((prev) => {
      if (prev.length === 0) return prev;
      const existingIds = new Set(
        prev.flatMap((k) =>
          Array.isArray(k.soal) ? k.soal.map((s) => s.id) : [],
        ),
      );
      const soalBaruDariLuar = soalEksternal.filter(
        (item) => item && item.pertanyaan && !existingIds.has(item.id),
      );
      if (soalBaruDariLuar.length === 0) return prev;

      return prev.map((kuis, idx) =>
        idx === 0
          ? {
              ...kuis,
              soal: [
                ...kuis.soal,
                ...soalBaruDariLuar.map((s, i) => ({
                  id: s.id ?? `${Date.now()}-${i}`,
                  tipe: s.tipe ?? "essay",
                  pertanyaan: s.pertanyaan,
                  opsi: s.opsi ?? null,
                  jawaban: s.jawabanBenar ?? s.jawaban ?? "-",
                })),
              ],
            }
          : kuis,
      );
    });
  }, [soalEksternal]);

  const bukaModalKuis = () => {
    setJudulKuis("");
    setBabKuis("");
    setMapelKuis(selectedMapel === "Semua" ? "Matematika" : selectedMapel);
    setShowKuisModal(true);
  };

  const handleSimpanKuis = (e) => {
    e.preventDefault();
    if (!judulKuis.trim()) return;

    const kuisBaru = {
      id: Date.now(),
      judul: judulKuis.trim(),
      bab: babKuis.trim() || "Bab Umum",
      mapel: mapelKuis,
      soal: [],
    };

    setKuisList((prev) => {
      const updated = [kuisBaru, ...prev];
      setTargetKuisId(String(kuisBaru.id));
      return updated;
    });

    setShowKuisModal(false);
  };

  const bukaModalSoal = () => {
    const kuisTersedia =
      selectedMapel === "Semua"
        ? kuisList
        : kuisList.filter((k) => k.mapel === selectedMapel);

    const pilihanAwal = kuisTersedia[0] || kuisList[0];
    setTargetKuisId(pilihanAwal ? String(pilihanAwal.id) : "");
    setTipeSoal("pilihan_ganda");
    setPertanyaan("");
    setOpsiPG({ A: "", B: "", C: "", D: "" });
    setKunciPG("A");
    setJawabanEssay("");
    setMapelSoal(pilihanAwal ? pilihanAwal.mapel : "Matematika");
    setShowSoalModal(true);
  };

  const handleSimpanSoal = (e) => {
    e.preventDefault();
    if (!pertanyaan.trim()) return;

    let jawabanFinal = "";
    let opsiFinal = null;

    if (tipeSoal === "pilihan_ganda") {
      const opsiBersih = {
        A: opsiPG.A.trim(),
        B: opsiPG.B.trim(),
        C: opsiPG.C.trim(),
        D: opsiPG.D.trim(),
      };
      if (!opsiBersih.A || !opsiBersih.B || !opsiBersih.C || !opsiBersih.D) {
        return;
      }
      opsiFinal = opsiBersih;
      jawabanFinal = `${kunciPG}. ${opsiBersih[kunciPG]}`;
    } else {
      if (!jawabanEssay.trim()) return;
      jawabanFinal = jawabanEssay.trim();
    }

    let idKuisTujuan = Number(targetKuisId);
    const soalObj = {
      id: Date.now(),
      tipe: tipeSoal,
      pertanyaan: pertanyaan.trim(),
      opsi: opsiFinal,
      jawaban: jawabanFinal,
    };

    setKuisList((prev) => {
      if (prev.length === 0) {
        const autoKuis = {
          id: Date.now() + 1,
          judul: `Kuis ${mapelSoal}`,
          bab: "Bank Soal Umum",
          mapel: mapelSoal,
          soal: [soalObj],
        };
        return [autoKuis];
      }

      const exists = prev.some((k) => k.id === idKuisTujuan);
      if (!exists) {
        idKuisTujuan = prev[0].id;
      }

      return prev.map((k) =>
        k.id === idKuisTujuan ? { ...k, soal: [...k.soal, soalObj] } : k,
      );
    });

    if (typeof tambahSoalEksternal === "function") {
      tambahSoalEksternal({
        id: soalObj.id,
        tipe: soalObj.tipe,
        pertanyaan: soalObj.pertanyaan,
        opsi: soalObj.opsi,
        kategori: mapelSoal,
        jawabanBenar: soalObj.jawaban,
      });
    }

    setShowSoalModal(false);
  };

  const filteredKuis = kuisList.filter((k) => {
    const cocokMapel = selectedMapel === "Semua" || k.mapel === selectedMapel;
    const query = search.trim().toLowerCase();
    const cocokCari =
      !query ||
      k.judul.toLowerCase().includes(query) ||
      k.bab.toLowerCase().includes(query) ||
      k.soal.some((s) => s.pertanyaan.toLowerCase().includes(query));
    return cocokMapel && cocokCari;
  });

  const mapelTabs = ["Semua", "Matematika", "Biologi", "Sejarah"];

  return (
    <section className="page-content">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Bank Soal</h2>
          <p style={{ margin: "6px 0 0", color: "#64748b" }}>
            Kuis adalah kumpulan soal per bab. Satu kuis bisa dipakai di banyak
            sesi game.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button
            type="button"
            onClick={bukaModalSoal}
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#1e293b",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Tambah Soal
          </button>

          <button
            type="button"
            onClick={bukaModalKuis}
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              border: "none",
              background: "#4f46e5",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            + Kuis Baru
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "12px",
          alignItems: "center",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kuis atau bab..."
          style={{
            flex: 1,
            minWidth: "240px",
            padding: "10px 14px",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            background: "#ffffff",
          }}
        />

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {mapelTabs.map((tab) => {
            const aktif = selectedMapel === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedMapel(tab)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "999px",
                  border: aktif ? "none" : "1px solid #e2e8f0",
                  background: aktif ? "#1e293b" : "#ffffff",
                  color: aktif ? "#ffffff" : "#334155",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {filteredKuis.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "16px",
            padding: "56px 24px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "36px", marginBottom: "10px" }}>📚</div>
          <h3 style={{ margin: "0 0 6px" }}>Belum Ada Kuis</h3>
          <p style={{ margin: 0, color: "#64748b" }}>
            Belum ada kuis yang tersedia. Silakan buat kuis baru untuk mulai
            mengelola soal.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "16px",
          }}
        >
          {filteredKuis.map((kuis) => (
            <div
              key={kuis.id}
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "18px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "8px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#eef2ff",
                      color: "#4338ca",
                    }}
                  >
                    {kuis.mapel}
                  </span>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    {kuis.soal.length} Soal
                  </span>
                </div>

                <h4 style={{ margin: "0 0 4px", fontSize: "16px" }}>
                  {kuis.judul}
                </h4>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  {kuis.bab}
                </p>
              </div>

              {kuis.soal.length > 0 && (
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: "18px",
                    fontSize: "13px",
                    color: "#334155",
                  }}
                >
                  {kuis.soal.map((item) => (
                    <li key={item.id} style={{ marginBottom: "8px" }}>
                      <div>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "1px 6px",
                            borderRadius: "6px",
                            background:
                              item.tipe === "pilihan_ganda"
                                ? "#dbeafe"
                                : "#fef3c7",
                            color:
                              item.tipe === "pilihan_ganda"
                                ? "#1d4ed8"
                                : "#b45309",
                            marginRight: "6px",
                          }}
                        >
                          {item.tipe === "pilihan_ganda"
                            ? "Pilihan Ganda"
                            : "Essay"}
                        </span>
                        {item.pertanyaan}
                      </div>

                      {item.tipe === "pilihan_ganda" && item.opsi && (
                        <div
                          style={{
                            marginTop: "4px",
                            paddingLeft: "8px",
                            fontSize: "12px",
                            color: "#475569",
                          }}
                        >
                          <div>A. {item.opsi.A}</div>
                          <div>B. {item.opsi.B}</div>
                          <div>C. {item.opsi.C}</div>
                          <div>D. {item.opsi.D}</div>
                        </div>
                      )}

                      <div style={{ marginTop: "2px" }}>
                        <strong style={{ color: "#0f766e" }}>
                          Jawaban: {item.jawaban}
                        </strong>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Kuis Baru */}
      {showKuisModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "420px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 14px" }}>Buat Kuis Baru</h3>
            <form onSubmit={handleSimpanKuis}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Judul Kuis
                </label>
                <input
                  type="text"
                  required
                  value={judulKuis}
                  onChange={(e) => setJudulKuis(e.target.value)}
                  placeholder="Contoh: Kuis Sistem Pencernaan"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Bab / Topik
                </label>
                <input
                  type="text"
                  value={babKuis}
                  onChange={(e) => setBabKuis(e.target.value)}
                  placeholder="Contoh: Bab 3 - Biologi Kelas XI"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Mata Pelajaran
                </label>
                <select
                  value={mapelKuis}
                  onChange={(e) => setMapelKuis(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="Matematika">Matematika</option>
                  <option value="Biologi">Biologi</option>
                  <option value="Sejarah">Sejarah</option>
                </select>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowKuisModal(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#4f46e5",
                    color: "#ffffff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Simpan Kuis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Soal */}
      {showSoalModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 50,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "460px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 14px" }}>Tambah Soal</h3>
            <form onSubmit={handleSimpanSoal}>
              {kuisList.length > 0 ? (
                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Pilih Kuis Tujuan
                  </label>
                  <select
                    value={targetKuisId}
                    onChange={(e) => setTargetKuisId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    {kuisList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.judul} ({k.mapel})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div style={{ marginBottom: "12px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Mata Pelajaran
                  </label>
                  <select
                    value={mapelSoal}
                    onChange={(e) => setMapelSoal(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Matematika">Matematika</option>
                    <option value="Biologi">Biologi</option>
                    <option value="Sejarah">Sejarah</option>
                  </select>
                </div>
              )}

              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Tipe Soal
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setTipeSoal("pilihan_ganda")}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border:
                        tipeSoal === "pilihan_ganda"
                          ? "1px solid #4f46e5"
                          : "1px solid #cbd5e1",
                      background:
                        tipeSoal === "pilihan_ganda" ? "#eef2ff" : "#ffffff",
                      color:
                        tipeSoal === "pilihan_ganda" ? "#4338ca" : "#334155",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Pilihan Ganda
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipeSoal("essay")}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border:
                        tipeSoal === "essay"
                          ? "1px solid #4f46e5"
                          : "1px solid #cbd5e1",
                      background: tipeSoal === "essay" ? "#eef2ff" : "#ffffff",
                      color: tipeSoal === "essay" ? "#4338ca" : "#334155",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Essay
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Pertanyaan
                </label>
                <textarea
                  rows="3"
                  required
                  value={pertanyaan}
                  onChange={(e) => setPertanyaan(e.target.value)}
                  placeholder="Tulis pertanyaan soal..."
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {tipeSoal === "pilihan_ganda" ? (
                <>
                  <div style={{ marginBottom: "12px" }}>
                    <label
                      style={{
                        display: "block",
                        fontSize: "13px",
                        marginBottom: "6px",
                      }}
                    >
                      Pilihan Jawaban
                    </label>
                    {["A", "B", "C", "D"].map((huruf) => (
                      <div
                        key={huruf}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          marginBottom: "8px",
                        }}
                      >
                        <strong style={{ width: "18px" }}>{huruf}.</strong>
                        <input
                          type="text"
                          required
                          value={opsiPG[huruf]}
                          onChange={(e) =>
                            setOpsiPG((prev) => ({
                              ...prev,
                              [huruf]: e.target.value,
                            }))
                          }
                          placeholder={`Opsi ${huruf}`}
                          style={{
                            flex: 1,
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div style={{ marginBottom: "18px" }}>
                    <label
                      style={{
                        display: "block",
                        fontSize: "13px",
                        marginBottom: "6px",
                      }}
                    >
                      Kunci Jawaban Benar
                    </label>
                    <select
                      value={kunciPG}
                      onChange={(e) => setKunciPG(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="A">Pilihan A</option>
                      <option value="B">Pilihan B</option>
                      <option value="C">Pilihan C</option>
                      <option value="D">Pilihan D</option>
                    </select>
                  </div>
                </>
              ) : (
                <div style={{ marginBottom: "18px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "6px",
                    }}
                  >
                    Jawaban Benar / Pembahasan Essay
                  </label>
                  <input
                    type="text"
                    required
                    value={jawabanEssay}
                    onChange={(e) => setJawabanEssay(e.target.value)}
                    placeholder="Masukkan jawaban benar"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowSoalModal(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#4f46e5",
                    color: "#ffffff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Simpan Soal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default BankSoal;
