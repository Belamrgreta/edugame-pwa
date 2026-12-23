import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

const GURU_SESSION_KEY = "edugame_guru";

export function getGuruAktif() {
  try {
    const raw = localStorage.getItem(GURU_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const id = Number(parsed?.id ?? parsed?.guru_id ?? parsed?.user?.id);
    if (!Number.isInteger(id) || id <= 0) return null;
    return { ...parsed, id };
  } catch {
    return null;
  }
}

export function getKuisStorageKey(guruId) {
  return guruId
    ? `cerdasku_bank_kuis_guru_${guruId}`
    : "cerdasku_bank_kuis_guest";
}

function KuisBaru({
  isOpen = true,
  onClose,
  onCreated,
  defaultMapel = "Matematika",
  renderTrigger = false,
  buttonStyle,
}) {
  const navigate = useNavigate();
  const [guru, setGuru] = useState(() => getGuruAktif());
  const [modalTerbuka, setModalTerbuka] = useState(Boolean(isOpen));
  const [saving, setSaving] = useState(false);
  const [errorKuis, setErrorKuis] = useState("");

  // State form kuis baru
  const [judul, setJudul] = useState("");
  const [bab, setBab] = useState("");
  const [mapel, setMapel] = useState(
    defaultMapel === "Semua" ? "Matematika" : defaultMapel,
  );

  // State daftar soal di dalam kuis baru
  const [daftarSoal, setDaftarSoal] = useState([]);
  const [pertanyaan, setPertanyaan] = useState("");
  const [tipe, setTipe] = useState("pilihan_ganda");
  const [opsiA, setOpsiA] = useState("");
  const [opsiB, setOpsiB] = useState("");
  const [opsiC, setOpsiC] = useState("");
  const [opsiD, setOpsiD] = useState("");
  const [kunciHuruf, setKunciHuruf] = useState("A");
  const [jawabanIsian, setJawabanIsian] = useState("");
  const [pembahasan, setPembahasan] = useState("");
  const [bloom, setBloom] = useState("C1");
  const [kesulitan, setKesulitan] = useState("mudah");
  const [durasiDetik, setDurasiDetik] = useState(30);
  const [errorSoal, setErrorSoal] = useState("");

  const guruId = guru?.id ?? null;
  const kuisStorageKey = useMemo(() => getKuisStorageKey(guruId), [guruId]);

  useEffect(() => {
    const syncGuru = () => {
      setGuru(getGuruAktif());
      setDaftarSoal([]);
      setErrorSoal("");
      setErrorKuis("");
    };
    window.addEventListener("storage", syncGuru);
    window.addEventListener("edugame:guru-changed", syncGuru);
    return () => {
      window.removeEventListener("storage", syncGuru);
      window.removeEventListener("edugame:guru-changed", syncGuru);
    };
  }, []);

  useEffect(() => {
    setModalTerbuka(Boolean(isOpen));
  }, [isOpen]);

  useEffect(() => {
    if (defaultMapel && defaultMapel !== "Semua") {
      setMapel(defaultMapel);
    }
  }, [defaultMapel]);

  const resetFormSoal = () => {
    setPertanyaan("");
    setTipe("pilihan_ganda");
    setOpsiA("");
    setOpsiB("");
    setOpsiC("");
    setOpsiD("");
    setKunciHuruf("A");
    setJawabanIsian("");
    setPembahasan("");
    setBloom("C1");
    setKesulitan("mudah");
    setDurasiDetik(30);
    setErrorSoal("");
  };

  const resetSemua = () => {
    setJudul("");
    setBab("");
    setMapel(defaultMapel === "Semua" ? "Matematika" : defaultMapel);
    setDaftarSoal([]);
    setErrorKuis("");
    resetFormSoal();
  };

  const bukaModal = () => {
    setGuru(getGuruAktif());
    resetSemua();
    setModalTerbuka(true);
  };

  const tutupModal = () => {
    setModalTerbuka(false);
    if (typeof onClose === "function") {
      onClose();
    } else {
      navigate(-1);
    }
  };

  const handleTambahSoalKeKuis = () => {
    const teksBersih = pertanyaan.trim();
    if (!teksBersih) {
      setErrorSoal("Pertanyaan soal wajib diisi sebelum ditambahkan.");
      return;
    }

    const opsiObj = {
      A: opsiA.trim(),
      B: opsiB.trim(),
      C: opsiC.trim(),
      D: opsiD.trim(),
    };

    const jawabanFinal =
      tipe === "essay"
        ? jawabanIsian.trim()
        : `${kunciHuruf}. ${opsiObj[kunciHuruf] || ""}`;

    const soalBaru = {
      id: `soal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      guru_id: guruId,
      pertanyaan: teksBersih,
      teks: teksBersih,
      tipe,
      opsi: tipe === "pilihan_ganda" ? opsiObj : null,
      jawaban: jawabanFinal,
      pembahasan: pembahasan.trim() || null,
      bloom,
      kesulitan,
      durasi_detik: Number(durasiDetik) || 30,
    };

    setDaftarSoal((prev) => [...prev, soalBaru]);
    resetFormSoal();
  };

  const handleHapusSoalDraft = (idSoal) => {
    setDaftarSoal((prev) => prev.filter((item) => item.id !== idSoal));
  };

  const handleSubmitKuis = async (e) => {
    e.preventDefault();
    const judulBersih = judul.trim();
    if (!judulBersih) return;
    if (!guruId) {
      setErrorKuis("Akun guru tidak ditemukan. Silakan login ulang.");
      return;
    }

    setSaving(true);
    setErrorKuis("");

    const payload = {
      guru_id: guruId,
      judul: judulBersih,
      bab: bab.trim() || "Bab Umum",
      mapel,
      soal: daftarSoal,
    };

    let kuisTersimpan = {
      id: Date.now(),
      ...payload,
    };

    try {
      const res = await fetch(
        `/api/kuis?guru_id=${encodeURIComponent(guruId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-guru-id": String(guruId),
          },
          body: JSON.stringify(payload),
        },
      );

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(
          errBody?.message || `Gagal menyimpan kuis (HTTP ${res.status})`,
        );
      }

      const data = await res.json();
      const created = data?.data || data;
      kuisTersimpan = {
        ...payload,
        ...created,
        id: created?.id ?? kuisTersimpan.id,
        guru_id: guruId,
        soal: Array.isArray(created?.soal) ? created.soal : daftarSoal,
      };
    } catch (err) {
      setErrorKuis(
        `${err?.message || "Koneksi ke database bermasalah"} — tersimpan sementara di cache lokal guru.`,
      );
    } finally {
      setSaving(false);
    }

    try {
      const saved = localStorage.getItem(kuisStorageKey);
      const listLama = saved ? JSON.parse(saved) : [];
      const listAman = Array.isArray(listLama) ? listLama : [];
      localStorage.setItem(
        kuisStorageKey,
        JSON.stringify([kuisTersimpan, ...listAman]),
      );
      window.dispatchEvent(new Event("edugame:kuis-changed"));
    } catch {
      // Abaikan jika gagal menulis ke localStorage
    }

    if (typeof onCreated === "function") {
      onCreated(kuisTersimpan);
    }

    resetSemua();
    tutupModal();
  };

  return (
    <>
      {renderTrigger && (
        <button
          type="button"
          onClick={bukaModal}
          style={
            buttonStyle || {
              padding: "10px 16px",
              borderRadius: "10px",
              border: "none",
              background: "#4f46e5",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "14px",
              cursor: "pointer",
            }
          }
        >
          + Kuis Baru
        </button>
      )}

      {modalTerbuka && (
        <div
          onClick={tutupModal}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.48)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 60,
            overflowY: "auto",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "640px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.18)",
              color: "#0f172a",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                paddingBottom: "12px",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>
                  Buat Kuis Baru
                </h3>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "12px",
                    color: "#64748b",
                  }}
                >
                  Akun: <strong>{guru?.nama || "Guru Aktif"}</strong> •{" "}
                  <strong>{daftarSoal.length}</strong> soal ditambahkan
                </p>
              </div>
              <button
                type="button"
                onClick={tutupModal}
                style={{
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#334155",
                  borderRadius: "8px",
                  padding: "6px 12px",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                Tutup
              </button>
            </div>

            {errorKuis && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  fontSize: "12px",
                  marginBottom: "12px",
                }}
              >
                {errorKuis}
              </div>
            )}

            <form onSubmit={handleSubmitKuis}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginBottom: "6px",
                    color: "#334155",
                  }}
                >
                  Judul Kuis
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Kuis Sistem Pencernaan"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: 600,
                      marginBottom: "6px",
                      color: "#334155",
                    }}
                  >
                    Bab / Topik
                  </label>
                  <input
                    type="text"
                    value={bab}
                    onChange={(e) => setBab(e.target.value)}
                    placeholder="Contoh: Bab 3 - Biologi Kelas XI"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      boxSizing: "border-box",
                      fontSize: "14px",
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
                      color: "#334155",
                    }}
                  >
                    Mata Pelajaran
                  </label>
                  <select
                    value={mapel}
                    onChange={(e) => setMapel(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                      fontSize: "14px",
                    }}
                  >
                    <option value="Matematika">Matematika</option>
                    <option value="Biologi">Biologi</option>
                    <option value="Sejarah">Sejarah</option>
                    <option value="Informatika">Informatika</option>
                    <option value="IPA">IPA</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  borderRadius: "12px",
                  padding: "16px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "10px",
                  }}
                >
                  <strong style={{ fontSize: "14px", color: "#0f172a" }}>
                    Tambah Soal ke Kuis Ini
                  </strong>
                  <select
                    value={tipe}
                    onChange={(e) => setTipe(e.target.value)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "12px",
                    }}
                  >
                    <option value="pilihan_ganda">Pilihan Ganda</option>
                    <option value="essay">Isian / Essay</option>
                  </select>
                </div>

                {errorSoal && (
                  <div
                    style={{
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      color: "#b91c1c",
                      borderRadius: "8px",
                      padding: "8px 10px",
                      fontSize: "12px",
                      marginBottom: "10px",
                    }}
                  >
                    {errorSoal}
                  </div>
                )}

                <div style={{ marginBottom: "10px" }}>
                  <textarea
                    rows={2}
                    value={pertanyaan}
                    onChange={(e) => setPertanyaan(e.target.value)}
                    placeholder="Tulis pertanyaan soal..."
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxSizing: "border-box",
                      fontFamily: "inherit",
                      fontSize: "14px",
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "8px",
                    marginBottom: "10px",
                  }}
                >
                  <select
                    value={bloom}
                    onChange={(e) => setBloom(e.target.value)}
                    style={{
                      padding: "7px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "12px",
                    }}
                  >
                    {["C1", "C2", "C3", "C4", "C5", "C6"].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Bloom {lvl}
                      </option>
                    ))}
                  </select>

                  <select
                    value={kesulitan}
                    onChange={(e) => setKesulitan(e.target.value)}
                    style={{
                      padding: "7px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "12px",
                    }}
                  >
                    <option value="mudah">Mudah</option>
                    <option value="sedang">Sedang</option>
                    <option value="sulit">Sulit</option>
                  </select>

                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={durasiDetik}
                    onChange={(e) => setDurasiDetik(e.target.value)}
                    placeholder="Durasi (detik)"
                    style={{
                      padding: "7px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "12px",
                    }}
                  />
                </div>

                {tipe === "pilihan_ganda" ? (
                  <div style={{ marginBottom: "10px" }}>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <input
                        type="text"
                        value={opsiA}
                        onChange={(e) => setOpsiA(e.target.value)}
                        placeholder="Pilihan A"
                        style={{
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "13px",
                        }}
                      />
                      <input
                        type="text"
                        value={opsiB}
                        onChange={(e) => setOpsiB(e.target.value)}
                        placeholder="Pilihan B"
                        style={{
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "13px",
                        }}
                      />
                      <input
                        type="text"
                        value={opsiC}
                        onChange={(e) => setOpsiC(e.target.value)}
                        placeholder="Pilihan C"
                        style={{
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "13px",
                        }}
                      />
                      <input
                        type="text"
                        value={opsiD}
                        onChange={(e) => setOpsiD(e.target.value)}
                        placeholder="Pilihan D"
                        style={{
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "13px",
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <label style={{ fontSize: "12px", fontWeight: 600 }}>
                        Kunci Jawaban:
                      </label>
                      <select
                        value={kunciHuruf}
                        onChange={(e) => setKunciHuruf(e.target.value)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "12px",
                        }}
                      >
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div style={{ marginBottom: "10px" }}>
                    <input
                      type="text"
                      value={jawabanIsian}
                      onChange={(e) => setJawabanIsian(e.target.value)}
                      placeholder="Kunci jawaban isian..."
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
                )}

                <div style={{ marginBottom: "12px" }}>
                  <input
                    type="text"
                    value={pembahasan}
                    onChange={(e) => setPembahasan(e.target.value)}
                    placeholder="Pembahasan singkat (opsional)"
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

                <button
                  type="button"
                  onClick={handleTambahSoalKeKuis}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: "1px solid #4f46e5",
                    background: "#eef2ff",
                    color: "#4338ca",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  + Tambah Soal
                </button>

                {daftarSoal.length > 0 && (
                  <div style={{ marginTop: "14px" }}>
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#334155",
                        marginBottom: "8px",
                      }}
                    >
                      Soal dalam kuis ini ({daftarSoal.length}):
                    </div>
                    {daftarSoal.map((item, idx) => (
                      <div
                        key={item.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "10px",
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "8px",
                          padding: "8px 12px",
                          marginBottom: "6px",
                          fontSize: "13px",
                        }}
                      >
                        <div>
                          <strong>#{idx + 1}</strong> {item.pertanyaan}
                          {item.jawaban && (
                            <span
                              style={{
                                display: "block",
                                fontSize: "11px",
                                color: "#047857",
                                marginTop: "2px",
                              }}
                            >
                              Kunci: {item.jawaban}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleHapusSoalDraft(item.id)}
                          style={{
                            border: "1px solid #fecaca",
                            background: "#fef2f2",
                            color: "#dc2626",
                            borderRadius: "6px",
                            padding: "4px 8px",
                            fontSize: "11px",
                            cursor: "pointer",
                          }}
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
                  onClick={tutupModal}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#4f46e5",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving
                    ? "Menyimpan ke DB..."
                    : `Simpan Kuis (${daftarSoal.length} Soal)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default KuisBaru;
