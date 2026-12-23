import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_GURU_STORAGE_KEY = "edugame_guru";
const OPSI_KEYS = ["A", "B", "C", "D"];

export function getGuruAktif() {
  try {
    const raw = localStorage.getItem(DEFAULT_GURU_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function getKuisStorageKey(guruId) {
  return `edugame_kuis_guru_${guruId || "guest"}`;
}

function getAuthHeaders(guruId) {
  const headers = { "Content-Type": "application/json" };
  if (guruId) headers["x-guru-id"] = String(guruId);

  try {
    const rawToken = localStorage.getItem("edugame_guru_token") || "";
    if (rawToken.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${rawToken}`;
      return headers;
    }

    const rawGuru = localStorage.getItem(DEFAULT_GURU_STORAGE_KEY) || "";
    if (rawGuru.startsWith("{")) {
      const parsed = JSON.parse(rawGuru);
      if (parsed?.token) headers.Authorization = `Bearer ${parsed.token}`;
    }
  } catch {
    // abaikan error parse token
  }
  return headers;
}

function buatDraftSoalKosong() {
  return {
    tipe: "pilihan_ganda",
    pertanyaan: "",
    bloom: "C1",
    kesulitan: "mudah",
    durasi_detik: 30,
    opsi: { A: "", B: "", C: "", D: "" },
    kunci_jawaban: "",
    pembahasan: "",
  };
}

export default function KuisBaru({
  isOpen = false,
  onClose,
  onCreated,
  defaultMapel = "Matematika",
  renderTrigger = true,
}) {
  const guru = useMemo(() => getGuruAktif(), [isOpen]);
  const guruId = guru?.id ?? null;

  const [judul, setJudul] = useState("");
  const [bab, setBab] = useState("");
  const [mapel, setMapel] = useState(defaultMapel || "Matematika");
  const [soalDraft, setSoalDraft] = useState(() => buatDraftSoalKosong());
  const [daftarSoal, setDaftarSoal] = useState([]);
  const [editingTempId, setEditingTempId] = useState(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setJudul("");
      setBab("");
      setMapel(guru?.mapel || defaultMapel || "Matematika");
      setSoalDraft(buatDraftSoalKosong());
      setDaftarSoal([]);
      setEditingTempId(null);
      setFieldErrors({});
      setErrorMsg("");
      setInfoMsg("");
      setSubmitting(false);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, defaultMapel, guru?.mapel]);

  if (!isOpen) {
    return renderTrigger ? null : null;
  }

  const handleOpsiChange = (huruf, value) => {
    setSoalDraft((prev) => {
      const nextOpsi = { ...prev.opsi, [huruf]: value };
      const nextKunci =
        prev.kunci_jawaban === huruf && !value.trim() ? "" : prev.kunci_jawaban;
      return { ...prev, opsi: nextOpsi, kunci_jawaban: nextKunci };
    });

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`opsi_${huruf}`];
      return next;
    });
    setErrorMsg("");
  };

  const validasiDraftSoal = () => {
    const errs = {};
    const pertanyaanTrim = soalDraft.pertanyaan.trim();

    if (!pertanyaanTrim) {
      errs.pertanyaan = "Pertanyaan wajib diisi.";
    }

    if (soalDraft.tipe === "pilihan_ganda") {
      for (const huruf of OPSI_KEYS) {
        if (!soalDraft.opsi[huruf]?.trim()) {
          errs[`opsi_${huruf}`] = `Opsi ${huruf} wajib diisi.`;
        }
      }

      if (OPSI_KEYS.some((h) => !soalDraft.opsi[h]?.trim())) {
        setFieldErrors(errs);
        setErrorMsg("Lengkapi semua pilihan A, B, C, dan D terlebih dahulu.");
        return null;
      }

      if (!soalDraft.kunci_jawaban) {
        errs.kunci_jawaban = "Pilih kunci jawaban";
        setFieldErrors(errs);
        setErrorMsg("Pilih kunci jawaban");
        return null;
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMsg("Mohon lengkapi data soal yang wajib diisi.");
      return null;
    }

    const opsiBersih = {
      A: soalDraft.opsi.A.trim(),
      B: soalDraft.opsi.B.trim(),
      C: soalDraft.opsi.C.trim(),
      D: soalDraft.opsi.D.trim(),
    };

    const bloomVal = soalDraft.bloom || "C1";
    const kesulitanVal = soalDraft.kesulitan || "mudah";
    const durasiVal = Math.max(5, Number(soalDraft.durasi_detik) || 30);

    return {
      tipe: soalDraft.tipe,
      pertanyaan: pertanyaanTrim,
      teks: pertanyaanTrim,
      bloom: bloomVal,
      level_bloom: bloomVal,
      kesulitan: kesulitanVal,
      durasi_detik: durasiVal,
      poin: durasiVal,
      opsi: opsiBersih,
      kunci_jawaban:
        soalDraft.tipe === "pilihan_ganda" ? soalDraft.kunci_jawaban : "",
      jawaban:
        soalDraft.tipe === "pilihan_ganda"
          ? `${soalDraft.kunci_jawaban}. ${opsiBersih[soalDraft.kunci_jawaban]}`
          : soalDraft.pembahasan.trim(),
      pembahasan: soalDraft.pembahasan.trim(),
    };
  };

  const handleSimpanDraftSoal = () => {
    const dataValid = validasiDraftSoal();
    if (!dataValid) return;

    if (editingTempId) {
      setDaftarSoal((prev) =>
        prev.map((item) =>
          item.temp_id === editingTempId ? { ...item, ...dataValid } : item,
        ),
      );
      setEditingTempId(null);
      setInfoMsg("Perubahan soal di daftar kuis sudah diperbarui.");
    } else {
      const itemBaru = {
        temp_id: `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ...dataValid,
      };
      setDaftarSoal((prev) => [...prev, itemBaru]);
      setInfoMsg("Soal ditambahkan ke daftar kuis.");
    }

    setSoalDraft(buatDraftSoalKosong());
    setFieldErrors({});
    setErrorMsg("");
  };

  const handleMulaiEditDraft = (item) => {
    setEditingTempId(item.temp_id);
    setSoalDraft({
      tipe: item.tipe || "pilihan_ganda",
      pertanyaan: item.pertanyaan || item.teks || "",
      bloom: item.bloom || item.level_bloom || "C1",
      kesulitan: item.kesulitan || "mudah",
      durasi_detik: Number(item.durasi_detik ?? item.poin) || 30,
      opsi: {
        A: item.opsi?.A || "",
        B: item.opsi?.B || "",
        C: item.opsi?.C || "",
        D: item.opsi?.D || "",
      },
      kunci_jawaban: item.kunci_jawaban || "",
      pembahasan: item.pembahasan || "",
    });
    setFieldErrors({});
    setErrorMsg("");
    setInfoMsg("Mode edit aktif. Ubah lalu klik Simpan Perubahan Soal.");
  };

  const handleBatalEditDraft = () => {
    setEditingTempId(null);
    setSoalDraft(buatDraftSoalKosong());
    setFieldErrors({});
    setErrorMsg("");
    setInfoMsg("");
  };

  const handleHapusSoalDraft = (tempId) => {
    setDaftarSoal((prev) => prev.filter((item) => item.temp_id !== tempId));
    if (editingTempId === tempId) {
      handleBatalEditDraft();
    }
  };

  const handleSimpanKuis = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errs = {};
    if (!judul.trim()) errs.judul = "Judul kuis wajib diisi.";
    if (!bab.trim()) errs.bab = "Bab wajib diisi.";
    if (!mapel.trim()) errs.mapel = "Mata pelajaran wajib diisi.";

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMsg("Judul kuis wajib diisi.");
      return;
    }

    if (!guruId) {
      setErrorMsg("Akun guru belum terdeteksi. Silakan login ulang.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setInfoMsg("");
    setFieldErrors({});

    const headers = getAuthHeaders(guruId);
    let kuisId = null;

    try {
      const resKuis = await fetch("/api/kuis", {
        method: "POST",
        headers,
        body: JSON.stringify({
          guru_id: guruId,
          judul: judul.trim(),
          bab: bab.trim(),
          mapel: mapel.trim(),
        }),
      });

      const jsonKuis = await resKuis.json().catch(() => ({}));
      if (!resKuis.ok) {
        throw new Error(
          jsonKuis?.message || `Gagal menyimpan kuis (HTTP ${resKuis.status})`,
        );
      }

      const kuisCreated = jsonKuis?.data || jsonKuis;
      kuisId = kuisCreated?.id ?? null;

      if (kuisId && daftarSoal.length > 0) {
        for (const item of daftarSoal) {
          const payloadSoal = {
            guru_id: guruId,
            kuis_id: kuisId,
            tipe: item.tipe === "essay" ? "isian" : item.tipe,
            pertanyaan: item.pertanyaan,
            teks: item.pertanyaan,
            opsi: item.opsi,
            kunci_jawaban: item.kunci_jawaban || null,
            jawaban: item.jawaban || item.kunci_jawaban || "",
            pembahasan: item.pembahasan || "",
            bloom: item.bloom || "C1",
            level_bloom: item.bloom || "C1",
            kesulitan: item.kesulitan || "mudah",
            durasi_detik: Number(item.durasi_detik) || 30,
            poin: Number(item.durasi_detik) || 30,
          };

          let resSoal = await fetch("/api/soal", {
            method: "POST",
            headers,
            body: JSON.stringify(payloadSoal),
          });

          if (resSoal.status === 404) {
            resSoal = await fetch(
              `/api/kuis/${encodeURIComponent(kuisId)}/soal`,
              {
                method: "POST",
                headers,
                body: JSON.stringify(payloadSoal),
              },
            );
          }

          if (!resSoal.ok) {
            const errText = await resSoal.text().catch(() => "");
            let detail = `HTTP ${resSoal.status}`;
            try {
              const parsed = JSON.parse(errText);
              detail = parsed?.message || parsed?.error || detail;
            } catch {
              if (errText) detail = `${detail}: ${errText.slice(0, 140)}`;
            }

            // Coba bersihkan kuis yatim jika gagal menyimpan soal
            await fetch(`/api/kuis/${encodeURIComponent(kuisId)}`, {
              method: "DELETE",
              headers,
            }).catch(() => {});

            throw new Error(`Gagal menyimpan soal (${detail})`);
          }
        }
      }

      await onCreated?.(kuisCreated);
      onClose?.();
    } catch (err) {
      setErrorMsg(err?.message || "Terjadi kesalahan saat menyimpan kuis.");
    } finally {
      setSubmitting(false);
    }
  };

  const errStyle = {
    color: "#dc2626",
    fontSize: "12px",
    marginTop: "4px",
    fontWeight: 600,
  };

  const inputStyle = (hasError) => ({
    width: "100%",
    padding: "10px 12px",
    borderRadius: "10px",
    border: hasError ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "#ffffff",
  });

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 80,
      }}
      onClick={() => !submitting && onClose?.()}
    >
      <form
        onSubmit={handleSimpanKuis}
        onClick={(e) => e.stopPropagation()}
        noValidate
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          padding: "24px",
          width: "100%",
          maxWidth: "700px",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 24px 48px rgba(0, 0, 0, 0.25)",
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
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>
            Buat Kuis Baru
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onClose?.()}
            style={{
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              borderRadius: "8px",
              padding: "6px 12px",
              cursor: "pointer",
            }}
          >
            Tutup
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#b91c1c",
              borderRadius: "10px",
              padding: "10px 14px",
              marginBottom: "12px",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && !errorMsg && (
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              color: "#1d4ed8",
              borderRadius: "10px",
              padding: "9px 14px",
              marginBottom: "12px",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            {infoMsg}
          </div>
        )}

        <div style={{ display: "grid", gap: "12px", marginBottom: "18px" }}>
          <div>
            <label
              style={{ display: "block", fontWeight: 600, marginBottom: "4px" }}
            >
              Judul Kuis *
            </label>
            <input
              type="text"
              value={judul}
              placeholder="Contoh: Latihan IPA Bab 1"
              onChange={(e) => {
                setJudul(e.target.value);
                setFieldErrors((p) => ({ ...p, judul: undefined }));
              }}
              style={inputStyle(Boolean(fieldErrors.judul))}
            />
            {fieldErrors.judul && (
              <div style={errStyle}>{fieldErrors.judul}</div>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Bab *
              </label>
              <input
                type="text"
                value={bab}
                placeholder="Contoh: Ekosistem"
                onChange={(e) => {
                  setBab(e.target.value);
                  setFieldErrors((p) => ({ ...p, bab: undefined }));
                }}
                style={inputStyle(Boolean(fieldErrors.bab))}
              />
              {fieldErrors.bab && <div style={errStyle}>{fieldErrors.bab}</div>}
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
              >
                Mata Pelajaran *
              </label>
              <input
                type="text"
                value={mapel}
                onChange={(e) => {
                  setMapel(e.target.value);
                  setFieldErrors((p) => ({ ...p, mapel: undefined }));
                }}
                style={inputStyle(Boolean(fieldErrors.mapel))}
              />
              {fieldErrors.mapel && (
                <div style={errStyle}>{fieldErrors.mapel}</div>
              )}
            </div>
          </div>
        </div>

        <div
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "16px",
            background: "#f8fafc",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700 }}>
              {editingTempId
                ? "Edit Soal di Kuis Ini"
                : "Tambah Soal ke Kuis Ini"}
            </h3>
            <select
              value={soalDraft.tipe}
              onChange={(e) =>
                setSoalDraft((prev) => ({
                  ...prev,
                  tipe: e.target.value,
                  kunci_jawaban: "",
                }))
              }
              style={{
                padding: "6px 10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
              }}
            >
              <option value="pilihan_ganda">Pilihan Ganda</option>
              <option value="essay">Isian / Essay</option>
            </select>
          </div>

          <div style={{ marginBottom: "10px" }}>
            <textarea
              rows={3}
              value={soalDraft.pertanyaan}
              placeholder="Tulis pertanyaan soal..."
              onChange={(e) => {
                setSoalDraft((prev) => ({
                  ...prev,
                  pertanyaan: e.target.value,
                }));
                setFieldErrors((p) => ({ ...p, pertanyaan: undefined }));
              }}
              style={inputStyle(Boolean(fieldErrors.pertanyaan))}
            />
            {fieldErrors.pertanyaan && (
              <div style={errStyle}>{fieldErrors.pertanyaan}</div>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 100px",
              gap: "10px",
              marginBottom: "12px",
            }}
          >
            <select
              value={soalDraft.bloom}
              onChange={(e) =>
                setSoalDraft((prev) => ({ ...prev, bloom: e.target.value }))
              }
              style={inputStyle(false)}
            >
              <option value="C1">Bloom C1</option>
              <option value="C2">Bloom C2</option>
              <option value="C3">Bloom C3</option>
              <option value="C4">Bloom C4</option>
            </select>

            <select
              value={soalDraft.kesulitan}
              onChange={(e) =>
                setSoalDraft((prev) => ({ ...prev, kesulitan: e.target.value }))
              }
              style={inputStyle(false)}
            >
              <option value="mudah">Mudah</option>
              <option value="sedang">Sedang</option>
              <option value="sulit">Sulit</option>
            </select>

            <input
              type="number"
              min={5}
              value={soalDraft.durasi_detik}
              onChange={(e) =>
                setSoalDraft((prev) => ({
                  ...prev,
                  durasi_detik: e.target.value,
                }))
              }
              style={inputStyle(false)}
            />
          </div>

          {soalDraft.tipe === "pilihan_ganda" && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                {OPSI_KEYS.map((huruf) => (
                  <div key={huruf}>
                    <input
                      type="text"
                      value={soalDraft.opsi[huruf]}
                      placeholder={`Pilihan ${huruf}`}
                      onChange={(e) => handleOpsiChange(huruf, e.target.value)}
                      style={inputStyle(Boolean(fieldErrors[`opsi_${huruf}`]))}
                    />
                    {fieldErrors[`opsi_${huruf}`] && (
                      <div style={errStyle}>{fieldErrors[`opsi_${huruf}`]}</div>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label style={{ fontWeight: 600, marginRight: "8px" }}>
                  Kunci Jawaban:
                </label>
                <select
                  value={soalDraft.kunci_jawaban}
                  onChange={(e) => {
                    setSoalDraft((prev) => ({
                      ...prev,
                      kunci_jawaban: e.target.value,
                    }));
                    setFieldErrors((p) => ({ ...p, kunci_jawaban: undefined }));
                    setErrorMsg("");
                  }}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: fieldErrors.kunci_jawaban
                      ? "1.5px solid #dc2626"
                      : "1px solid #cbd5e1",
                    background: "#ffffff",
                  }}
                >
                  <option value="">-- Pilih kunci jawaban --</option>
                  {OPSI_KEYS.map((huruf) => (
                    <option
                      key={huruf}
                      value={huruf}
                      disabled={!soalDraft.opsi[huruf]?.trim()}
                    >
                      {huruf}
                    </option>
                  ))}
                </select>
                {fieldErrors.kunci_jawaban && (
                  <div style={errStyle}>{fieldErrors.kunci_jawaban}</div>
                )}
              </div>
            </>
          )}

          <div style={{ marginBottom: "12px" }}>
            <input
              type="text"
              value={soalDraft.pembahasan}
              placeholder="Pembahasan singkat (opsional)"
              onChange={(e) =>
                setSoalDraft((prev) => ({
                  ...prev,
                  pembahasan: e.target.value,
                }))
              }
              style={inputStyle(false)}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSimpanDraftSoal}
              style={{
                padding: "9px 16px",
                borderRadius: "10px",
                border: "1px solid #4f46e5",
                background: editingTempId ? "#4f46e5" : "#eef2ff",
                color: editingTempId ? "#ffffff" : "#3730a3",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {editingTempId ? "Simpan Perubahan Soal" : "+ Tambah Soal"}
            </button>

            {editingTempId && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleBatalEditDraft}
                style={{
                  padding: "9px 14px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Batal Edit
              </button>
            )}
          </div>

          {daftarSoal.length > 0 && (
            <div style={{ marginTop: "14px" }}>
              <div
                style={{
                  fontWeight: 600,
                  marginBottom: "8px",
                  fontSize: "13px",
                }}
              >
                Soal dalam kuis ini ({daftarSoal.length}):
              </div>
              {daftarSoal.map((item, idx) => (
                <div
                  key={item.temp_id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    background:
                      editingTempId === item.temp_id ? "#eef2ff" : "#ffffff",
                    border:
                      editingTempId === item.temp_id
                        ? "1.5px solid #4f46e5"
                        : "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "10px 12px",
                    marginBottom: "8px",
                  }}
                >
                  <div>
                    <strong>
                      #{idx + 1} {item.pertanyaan}
                    </strong>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#64748b",
                        marginTop: "2px",
                      }}
                    >
                      {item.bloom} • {item.kesulitan} • {item.durasi_detik}{" "}
                      detik
                      {item.kunci_jawaban
                        ? ` • Kunci: ${item.kunci_jawaban}`
                        : ""}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleMulaiEditDraft(item)}
                      style={{
                        border: "1px solid #c7d2fe",
                        background: "#eef2ff",
                        color: "#3730a3",
                        borderRadius: "8px",
                        padding: "6px 10px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleHapusSoalDraft(item.temp_id)}
                      style={{
                        border: "1px solid #fecaca",
                        background: "#fff5f5",
                        color: "#dc2626",
                        borderRadius: "8px",
                        padding: "6px 10px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}
        >
          <button
            type="button"
            disabled={submitting}
            onClick={() => onClose?.()}
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "10px 18px",
              borderRadius: "10px",
              border: "none",
              background: submitting ? "#94a3b8" : "#4f46e5",
              color: "#ffffff",
              fontWeight: 600,
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting
              ? "Menyimpan..."
              : `Simpan Kuis (${daftarSoal.length} Soal)`}
          </button>
        </div>
      </form>
    </div>
  );
}
