import { useEffect, useMemo, useRef, useState } from "react";
import KuisBaru, { getGuruAktif } from "./KuisBaru";
import "./BankSoal.css";

const OPSI_KEYS = ["A", "B", "C", "D"];
const BLOOM_KEYS = ["C1", "C2", "C3", "C4", "C5", "C6"];

function ekstrakBloom(soal) {
  const raw = String(
    soal?.bloom ?? soal?.level_bloom ?? soal?.taksonomi_bloom ?? "C1",
  )
    .trim()
    .toUpperCase();
  return BLOOM_KEYS.includes(raw) ? raw : "C1";
}

function ekstrakPoin(soal) {
  const candidate = soal?.poin ?? soal?.skor ?? soal?.bobot ?? soal?.nilai;
  if (candidate === null || candidate === undefined || candidate === "") {
    return 10;
  }
  const num = Number(candidate);
  return Number.isFinite(num) ? num : 10;
}

function buatFormSoalKosong(kuisId = null) {
  return {
    kuis_id: kuisId,
    tipe: "pilihan_ganda",
    pertanyaan: "",
    bloom: "C1",
    poin: 10,
    kesulitan: "mudah",
    durasi_detik: 30,
    opsi: { A: "", B: "", C: "", D: "" },
    kunci_jawaban: "",
    pembahasan: "",
  };
}

function normalisasiOpsi(soal) {
  const hasil = {
    A: String(soal?.pilihan_a ?? soal?.opsi_a ?? ""),
    B: String(soal?.pilihan_b ?? soal?.opsi_b ?? ""),
    C: String(soal?.pilihan_c ?? soal?.opsi_c ?? ""),
    D: String(soal?.pilihan_d ?? soal?.opsi_d ?? ""),
  };
  if (Array.isArray(soal?.opsi_list)) {
    for (const row of soal.opsi_list) {
      const huruf = String(row?.huruf || "").toUpperCase();
      if (OPSI_KEYS.includes(huruf)) hasil[huruf] = row?.teks ?? "";
    }
    return hasil;
  }
  if (soal?.opsi && typeof soal.opsi === "object") {
    for (const huruf of OPSI_KEYS) {
      if (soal.opsi[huruf] !== undefined && soal.opsi[huruf] !== null) {
        hasil[huruf] = String(soal.opsi[huruf]);
      }
    }
  }
  return hasil;
}

function ekstrakKunci(soal, opsi) {
  if (Array.isArray(soal?.opsi_list)) {
    const kunciRow = soal.opsi_list.find((r) => Boolean(r?.is_kunci));
    if (kunciRow?.huruf) return String(kunciRow.huruf).toUpperCase();
  }
  const direct = String(soal?.kunci_jawaban || "")
    .trim()
    .toUpperCase();
  if (OPSI_KEYS.includes(direct)) return direct;

  const jawaban = String(soal?.jawaban || "").trim();
  const prefix = jawaban.split(".")[0]?.trim().toUpperCase();
  if (OPSI_KEYS.includes(prefix)) return prefix;

  for (const huruf of OPSI_KEYS) {
    if (
      opsi[huruf] &&
      jawaban.toLowerCase().includes(opsi[huruf].toLowerCase())
    ) {
      return huruf;
    }
  }
  return "";
}

function getAuthHeaders(guruId) {
  const headers = { "Content-Type": "application/json" };
  if (guruId) headers["x-guru-id"] = String(guruId);
  try {
    const token = localStorage.getItem("edugame_guru_token") || "";
    if (token.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // abaikan
  }
  return headers;
}

export default function BankSoal() {
  const guru = useMemo(() => getGuruAktif(), []);
  const guruId = guru?.id ?? null;

  const [daftarKuis, setDaftarKuis] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const [search, setSearch] = useState("");
  const [filterMapel, setFilterMapel] = useState("Semua");

  const [openKuisBaru, setOpenKuisBaru] = useState(false);

  const [selectedKuisId, setSelectedKuisId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [formSoalOpen, setFormSoalOpen] = useState(false);
  const [editingSoalId, setEditingSoalId] = useState(null);
  const [formSoal, setFormSoal] = useState(() => buatFormSoalKosong());
  const [savingSoal, setSavingSoal] = useState(false);
  const [soalError, setSoalError] = useState("");

  const submitLockRef = useRef(false);

  const selectedKuis = useMemo(
    () => daftarKuis.find((k) => k.id === selectedKuisId) || null,
    [daftarKuis, selectedKuisId],
  );

  const daftarMapel = useMemo(() => {
    const set = new Set(
      daftarKuis
        .map((k) => k.mapel)
        .filter((m) => typeof m === "string" && m.trim()),
    );
    return ["Semua", ...Array.from(set)];
  }, [daftarKuis]);

  const kuisTersaring = useMemo(() => {
    const q = search.trim().toLowerCase();
    return daftarKuis.filter((k) => {
      const cocokMapel =
        filterMapel === "Semua" ||
        String(k.mapel || "").toLowerCase() === filterMapel.toLowerCase();
      const cocokCari =
        !q ||
        String(k.judul || "")
          .toLowerCase()
          .includes(q) ||
        String(k.bab || "")
          .toLowerCase()
          .includes(q) ||
        String(k.mapel || "")
          .toLowerCase()
          .includes(q);
      return cocokMapel && cocokCari;
    });
  }, [daftarKuis, filterMapel, search]);

  const muatKuis = async (targetKuisId = null) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const query = guruId ? `?guru_id=${encodeURIComponent(guruId)}` : "";
      const res = await fetch(`/api/kuis${query}`, {
        headers: getAuthHeaders(guruId),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || json?.error || `HTTP ${res.status}`);
      }
      const list = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
          ? json
          : [];
      setDaftarKuis(list);
      if (targetKuisId !== null) {
        setSelectedKuisId(targetKuisId);
      }
    } catch (err) {
      setErrorMsg(err?.message || "Gagal memuat daftar kuis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muatKuis();
  }, [guruId]);

  const bukaDetailKuis = (kuis) => {
    setSelectedKuisId(kuis.id);
    setFormSoalOpen(false);
    setEditingSoalId(null);
    setFormSoal(buatFormSoalKosong(kuis.id));
    setSoalError("");
    setDetailOpen(true);
  };

  const tutupDetailKuis = () => {
    setDetailOpen(false);
    setFormSoalOpen(false);
    setEditingSoalId(null);
    setSoalError("");
  };

  const bukaTambahSoalDiKuis = () => {
    if (!selectedKuis) return;
    setEditingSoalId(null);
    setFormSoal(buatFormSoalKosong(selectedKuis.id));
    setSoalError("");
    setFormSoalOpen(true);
  };

  const bukaEditSoal = (soal) => {
    if (!selectedKuis) return;
    const opsi = normalisasiOpsi(soal);
    const tipeForm =
      soal?.tipe === "isian" ? "essay" : soal?.tipe || "pilihan_ganda";

    setEditingSoalId(soal.id);
    setFormSoal({
      kuis_id: selectedKuis.id,
      tipe: tipeForm,
      pertanyaan: soal?.pertanyaan || soal?.teks || "",
      bloom: ekstrakBloom(soal),
      poin: ekstrakPoin(soal),
      kesulitan: soal?.kesulitan || "mudah",
      durasi_detik: Number(soal?.durasi_detik) || 30,
      opsi,
      kunci_jawaban: ekstrakKunci(soal, opsi),
      pembahasan: soal?.pembahasan || "",
    });
    setSoalError("");
    setFormSoalOpen(true);
  };

  const handleSubmitSoal = async (e) => {
    e.preventDefault();
    if (!selectedKuis || savingSoal || submitLockRef.current) return;

    const pertanyaanTrim = formSoal.pertanyaan.trim();
    if (!pertanyaanTrim) {
      setSoalError("Pertanyaan soal wajib diisi.");
      return;
    }

    if (formSoal.tipe === "pilihan_ganda") {
      const adaKosong = OPSI_KEYS.some((h) => !formSoal.opsi[h]?.trim());
      if (adaKosong) {
        setSoalError("Lengkapi semua pilihan A, B, C, dan D.");
        return;
      }
      if (!formSoal.kunci_jawaban) {
        setSoalError("Pilih kunci jawaban.");
        return;
      }
    }

    submitLockRef.current = true;
    setSavingSoal(true);
    setSoalError("");

    const isEdit = editingSoalId !== null && editingSoalId !== undefined;
    const poinFinal = Math.max(0, Number(formSoal.poin) || 0);
    const idempotencyKey =
      globalThis.crypto?.randomUUID?.() ||
      `${selectedKuis.id}-${editingSoalId ?? "new"}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const payload = {
      guru_id: guruId,
      kuis_id: selectedKuis.id,
      tipe: formSoal.tipe,
      pertanyaan: pertanyaanTrim,
      teks: pertanyaanTrim,
      bloom: ekstrakBloom(formSoal),
      poin: poinFinal,
      kesulitan: formSoal.kesulitan,
      durasi_detik: Math.max(5, Number(formSoal.durasi_detik) || 30),
      opsi: formSoal.tipe === "pilihan_ganda" ? formSoal.opsi : null,
      kunci_jawaban:
        formSoal.tipe === "pilihan_ganda" ? formSoal.kunci_jawaban : null,
      jawaban:
        formSoal.tipe === "pilihan_ganda"
          ? `${formSoal.kunci_jawaban}. ${formSoal.opsi[formSoal.kunci_jawaban].trim()}`
          : formSoal.pembahasan.trim(),
      pembahasan: formSoal.pembahasan.trim() || null,
    };

    try {
      const url = isEdit ? `/api/soal/${editingSoalId}` : "/api/soal";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          ...getAuthHeaders(guruId),
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || json?.message || `HTTP ${res.status}`);
      }

      const saved = json?.data || json;

      setDaftarKuis((prev) =>
        prev.map((k) => {
          if (k.id !== selectedKuis.id) return k;
          const listLama = Array.isArray(k.soal) ? k.soal : [];
          const listBaru = isEdit
            ? listLama.map((s) =>
                s.id === editingSoalId ? { ...s, ...payload, ...saved } : s,
              )
            : [...listLama, { ...payload, ...saved }];
          return { ...k, soal: listBaru };
        }),
      );

      setFormSoalOpen(false);
      setEditingSoalId(null);
      setFormSoal(buatFormSoalKosong(selectedKuis.id));
      setInfoMsg(
        isEdit
          ? "Soal berhasil diperbarui."
          : "Soal baru berhasil ditambahkan.",
      );
      await muatKuis(selectedKuis.id);
    } catch (err) {
      setSoalError(err?.message || "Gagal menyimpan soal.");
    } finally {
      setSavingSoal(false);
      submitLockRef.current = false;
    }
  };

  const handleHapusSoal = async (soalId) => {
    if (!selectedKuis || savingSoal || submitLockRef.current) return;
    submitLockRef.current = true;
    setSavingSoal(true);
    setSoalError("");
    try {
      const res = await fetch(`/api/soal/${soalId}`, {
        method: "DELETE",
        headers: getAuthHeaders(guruId),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || json?.message || `HTTP ${res.status}`);
      }

      setDaftarKuis((prev) =>
        prev.map((k) => {
          if (k.id !== selectedKuis.id) return k;
          const listLama = Array.isArray(k.soal) ? k.soal : [];
          return { ...k, soal: listLama.filter((s) => s.id !== soalId) };
        }),
      );

      if (editingSoalId === soalId) {
        setFormSoalOpen(false);
        setEditingSoalId(null);
      }
      setInfoMsg("Soal berhasil dihapus.");
      await muatKuis(selectedKuis.id);
    } catch (err) {
      setSoalError(err?.message || "Gagal menghapus soal.");
    } finally {
      setSavingSoal(false);
      submitLockRef.current = false;
    }
  };

  const soalAktif = Array.isArray(selectedKuis?.soal) ? selectedKuis.soal : [];

  return (
    <div className="bank-soal-page">
      <div className="bank-header">
        <div>
          <h2>Bank Soal</h2>
          <p>Kelola kuis, tambah soal baru, dan edit butir soal per kuis.</p>
        </div>
        <div className="bank-actions">
          <button
            type="button"
            className="btn-kuis-baru"
            onClick={() => setOpenKuisBaru(true)}
          >
            + Kuis Baru
          </button>
        </div>
      </div>

      <div className="bank-toolbar">
        <input
          type="text"
          value={search}
          placeholder="Cari judul kuis, bab, atau mata pelajaran..."
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="bank-filter">
          {daftarMapel.map((mapel) => (
            <button
              key={mapel}
              type="button"
              className={filterMapel === mapel ? "active" : ""}
              onClick={() => setFilterMapel(mapel)}
            >
              {mapel}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="bank-alert bank-alert--error">{errorMsg}</div>
      )}
      {infoMsg && !errorMsg && (
        <div className="bank-alert bank-alert--info">{infoMsg}</div>
      )}

      {loading ? (
        <div className="bank-empty">
          <h3>Memuat kuis...</h3>
        </div>
      ) : kuisTersaring.length === 0 ? (
        <div className="bank-empty">
          <div className="bank-empty-icon">📚</div>
          <h3>Belum ada kuis</h3>
          <p>Klik + Kuis Baru untuk membuat kuis dan menambahkan soal.</p>
        </div>
      ) : (
        <div className="bank-grid">
          {kuisTersaring.map((kuis) => {
            const jumlahSoal = Array.isArray(kuis.soal) ? kuis.soal.length : 0;
            const inisial = String(kuis.mapel || "KZ")
              .slice(0, 2)
              .toUpperCase();
            return (
              <div key={kuis.id} className="kuis-card">
                <div className="kuis-card-header">
                  <div className="kuis-icon">{inisial}</div>
                  <span className="kuis-status">{jumlahSoal} soal</span>
                </div>
                <h3>{kuis.judul}</h3>
                <p>{kuis.bab}</p>
                <div className="kuis-info">{kuis.mapel}</div>
                <div className="kuis-card-actions">
                  <button type="button" onClick={() => bukaDetailKuis(kuis)}>
                    Lihat Detail Soal
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <KuisBaru
        isOpen={openKuisBaru}
        onClose={() => setOpenKuisBaru(false)}
        onCreated={async (created) => {
          setInfoMsg("Kuis baru berhasil disimpan.");
          await muatKuis(created?.id ?? null);
        }}
        defaultMapel={guru?.mapel || "Matematika"}
        renderTrigger={false}
      />

      {detailOpen && selectedKuis && (
        <div
          className="bank-modal-backdrop"
          onClick={() => !savingSoal && tutupDetailKuis()}
        >
          <div className="bank-modal" onClick={(e) => e.stopPropagation()}>
            <div className="bank-modal-header">
              <div>
                <h3>Detail Soal: {selectedKuis.judul}</h3>
                <div className="bank-modal-meta">
                  {selectedKuis.mapel} • {selectedKuis.bab}
                </div>
              </div>
              <div className="bank-modal-actions">
                <button
                  type="button"
                  className="btn-modal-primary"
                  onClick={bukaTambahSoalDiKuis}
                >
                  + Tambah Soal
                </button>
                <button
                  type="button"
                  className="btn-modal-secondary"
                  onClick={tutupDetailKuis}
                >
                  Tutup
                </button>
              </div>
            </div>

            {soalError && (
              <div className="bank-alert bank-alert--error">{soalError}</div>
            )}

            {formSoalOpen && (
              <form className="bank-soal-form" onSubmit={handleSubmitSoal}>
                <div className="bank-soal-form-title">
                  {editingSoalId !== null
                    ? `Edit Soal #${editingSoalId}`
                    : `Tambah Soal ke Kuis "${selectedKuis.judul}"`}
                </div>

                <textarea
                  className="bank-textarea"
                  rows={3}
                  value={formSoal.pertanyaan}
                  placeholder="Tulis pertanyaan soal..."
                  onChange={(e) =>
                    setFormSoal((p) => ({ ...p, pertanyaan: e.target.value }))
                  }
                />

                <div className="bank-form-grid-4">
                  <select
                    className="bank-select"
                    value={formSoal.bloom}
                    onChange={(e) =>
                      setFormSoal((p) => ({ ...p, bloom: e.target.value }))
                    }
                  >
                    {BLOOM_KEYS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <input
                    className="bank-input"
                    type="number"
                    min={0}
                    step={1}
                    value={formSoal.poin}
                    placeholder="Poin"
                    onChange={(e) =>
                      setFormSoal((p) => ({ ...p, poin: e.target.value }))
                    }
                  />

                  <select
                    className="bank-select"
                    value={formSoal.kesulitan}
                    onChange={(e) =>
                      setFormSoal((p) => ({ ...p, kesulitan: e.target.value }))
                    }
                  >
                    <option value="mudah">mudah</option>
                    <option value="sedang">sedang</option>
                    <option value="sulit">sulit</option>
                  </select>

                  <input
                    className="bank-input"
                    type="number"
                    min={5}
                    value={formSoal.durasi_detik}
                    onChange={(e) =>
                      setFormSoal((p) => ({
                        ...p,
                        durasi_detik: e.target.value,
                      }))
                    }
                  />
                </div>

                {formSoal.tipe === "pilihan_ganda" && (
                  <>
                    <div className="bank-form-grid-2">
                      {OPSI_KEYS.map((h) => (
                        <input
                          key={h}
                          className="bank-input"
                          type="text"
                          value={formSoal.opsi[h]}
                          placeholder={`Pilihan ${h}`}
                          onChange={(e) =>
                            setFormSoal((p) => ({
                              ...p,
                              opsi: { ...p.opsi, [h]: e.target.value },
                            }))
                          }
                        />
                      ))}
                    </div>

                    <div className="bank-field-row">
                      <label htmlFor="bank-kunci">Kunci Jawaban:</label>
                      <select
                        id="bank-kunci"
                        className="bank-select bank-select--inline"
                        value={formSoal.kunci_jawaban}
                        onChange={(e) =>
                          setFormSoal((p) => ({
                            ...p,
                            kunci_jawaban: e.target.value,
                          }))
                        }
                      >
                        <option value="">-- Pilih kunci jawaban --</option>
                        {OPSI_KEYS.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <input
                  className="bank-input"
                  type="text"
                  value={formSoal.pembahasan}
                  placeholder="Pembahasan (opsional)"
                  onChange={(e) =>
                    setFormSoal((p) => ({ ...p, pembahasan: e.target.value }))
                  }
                />

                <div className="bank-form-footer">
                  <button
                    type="submit"
                    className="btn-modal-primary"
                    disabled={savingSoal}
                    aria-busy={savingSoal}
                  >
                    {savingSoal
                      ? "Menyimpan..."
                      : editingSoalId !== null
                        ? "Simpan Perubahan"
                        : "Simpan Soal"}
                  </button>
                  <button
                    type="button"
                    className="btn-modal-secondary"
                    disabled={savingSoal}
                    onClick={() => {
                      setFormSoalOpen(false);
                      setEditingSoalId(null);
                    }}
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            <div className="bank-soal-list">
              {soalAktif.map((soal, idx) => {
                const sulitClass = `bank-badge--${String(
                  soal.kesulitan || "mudah",
                ).toLowerCase()}`;
                const isEditing = editingSoalId === soal.id;
                return (
                  <div
                    key={soal.id ?? idx}
                    className={`bank-soal-item ${isEditing ? "is-editing" : ""}`}
                  >
                    <div className="bank-soal-badges">
                      <span className="bank-badge">#{idx + 1}</span>
                      <span className="bank-badge bank-badge--bloom">
                        {ekstrakBloom(soal)}
                      </span>
                      <span className="bank-badge">
                        {ekstrakPoin(soal)} poin
                      </span>
                      <span className={`bank-badge ${sulitClass}`}>
                        {soal.kesulitan || "mudah"}
                      </span>
                      <span className="bank-badge">
                        {soal.durasi_detik || 30} detik
                      </span>
                    </div>
                    <div className="bank-soal-teks">
                      {soal.pertanyaan || soal.teks}
                    </div>
                    <div className="bank-soal-actions">
                      <button
                        type="button"
                        className="btn-modal-secondary"
                        onClick={() => bukaEditSoal(soal)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-modal-danger"
                        disabled={savingSoal}
                        onClick={() => handleHapusSoal(soal.id)}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
