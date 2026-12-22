import { useState, useEffect } from "react";
import {
  ambilDaftarKuis,
  simpanKuis,
  hapusKuis,
  editSoal,
  hapusSoal,
  tulisLocalStorage,
  STORAGE_KEYS,
} from "../../services/api";

const KUIS_STORAGE_KEY = STORAGE_KEYS?.kuis || "cerdasku_bank_kuis";

function muatKuisDariStorage() {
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
}

function simpanKeLokal(data) {
  try {
    tulisLocalStorage(KUIS_STORAGE_KEY, data);
  } catch {
    try {
      localStorage.setItem(KUIS_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }
}

function buatSoalDraftKosong(index = 0) {
  return {
    draftId: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    tipe: "pilihan_ganda", // "pilihan_ganda" | "essay"
    pertanyaan: "",
    opsi: { A: "", B: "", C: "", D: "" },
    kunci: "A",
    jawabanEssay: "",
  };
}

function BankSoal({
  soal: soalEksternal = [],
  tambahSoal: tambahSoalEksternal,
}) {
  const [kuisList, setKuisList] = useState(muatKuisDariStorage);
  const [search, setSearch] = useState("");
  const [selectedMapel, setSelectedMapel] = useState("Semua");

  // State Modal Kuis Baru (bisa menambah beberapa soal di dalamnya)
  const [showKuisModal, setShowKuisModal] = useState(false);
  const [judulKuis, setJudulKuis] = useState("");
  const [babKuis, setBabKuis] = useState("");
  const [mapelKuis, setMapelKuis] = useState("Matematika");
  const [soalDraftList, setSoalDraftList] = useState([]);
  const [errorKuisForm, setErrorKuisForm] = useState("");
  const [isSavingKuis, setIsSavingKuis] = useState(false);

  // State Modal Edit Soal pada kuis yang sudah tersimpan
  const [editData, setEditData] = useState(null);
  const [editPertanyaan, setEditPertanyaan] = useState("");
  const [editTipe, setEditTipe] = useState("pilihan_ganda");
  const [editOpsi, setEditOpsi] = useState({ A: "", B: "", C: "", D: "" });
  const [editKunci, setEditKunci] = useState("A");
  const [editJawabanEssay, setEditJawabanEssay] = useState("");

  // Muat daftar kuis dari API saat komponen dibuka (otomatis fallback ke localStorage / dummy)
  useEffect(() => {
    let aktif = true;
    ambilDaftarKuis()
      .then((data) => {
        if (!aktif || !Array.isArray(data)) return;
        setKuisList(data);
        simpanKeLokal(data);
      })
      .catch(() => {
        // Jika gagal, tetap gunakan data yang sudah ada di state / localStorage
      });

    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    simpanKeLokal(kuisList);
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
                ...(Array.isArray(kuis.soal) ? kuis.soal : []),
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
    setSoalDraftList([buatSoalDraftKosong(0)]);
    setErrorKuisForm("");
    setShowKuisModal(true);
  };

  const tambahDraftSoalDiKuis = () => {
    setErrorKuisForm("");
    setSoalDraftList((prev) => [...prev, buatSoalDraftKosong(prev.length)]);
  };

  const hapusDraftSoalDiKuis = (draftId) => {
    setErrorKuisForm("");
    setSoalDraftList((prev) => prev.filter((item) => item.draftId !== draftId));
  };

  const updateDraftSoal = (draftId, patch) => {
    setErrorKuisForm("");
    setSoalDraftList((prev) =>
      prev.map((item) =>
        item.draftId === draftId ? { ...item, ...patch } : item,
      ),
    );
  };

  const updateDraftOpsi = (draftId, huruf, nilai) => {
    setErrorKuisForm("");
    setSoalDraftList((prev) =>
      prev.map((item) =>
        item.draftId === draftId
          ? { ...item, opsi: { ...item.opsi, [huruf]: nilai } }
          : item,
      ),
    );
  };

  const handleSimpanKuis = async (e) => {
    e.preventDefault();
    if (!judulKuis.trim()) {
      setErrorKuisForm("Judul kuis wajib diisi.");
      return;
    }

    const soalTervalidasi = [];
    const baseTime = Date.now();

    for (let i = 0; i < soalDraftList.length; i++) {
      const draft = soalDraftList[i];
      const pertanyaanBersih = draft.pertanyaan.trim();

      const opsiKosongSemua =
        !draft.opsi.A.trim() &&
        !draft.opsi.B.trim() &&
        !draft.opsi.C.trim() &&
        !draft.opsi.D.trim();
      const benarKosong =
        !pertanyaanBersih &&
        !draft.jawabanEssay.trim() &&
        (draft.tipe === "essay" || opsiKosongSemua);

      if (benarKosong) continue;

      if (!pertanyaanBersih) {
        setErrorKuisForm(`Pertanyaan pada Soal #${i + 1} belum diisi.`);
        return;
      }

      if (draft.tipe === "pilihan_ganda") {
        const opsiBersih = {
          A: draft.opsi.A.trim(),
          B: draft.opsi.B.trim(),
          C: draft.opsi.C.trim(),
          D: draft.opsi.D.trim(),
        };
        if (!opsiBersih.A || !opsiBersih.B || !opsiBersih.C || !opsiBersih.D) {
          setErrorKuisForm(
            `Lengkapi semua pilihan A, B, C, dan D pada Soal #${i + 1}.`,
          );
          return;
        }
        soalTervalidasi.push({
          id: baseTime + i + 1,
          tipe: "pilihan_ganda",
          pertanyaan: pertanyaanBersih,
          opsi: opsiBersih,
          jawaban: `${draft.kunci}. ${opsiBersih[draft.kunci]}`,
        });
      } else {
        if (!draft.jawabanEssay.trim()) {
          setErrorKuisForm(`Jawaban benar pada Soal #${i + 1} belum diisi.`);
          return;
        }
        soalTervalidasi.push({
          id: baseTime + i + 1,
          tipe: "essay",
          pertanyaan: pertanyaanBersih,
          opsi: null,
          jawaban: draft.jawabanEssay.trim(),
        });
      }
    }

    const babFinal = babKuis.trim() || "Bab Umum";
    const kuisBaruLokal = {
      id: baseTime,
      judul: judulKuis.trim(),
      bab: babFinal,
      mapel: mapelKuis,
      soal: soalTervalidasi,
    };

    const payloadApi = {
      judul: judulKuis.trim(),
      bab: babFinal,
      mapel: mapelKuis,
      status: "siap",
      soal: soalTervalidasi.map((s) => ({
        tipe: s.tipe,
        pertanyaan: s.pertanyaan,
        teks: s.pertanyaan,
        opsi: s.opsi,
        jawaban: s.jawaban,
        bloom: "C1",
        kesulitan: "mudah",
        durasi_detik: 30,
      })),
    };

    let kuisFinal = kuisBaruLokal;
    setIsSavingKuis(true);
    try {
      const tersimpan = await simpanKuis(payloadApi);
      if (tersimpan && tersimpan.judul) {
        kuisFinal = {
          ...kuisBaruLokal,
          id: tersimpan.id ?? kuisBaruLokal.id,
          soal:
            Array.isArray(tersimpan.soal) && tersimpan.soal.length > 0
              ? tersimpan.soal
              : kuisBaruLokal.soal,
        };
      }
    } catch {
      // Fallback ke data lokal jika API belum berjalan saat demo
    } finally {
      setIsSavingKuis(false);
    }

    setKuisList((prev) => {
      const next = [kuisFinal, ...prev];
      simpanKeLokal(next);
      return next;
    });

    if (
      typeof tambahSoalEksternal === "function" &&
      kuisFinal.soal.length > 0
    ) {
      kuisFinal.soal.forEach((s) => {
        tambahSoalEksternal({
          id: s.id,
          tipe: s.tipe,
          pertanyaan: s.pertanyaan,
          opsi: s.opsi,
          kategori: mapelKuis,
          jawabanBenar: s.jawaban,
        });
      });
    }

    setShowKuisModal(false);
  };

  const handleHapusKuis = async (kuisId) => {
    try {
      await hapusKuis(kuisId);
    } catch {
      // Tetap hapus di state & localStorage jika API tidak aktif
    }

    setKuisList((prev) => {
      const next = prev.filter((k) => k.id !== kuisId);
      simpanKeLokal(next);
      return next;
    });
  };

  const handleHapusSoal = async (kuisId, soalId) => {
    try {
      await hapusSoal(soalId);
    } catch {
      // Tetap hapus di state & localStorage jika API tidak aktif
    }

    setKuisList((prev) => {
      const next = prev.map((k) =>
        k.id === kuisId
          ? {
              ...k,
              soal: (Array.isArray(k.soal) ? k.soal : []).filter(
                (s) => s.id !== soalId,
              ),
            }
          : k,
      );
      simpanKeLokal(next);
      return next;
    });
  };

  const bukaModalEditSoal = (kuisId, item) => {
    const hurufKunci =
      typeof item.jawaban === "string" && item.jawaban.includes(".")
        ? item.jawaban.split(".")[0].trim()
        : "A";

    setEditData({ kuisId, soalId: item.id });
    setEditPertanyaan(item.pertanyaan || "");
    setEditTipe(item.tipe || "pilihan_ganda");
    setEditOpsi({
      A: item.opsi?.A || "",
      B: item.opsi?.B || "",
      C: item.opsi?.C || "",
      D: item.opsi?.D || "",
    });
    setEditKunci(["A", "B", "C", "D"].includes(hurufKunci) ? hurufKunci : "A");
    setEditJawabanEssay(item.tipe === "essay" ? item.jawaban || "" : "");
  };

  const handleSimpanEditSoal = async (e) => {
    e.preventDefault();
    if (!editData || !editPertanyaan.trim()) return;

    let jawabanFinal = "";
    let opsiFinal = null;

    if (editTipe === "pilihan_ganda") {
      const opsiBersih = {
        A: editOpsi.A.trim(),
        B: editOpsi.B.trim(),
        C: editOpsi.C.trim(),
        D: editOpsi.D.trim(),
      };
      if (!opsiBersih.A || !opsiBersih.B || !opsiBersih.C || !opsiBersih.D) {
        return;
      }
      opsiFinal = opsiBersih;
      jawabanFinal = `${editKunci}. ${opsiBersih[editKunci]}`;
    } else {
      if (!editJawabanEssay.trim()) return;
      jawabanFinal = editJawabanEssay.trim();
    }

    const payloadSoal = {
      tipe: editTipe,
      pertanyaan: editPertanyaan.trim(),
      teks: editPertanyaan.trim(),
      opsi: opsiFinal,
      jawaban: jawabanFinal,
    };

    try {
      await editSoal(editData.soalId, payloadSoal);
    } catch {
      // Tetap update di state & localStorage jika API tidak aktif
    }

    setKuisList((prev) => {
      const next = prev.map((k) => {
        if (k.id !== editData.kuisId) return k;
        const daftarSoal = Array.isArray(k.soal) ? k.soal : [];
        return {
          ...k,
          soal: daftarSoal.map((s) =>
            s.id === editData.soalId
              ? {
                  ...s,
                  tipe: editTipe,
                  pertanyaan: editPertanyaan.trim(),
                  opsi: opsiFinal,
                  jawaban: jawabanFinal,
                }
              : s,
          ),
        };
      });
      simpanKeLokal(next);
      return next;
    });

    setEditData(null);
  };

  const filteredKuis = kuisList.filter((k) => {
    const cocokMapel = selectedMapel === "Semua" || k.mapel === selectedMapel;
    const query = search.trim().toLowerCase();
    const soalAman = Array.isArray(k.soal) ? k.soal : [];
    const cocokCari =
      !query ||
      (k.judul && k.judul.toLowerCase().includes(query)) ||
      (k.bab && k.bab.toLowerCase().includes(query)) ||
      soalAman.some(
        (s) => s.pertanyaan && s.pertanyaan.toLowerCase().includes(query),
      );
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
          {filteredKuis.map((kuis) => {
            const daftarSoal = Array.isArray(kuis.soal) ? kuis.soal : [];
            return (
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
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span style={{ fontSize: "12px", color: "#64748b" }}>
                        {daftarSoal.length} Soal
                      </span>
                      <button
                        type="button"
                        onClick={() => handleHapusKuis(kuis.id)}
                        style={{
                          padding: "3px 8px",
                          fontSize: "11px",
                          borderRadius: "6px",
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#dc2626",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Hapus Kuis
                      </button>
                    </div>
                  </div>

                  <h4 style={{ margin: "0 0 4px", fontSize: "16px" }}>
                    {kuis.judul}
                  </h4>
                  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                    {kuis.bab}
                  </p>
                </div>

                {daftarSoal.length > 0 && (
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: "18px",
                      fontSize: "13px",
                      color: "#334155",
                    }}
                  >
                    {daftarSoal.map((item) => (
                      <li key={item.id} style={{ marginBottom: "10px" }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: "8px",
                          }}
                        >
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

                          <div
                            style={{
                              display: "flex",
                              gap: "4px",
                              flexShrink: 0,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => bukaModalEditSoal(kuis.id, item)}
                              style={{
                                padding: "2px 7px",
                                fontSize: "11px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                background: "#f8fafc",
                                color: "#1e293b",
                                cursor: "pointer",
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleHapusSoal(kuis.id, item.id)}
                              style={{
                                padding: "2px 7px",
                                fontSize: "11px",
                                borderRadius: "6px",
                                border: "1px solid #fecaca",
                                background: "#fef2f2",
                                color: "#dc2626",
                                cursor: "pointer",
                              }}
                            >
                              Hapus
                            </button>
                          </div>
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
            );
          })}
        </div>
      )}

      {/* Modal Kuis Baru + Tambah Beberapa Soal di Dalamnya */}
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
              maxWidth: "560px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 14px" }}>Buat Kuis Baru</h3>

            {errorKuisForm && (
              <div
                style={{
                  background: "#fef2f2",
                  color: "#dc2626",
                  border: "1px solid #fecaca",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  fontSize: "12px",
                  marginBottom: "12px",
                }}
              >
                {errorKuisForm}
              </div>
            )}

            <form onSubmit={handleSimpanKuis}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginBottom: "6px",
                  }}
                >
                  Judul Kuis
                </label>
                <input
                  type="text"
                  required
                  value={judulKuis}
                  onChange={(e) => {
                    setErrorKuisForm("");
                    setJudulKuis(e.target.value);
                  }}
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

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 160px",
                  gap: "12px",
                  marginBottom: "18px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: 600,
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

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: 600,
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
              </div>

              {/* Bagian Daftar Soal di Dalam Kuis Baru */}
              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: "14px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "14px" }}>
                      Daftar Soal Kuis ({soalDraftList.length})
                    </strong>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      Klik &ldquo;+ Tambah Soal&rdquo; untuk menambahkan
                      beberapa soal sekaligus.
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={tambahDraftSoalDiKuis}
                    style={{
                      padding: "7px 12px",
                      borderRadius: "8px",
                      border: "1px solid #4f46e5",
                      background: "#eef2ff",
                      color: "#4338ca",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    + Tambah Soal
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  {soalDraftList.map((draft, idx) => (
                    <div
                      key={draft.draftId}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "14px",
                        background: "#f8fafc",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "8px",
                          marginBottom: "10px",
                        }}
                      >
                        <strong style={{ fontSize: "13px" }}>
                          Soal #{idx + 1}
                        </strong>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateDraftSoal(draft.draftId, {
                                tipe: "pilihan_ganda",
                              })
                            }
                            style={{
                              padding: "4px 9px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              border:
                                draft.tipe === "pilihan_ganda"
                                  ? "1px solid #4f46e5"
                                  : "1px solid #cbd5e1",
                              background:
                                draft.tipe === "pilihan_ganda"
                                  ? "#eef2ff"
                                  : "#ffffff",
                              color:
                                draft.tipe === "pilihan_ganda"
                                  ? "#4338ca"
                                  : "#334155",
                            }}
                          >
                            Pilihan Ganda
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateDraftSoal(draft.draftId, { tipe: "essay" })
                            }
                            style={{
                              padding: "4px 9px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              border:
                                draft.tipe === "essay"
                                  ? "1px solid #4f46e5"
                                  : "1px solid #cbd5e1",
                              background:
                                draft.tipe === "essay" ? "#eef2ff" : "#ffffff",
                              color:
                                draft.tipe === "essay" ? "#4338ca" : "#334155",
                            }}
                          >
                            Essay
                          </button>

                          <button
                            type="button"
                            onClick={() => hapusDraftSoalDiKuis(draft.draftId)}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              border: "1px solid #fecaca",
                              background: "#fef2f2",
                              color: "#dc2626",
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      </div>

                      <div style={{ marginBottom: "10px" }}>
                        <textarea
                          rows="2"
                          value={draft.pertanyaan}
                          onChange={(e) =>
                            updateDraftSoal(draft.draftId, {
                              pertanyaan: e.target.value,
                            })
                          }
                          placeholder={`Tulis pertanyaan soal #${idx + 1}...`}
                          style={{
                            width: "100%",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            boxSizing: "border-box",
                            fontSize: "13px",
                          }}
                        />
                      </div>

                      {draft.tipe === "pilihan_ganda" ? (
                        <div>
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: "8px",
                              marginBottom: "8px",
                            }}
                          >
                            {["A", "B", "C", "D"].map((huruf) => (
                              <input
                                key={huruf}
                                type="text"
                                value={draft.opsi[huruf]}
                                onChange={(e) =>
                                  updateDraftOpsi(
                                    draft.draftId,
                                    huruf,
                                    e.target.value,
                                  )
                                }
                                placeholder={`Pilihan ${huruf}`}
                                style={{
                                  padding: "7px 10px",
                                  borderRadius: "7px",
                                  border: "1px solid #cbd5e1",
                                  background: "#ffffff",
                                  fontSize: "12px",
                                }}
                              />
                            ))}
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              fontSize: "12px",
                            }}
                          >
                            <span style={{ fontWeight: 600 }}>
                              Jawaban Benar:
                            </span>
                            {["A", "B", "C", "D"].map((huruf) => (
                              <label
                                key={huruf}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  cursor: "pointer",
                                }}
                              >
                                <input
                                  type="radio"
                                  name={`kunci-${draft.draftId}`}
                                  checked={draft.kunci === huruf}
                                  onChange={() =>
                                    updateDraftSoal(draft.draftId, {
                                      kunci: huruf,
                                    })
                                  }
                                />
                                {huruf}
                              </label>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <input
                            type="text"
                            value={draft.jawabanEssay}
                            onChange={(e) =>
                              updateDraftSoal(draft.draftId, {
                                jawabanEssay: e.target.value,
                              })
                            }
                            placeholder="Tulis kunci jawaban essay..."
                            style={{
                              width: "100%",
                              padding: "8px 10px",
                              borderRadius: "7px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              boxSizing: "border-box",
                              fontSize: "12px",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowKuisModal(false)}
                  style={{
                    padding: "9px 14px",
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
                  disabled={isSavingKuis}
                  style={{
                    padding: "9px 16px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#4f46e5",
                    color: "#ffffff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {isSavingKuis ? "Menyimpan..." : "Simpan Kuis"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Soal */}
      {editData && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 60,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "480px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 14px" }}>Edit Soal</h3>
            <form onSubmit={handleSimpanEditSoal}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginBottom: "6px",
                  }}
                >
                  Pertanyaan
                </label>
                <textarea
                  rows="3"
                  required
                  value={editPertanyaan}
                  onChange={(e) => setEditPertanyaan(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {editTipe === "pilihan_ganda" ? (
                <div style={{ marginBottom: "14px" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      marginBottom: "8px",
                    }}
                  >
                    {["A", "B", "C", "D"].map((huruf) => (
                      <input
                        key={huruf}
                        type="text"
                        required
                        value={editOpsi[huruf]}
                        onChange={(e) =>
                          setEditOpsi((prev) => ({
                            ...prev,
                            [huruf]: e.target.value,
                          }))
                        }
                        placeholder={`Pilihan ${huruf}`}
                        style={{
                          padding: "7px 10px",
                          borderRadius: "7px",
                          border: "1px solid #cbd5e1",
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>Jawaban Benar:</span>
                    {["A", "B", "C", "D"].map((huruf) => (
                      <label
                        key={huruf}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="radio"
                          name="edit-kunci"
                          checked={editKunci === huruf}
                          onChange={() => setEditKunci(huruf)}
                        />
                        {huruf}
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: 600,
                      marginBottom: "6px",
                    }}
                  >
                    Jawaban Essay
                  </label>
                  <input
                    type="text"
                    required
                    value={editJawabanEssay}
                    onChange={(e) => setEditJawabanEssay(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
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
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditData(null)}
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
                  Simpan Perubahan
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
