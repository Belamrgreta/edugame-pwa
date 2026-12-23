import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const KUIS_STORAGE_KEY = "cerdasku_bank_kuis";
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

function getGuruAuth() {
  try {
    const raw = localStorage.getItem("edugame_guru");
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function TambahSoal({
  isOpen = true,
  onClose,
  onCreated,
  defaultKuisId = "",
  defaultMapel = "Matematika",
  asModal = false,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const stateFromRoute = location.state || {};

  const [kuisList, setKuisList] = useState(() => {
    try {
      const saved = localStorage.getItem(KUIS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [targetKuisId, setTargetKuisId] = useState(
    String(defaultKuisId || stateFromRoute.kuisId || ""),
  );
  const [tipeSoal, setTipeSoal] = useState("pilihan_ganda"); // "pilihan_ganda" | "essay"
  const [pertanyaan, setPertanyaan] = useState("");
  const [opsiPG, setOpsiPG] = useState({ A: "", B: "", C: "", D: "" });
  const [kunciPG, setKunciPG] = useState("A");
  const [jawabanEssay, setJawabanEssay] = useState("");
  const [mapelSoal, setMapelSoal] = useState(
    defaultMapel === "Semua" ? "Matematika" : defaultMapel,
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadKuis() {
      const guru = getGuruAuth();
      try {
        const res = await fetch(`${API_BASE}/kuis`, {
          headers: {
            ...(guru?.token ? { Authorization: `Bearer ${guru.token}` } : {}),
            ...(guru?.id ? { "x-guru-id": String(guru.id) } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.data)
              ? data.data
              : [];
          if (active && list.length > 0) {
            setKuisList(list);
            localStorage.setItem(KUIS_STORAGE_KEY, JSON.stringify(list));
            setTargetKuisId((prev) => prev || String(list[0].id));
            return;
          }
        }
      } catch {
        // Fallback ke localStorage jika API kuis belum tersedia
      }

      try {
        const saved = localStorage.getItem(KUIS_STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        if (active && Array.isArray(parsed)) {
          setKuisList(parsed);
          setTargetKuisId(
            (prev) => prev || (parsed.length > 0 ? String(parsed[0].id) : ""),
          );
        }
      } catch {
        // Abaikan jika gagal membaca localStorage
      }
    }

    if (isOpen) {
      loadKuis();
    }

    return () => {
      active = false;
    };
  }, [isOpen]);

  const handleBatal = () => {
    if (typeof onClose === "function") {
      onClose();
    } else {
      navigate("/guru/bank-soal");
    }
  };

  const handleSimpanSoal = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!pertanyaan.trim()) {
      setErrorMsg("Pertanyaan wajib diisi.");
      return;
    }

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
        setErrorMsg("Semua opsi A, B, C, dan D wajib diisi.");
        return;
      }
      opsiFinal = opsiBersih;
      jawabanFinal = `${kunciPG}. ${opsiBersih[kunciPG]}`;
    } else {
      if (!jawabanEssay.trim()) {
        setErrorMsg("Jawaban essay wajib diisi.");
        return;
      }
      jawabanFinal = jawabanEssay.trim();
    }

    const guru = getGuruAuth();
    const kuisIdAngka = targetKuisId ? Number(targetKuisId) : null;

    const payload = {
      kuis_id: kuisIdAngka,
      guru_id: guru?.id ?? null,
      mapel: mapelSoal,
      tipe: tipeSoal,
      pertanyaan: pertanyaan.trim(),
      opsi: opsiFinal,
      kunci_jawaban: tipeSoal === "pilihan_ganda" ? kunciPG : jawabanFinal,
      jawaban: jawabanFinal,
    };

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/soal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(guru?.token ? { Authorization: `Bearer ${guru.token}` } : {}),
          ...(guru?.id ? { "x-guru-id": String(guru.id) } : {}),
        },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          body?.message ||
            body?.error ||
            `Gagal menyimpan soal ke database (${res.status}).`,
        );
      }

      const savedData =
        body?.data && typeof body.data === "object" ? body.data : body;
      const soalObj = {
        id: savedData?.id ?? Date.now(),
        kuis_id: savedData?.kuis_id ?? kuisIdAngka,
        tipe: tipeSoal,
        pertanyaan: pertanyaan.trim(),
        opsi: opsiFinal,
        jawaban: jawabanFinal,
      };

      // Sinkronkan cache lokal agar tampilan langsung terupdate
      try {
        const saved = localStorage.getItem(KUIS_STORAGE_KEY);
        const listLama = saved ? JSON.parse(saved) : [];
        const listAman = Array.isArray(listLama) ? listLama : [];

        if (listAman.length > 0) {
          const idTujuan = Number(soalObj.kuis_id || targetKuisId);
          const updatedList = listAman.map((k) =>
            k.id === idTujuan
              ? {
                  ...k,
                  soal: [...(Array.isArray(k.soal) ? k.soal : []), soalObj],
                }
              : k,
          );
          localStorage.setItem(KUIS_STORAGE_KEY, JSON.stringify(updatedList));
          setKuisList(updatedList);
        }
      } catch {
        // Abaikan jika gagal update cache lokal
      }

      if (typeof onCreated === "function") {
        onCreated(soalObj);
      }

      if (asModal && typeof onClose === "function") {
        onClose();
      } else {
        navigate("/guru/bank-soal");
      }
    } catch (err) {
      setErrorMsg(err?.message || "Gagal terhubung ke server API.");
    } finally {
      setSaving(false);
    }
  };

  if (asModal && !isOpen) return null;

  const formCard = (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        background: "#ffffff",
        borderRadius: "14px",
        padding: "24px",
        width: "100%",
        maxWidth: "480px",
        maxHeight: "90vh",
        overflowY: "auto",
        border: asModal ? "none" : "1px solid #e2e8f0",
        boxShadow: asModal
          ? "0 20px 40px rgba(0,0,0,0.15)"
          : "0 4px 16px rgba(15,23,42,0.05)",
      }}
    >
      <h3 style={{ margin: "0 0 14px" }}>Tambah Soal</h3>

      {errorMsg && (
        <div
          role="alert"
          style={{
            marginBottom: "12px",
            padding: "10px 12px",
            borderRadius: "8px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: "13px",
          }}
        >
          {errorMsg}
        </div>
      )}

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
                color: tipeSoal === "pilihan_ganda" ? "#4338ca" : "#334155",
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
            disabled={saving}
            onClick={handleBatal}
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
            disabled={saving}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: "#4f46e5",
              color: "#ffffff",
              fontWeight: 600,
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "Menyimpan..." : "Simpan Soal"}
          </button>
        </div>
      </form>
    </div>
  );

  if (asModal) {
    return (
      <div
        onClick={handleBatal}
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
        {formCard}
      </div>
    );
  }

  return (
    <section
      className="page-content"
      style={{
        display: "flex",
        justifyContent: "center",
        paddingTop: "24px",
      }}
    >
      {formCard}
    </section>
  );
}

export default TambahSoal;
