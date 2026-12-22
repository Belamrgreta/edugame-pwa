import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const KUIS_STORAGE_KEY = "cerdasku_bank_kuis";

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

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KUIS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed)) {
        setKuisList(parsed);
        if (!targetKuisId && parsed.length > 0) {
          setTargetKuisId(String(parsed[0].id));
        }
      }
    } catch {
      // Abaikan jika gagal membaca localStorage
    }
  }, [isOpen]);

  const handleBatal = () => {
    if (typeof onClose === "function") {
      onClose();
    } else {
      navigate("/guru/bank-soal");
    }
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

    const soalObj = {
      id: Date.now(),
      tipe: tipeSoal,
      pertanyaan: pertanyaan.trim(),
      opsi: opsiFinal,
      jawaban: jawabanFinal,
    };

    try {
      const saved = localStorage.getItem(KUIS_STORAGE_KEY);
      const listLama = saved ? JSON.parse(saved) : [];
      const listAman = Array.isArray(listLama) ? listLama : [];

      let updatedList;
      if (listAman.length === 0) {
        updatedList = [
          {
            id: Date.now() + 1,
            judul: `Kuis ${mapelSoal}`,
            bab: "Bank Soal Umum",
            mapel: mapelSoal,
            soal: [soalObj],
          },
        ];
      } else {
        const idTujuan = Number(targetKuisId);
        const adaKuis = listAman.some((k) => k.id === idTujuan);
        const kuisIdFinal = adaKuis ? idTujuan : listAman[0].id;

        updatedList = listAman.map((k) =>
          k.id === kuisIdFinal
            ? {
                ...k,
                soal: [...(Array.isArray(k.soal) ? k.soal : []), soalObj],
              }
            : k,
        );
      }

      localStorage.setItem(KUIS_STORAGE_KEY, JSON.stringify(updatedList));
      setKuisList(updatedList);
    } catch {
      // Abaikan jika gagal menyimpan ke localStorage
    }

    if (typeof onCreated === "function") {
      onCreated(soalObj);
    }

    if (asModal && typeof onClose === "function") {
      onClose();
    } else {
      navigate("/guru/bank-soal");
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
