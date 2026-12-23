import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import KuisBaru, { getGuruAktif, getKuisStorageKey } from "./KuisBaru";

function getAuthHeaders(guruId) {
  const headers = {};
  if (guruId) headers["x-guru-id"] = String(guruId);
  try {
    const raw =
      localStorage.getItem("edugame_guru") ||
      localStorage.getItem("edugame_guru_token") ||
      "";
    if (raw.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${raw}`;
    } else if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw);
      if (parsed?.token) headers.Authorization = `Bearer ${parsed.token}`;
    }
  } catch {
    // abaikan error parse token
  }
  return headers;
}

function normalisasiSoalItem(item, guruId) {
  const rawOpsi = item?.opsi && typeof item.opsi === "object" ? item.opsi : {};
  return {
    id:
      item?.id ??
      `soal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    guru_id: item?.guru_id ?? guruId,
    kuis_id: item?.kuis_id ?? null,
    pertanyaan: item?.pertanyaan ?? item?.teks ?? "",
    tipe: item?.tipe === "isian" ? "essay" : item?.tipe || "pilihan_ganda",
    opsi: {
      A: rawOpsi.A ?? "",
      B: rawOpsi.B ?? "",
      C: rawOpsi.C ?? "",
      D: rawOpsi.D ?? "",
    },
    jawaban: item?.jawaban ?? item?.pembahasan ?? "",
    pembahasan: item?.pembahasan ?? "",
    bloom: item?.bloom ?? "C1",
    kesulitan: item?.kesulitan ?? "mudah",
    durasi_detik: Number(item?.durasi_detik) || 30,
  };
}

export default function BankSoal() {
  const navigate = useNavigate();
  const [guru, setGuru] = useState(() => getGuruAktif());
  const [kuisList, setKuisList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalKuisTerbuka, setModalKuisTerbuka] = useState(false);

  // State modal Lihat Detail Soal dari database
  const [kuisDipilih, setKuisDipilih] = useState(null);
  const [detailSoal, setDetailSoal] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errorDetail, setErrorDetail] = useState("");
  const [deletingSoalId, setDeletingSoalId] = useState(null);

  const guruId = guru?.id ?? null;
  const kuisStorageKey = useMemo(() => getKuisStorageKey(guruId), [guruId]);

  useEffect(() => {
    const handleSyncGuru = () => {
      const terbaru = getGuruAktif();
      setKuisList([]);
      setModalKuisTerbuka(false);
      setKuisDipilih(null);
      setDetailSoal([]);
      setErrorDetail("");
      setGuru(terbaru);
    };

    window.addEventListener("storage", handleSyncGuru);
    window.addEventListener("edugame:guru-changed", handleSyncGuru);
    return () => {
      window.removeEventListener("storage", handleSyncGuru);
      window.removeEventListener("edugame:guru-changed", handleSyncGuru);
    };
  }, []);

  const simpanKuisKeCacheGuru = useCallback(
    (items) => {
      if (!guruId) return;
      try {
        localStorage.setItem(kuisStorageKey, JSON.stringify(items));
      } catch {
        // abaikan error kuota storage
      }
    },
    [guruId, kuisStorageKey],
  );

  const muatKuisDariDb = useCallback(async () => {
    if (!guruId) {
      setKuisList([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/kuis?guru_id=${encodeURIComponent(guruId)}`,
        {
          headers: getAuthHeaders(guruId),
        },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
          ? json.data
          : [];
      const terfilter = rows.filter(
        (k) => !k.guru_id || Number(k.guru_id) === Number(guruId),
      );
      setKuisList(terfilter);
      simpanKuisKeCacheGuru(terfilter);
    } catch {
      try {
        const saved = localStorage.getItem(kuisStorageKey);
        const parsed = saved ? JSON.parse(saved) : [];
        const lokal = Array.isArray(parsed)
          ? parsed.filter(
              (k) => !k.guru_id || Number(k.guru_id) === Number(guruId),
            )
          : [];
        setKuisList(lokal);
      } catch {
        setKuisList([]);
      }
    } finally {
      setLoading(false);
    }
  }, [guruId, kuisStorageKey, simpanKuisKeCacheGuru]);

  useEffect(() => {
    setKuisList([]);
    muatKuisDariDb();
  }, [muatKuisDariDb]);

  const handleKuisCreated = () => {
    muatKuisDariDb();
  };

  const handleHapusKuis = async (idKuis) => {
    if (!guruId) return;
    const yakin = window.confirm("Hapus kuis ini beserta datanya?");
    if (!yakin) return;

    try {
      const res = await fetch(
        `/api/kuis/${encodeURIComponent(idKuis)}?guru_id=${encodeURIComponent(guruId)}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(guruId),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body?.message || `Gagal menghapus kuis (HTTP ${res.status})`,
        );
      }
    } catch (err) {
      window.alert(err?.message || "Gagal menghapus kuis di server.");
      return;
    }

    const nextKuis = kuisList.filter((item) => item.id !== idKuis);
    setKuisList(nextKuis);
    simpanKuisKeCacheGuru(nextKuis);
    if (kuisDipilih?.id === idKuis) {
      setKuisDipilih(null);
      setDetailSoal([]);
    }
  };

  const handleLihatDetailSoal = async (kuis) => {
    if (!guruId || !kuis?.id) return;
    setKuisDipilih(kuis);
    setDetailSoal([]);
    setErrorDetail("");
    setLoadingDetail(true);

    try {
      const res = await fetch(
        `/api/kuis/${encodeURIComponent(kuis.id)}/soal?guru_id=${encodeURIComponent(guruId)}`,
        {
          headers: getAuthHeaders(guruId),
        },
      );
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(
          errBody?.message || `Gagal memuat detail soal (HTTP ${res.status})`,
        );
      }
      const json = await res.json();
      const rows = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
          ? json.data
          : [];
      const normal = rows
        .filter((s) => !s.guru_id || Number(s.guru_id) === Number(guruId))
        .map((s) => normalisasiSoalItem(s, guruId));

      setDetailSoal(normal);
    } catch (err) {
      setErrorDetail(
        err?.message || "Tidak dapat mengambil detail soal dari database.",
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleEditSoal = (item) => {
    if (!kuisDipilih?.id || !item?.id) return;
    navigate(`/guru/soal/${encodeURIComponent(item.id)}/edit`, {
      state: {
        kuisId: kuisDipilih.id,
        mapel: kuisDipilih.mapel,
        soal: item,
      },
    });
  };

  const handleHapusSoal = async (item) => {
    if (!guruId || !kuisDipilih?.id || !item?.id) return;
    const yakin = window.confirm("Hapus soal ini dari database?");
    if (!yakin) return;

    setDeletingSoalId(item.id);
    setErrorDetail("");

    try {
      const headers = getAuthHeaders(guruId);
      const query = `guru_id=${encodeURIComponent(guruId)}`;
      let res = await fetch(
        `/api/soal/${encodeURIComponent(item.id)}?${query}`,
        { method: "DELETE", headers },
      );

      if (res.status === 404) {
        res = await fetch(
          `/api/kuis/${encodeURIComponent(kuisDipilih.id)}/soal/${encodeURIComponent(item.id)}?${query}`,
          { method: "DELETE", headers },
        );
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body?.message || `Gagal menghapus soal (HTTP ${res.status})`,
        );
      }

      const nextDetail = detailSoal.filter((s) => s.id !== item.id);
      setDetailSoal(nextDetail);

      const nextKuis = kuisList.map((k) => {
        if (k.id !== kuisDipilih.id) return k;
        const sisaSoalArray = Array.isArray(k.soal)
          ? k.soal.filter((s) => s.id !== item.id)
          : k.soal;
        const jumlahBaru =
          typeof k.jumlah_soal === "number"
            ? Math.max(0, k.jumlah_soal - 1)
            : nextDetail.length;

        return {
          ...k,
          soal: sisaSoalArray,
          jumlah_soal: jumlahBaru,
        };
      });

      setKuisList(nextKuis);
      simpanKuisKeCacheGuru(nextKuis);
    } catch (err) {
      setErrorDetail(err?.message || "Gagal menghapus soal.");
    } finally {
      setDeletingSoalId(null);
    }
  };

  const tutupModalDetail = () => {
    setKuisDipilih(null);
    setDetailSoal([]);
    setErrorDetail("");
    setDeletingSoalId(null);
  };

  const totalSemuaSoal = kuisList.reduce((acc, k) => {
    const jumlah =
      typeof k.jumlah_soal === "number"
        ? k.jumlah_soal
        : Array.isArray(k.soal)
          ? k.soal.length
          : 0;
    return acc + jumlah;
  }, 0);

  return (
    <div className="bs-page">
      <style>{`
        .bs-page {
          max-width: 980px;
          margin: 0 auto;
          padding: 20px 24px 40px;
          color: #1e293b;
        }
        .bs-header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 16px;
          margin-bottom: 20px;
          border-bottom: 1px solid #e2e8f0;
        }
        .bs-title {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          color: #0f172a;
        }
        .bs-subtitle {
          margin: 4px 0 0;
          font-size: 13px;
          color: #64748b;
        }
        .bs-header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .bs-badge {
          background: #eff6ff;
          color: #1d4ed8;
          border: 1px solid #bfdbfe;
          border-radius: 999px;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 600;
        }
        .bs-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 20px;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
        }
        .bs-card-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
        }
        .bs-card-title {
          margin: 0;
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
        }
        .bs-btn-detail {
          background: #eef2ff;
          color: #4338ca;
          border: 1px solid #c7d2fe;
          border-radius: 8px;
          padding: 7px 12px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .bs-btn-detail:hover {
          background: #e0e7ff;
        }
        .bs-btn-danger {
          background: #fff5f5;
          color: #dc2626;
          border: 1px solid #fecaca;
          border-radius: 8px;
          padding: 7px 12px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .bs-btn-danger:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .bs-empty {
          text-align: center;
          padding: 32px 20px;
          border: 1px dashed #cbd5e1;
          border-radius: 14px;
          background: #f8fafc;
        }
        .bs-kuis-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 14px 16px;
          margin-bottom: 10px;
        }
        .bs-meta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #64748b;
          margin-bottom: 6px;
        }
        .bs-pill {
          background: #f1f5f9;
          color: #334155;
          border-radius: 6px;
          padding: 2px 8px;
          font-weight: 600;
        }
        .bs-actions {
          display: flex;
          gap: 8px;
          flex-shrink: 0;
        }
        .bs-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          z-index: 70;
        }
        .bs-modal-box {
          background: #ffffff;
          border-radius: 14px;
          padding: 22px;
          width: 100%;
          max-width: 640px;
          max-height: 88vh;
          overflow-y: auto;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
        }
        .bs-detail-item {
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 10px;
          background: #ffffff;
        }
        .bs-detail-actions {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
      `}</style>

      <div className="bs-header">
        <div>
          <h1 className="bs-title">Bank Soal</h1>
          <p className="bs-subtitle">
            Akun aktif: <strong>{guru?.nama || "Belum login"}</strong>
            {guru?.mapel ? ` • ${guru.mapel}` : ""}
          </p>
        </div>

        <div className="bs-header-actions">
          <span className="bs-badge">
            Kuis: {kuisList.length} • Soal: {totalSemuaSoal}
          </span>
          {guruId && (
            <button
              type="button"
              onClick={() => setModalKuisTerbuka(true)}
              style={{
                padding: "9px 15px",
                borderRadius: "10px",
                border: "none",
                background: "#4f46e5",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              + Kuis Baru
            </button>
          )}
        </div>
      </div>

      {!guruId ? (
        <div className="bs-empty">
          <p style={{ margin: 0, fontWeight: 600 }}>
            Akun guru belum terdeteksi. Silakan login terlebih dahulu.
          </p>
        </div>
      ) : (
        <>
          <KuisBaru
            isOpen={modalKuisTerbuka}
            onClose={() => setModalKuisTerbuka(false)}
            onCreated={handleKuisCreated}
            defaultMapel={guru?.mapel || "Matematika"}
            renderTrigger={false}
          />

          <div className="bs-card">
            <div className="bs-card-head">
              <h2 className="bs-card-title">Daftar Kuis ({kuisList.length})</h2>
              <button
                type="button"
                onClick={() => setModalKuisTerbuka(true)}
                className="bs-btn-detail"
              >
                + Kuis Baru
              </button>
            </div>

            {loading ? (
              <div className="bs-empty">Memuat data kuis dari database...</div>
            ) : kuisList.length === 0 ? (
              <div className="bs-empty">
                <p style={{ margin: 0, fontWeight: 600 }}>
                  Belum ada kuis untuk akun {guru?.nama || "ini"}.
                </p>
                <p className="bs-subtitle">
                  Klik tombol <strong>+ Kuis Baru</strong> untuk membuat kuis
                  dan menambahkan soal di dalamnya.
                </p>
              </div>
            ) : (
              kuisList.map((kuis) => {
                const jumlahSoal =
                  typeof kuis.jumlah_soal === "number"
                    ? kuis.jumlah_soal
                    : Array.isArray(kuis.soal)
                      ? kuis.soal.length
                      : 0;

                return (
                  <div key={kuis.id} className="bs-kuis-card">
                    <div>
                      <div className="bs-meta">
                        <span className="bs-pill">{kuis.mapel}</span>
                        <span>{kuis.bab}</span>
                        <span>• {jumlahSoal} soal</span>
                      </div>
                      <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                        {kuis.judul}
                      </strong>
                    </div>

                    <div className="bs-actions">
                      <button
                        type="button"
                        onClick={() => handleLihatDetailSoal(kuis)}
                        className="bs-btn-detail"
                      >
                        Lihat Detail Soal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHapusKuis(kuis.id)}
                        className="bs-btn-danger"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Modal Lihat Detail Soal dari Database */}
          {kuisDipilih && (
            <div className="bs-modal-backdrop" onClick={tutupModalDetail}>
              <div
                className="bs-modal-box"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingBottom: "12px",
                    marginBottom: "14px",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <div>
                    <h3
                      style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}
                    >
                      Detail Soal: {kuisDipilih.judul}
                    </h3>
                    <p
                      style={{
                        margin: "3px 0 0",
                        fontSize: "12px",
                        color: "#64748b",
                      }}
                    >
                      {kuisDipilih.mapel} • {kuisDipilih.bab}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={tutupModalDetail}
                    className="bs-btn-detail"
                  >
                    Tutup
                  </button>
                </div>

                {errorDetail && (
                  <div
                    style={{
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      color: "#b91c1c",
                      borderRadius: "10px",
                      padding: "12px",
                      marginBottom: "12px",
                      fontSize: "13px",
                    }}
                  >
                    {errorDetail}
                  </div>
                )}

                {loadingDetail ? (
                  <div className="bs-empty">
                    Mengambil detail soal dari database...
                  </div>
                ) : detailSoal.length === 0 ? (
                  <div className="bs-empty">
                    Belum ada soal tersimpan di database untuk kuis ini.
                  </div>
                ) : (
                  detailSoal.map((item, idx) => (
                    <div key={item.id} className="bs-detail-item">
                      <div className="bs-meta">
                        <strong>#{idx + 1}</strong>
                        <span className="bs-pill">{item.bloom}</span>
                        <span className="bs-pill">{item.kesulitan}</span>
                        <span>{item.durasi_detik} detik</span>
                      </div>
                      <p
                        style={{
                          margin: "0 0 6px",
                          fontSize: "14px",
                          fontWeight: 600,
                          color: "#0f172a",
                        }}
                      >
                        {item.pertanyaan}
                      </p>
                      {item.jawaban && (
                        <p
                          style={{
                            margin: 0,
                            fontSize: "12px",
                            color: "#047857",
                            fontWeight: 600,
                          }}
                        >
                          Jawaban / Pembahasan: {item.jawaban}
                        </p>
                      )}
                      <div className="bs-detail-actions">
                        <button
                          type="button"
                          onClick={() => handleEditSoal(item)}
                          className="bs-btn-detail"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingSoalId === item.id}
                          onClick={() => handleHapusSoal(item)}
                          className="bs-btn-danger"
                        >
                          {deletingSoalId === item.id
                            ? "Menghapus..."
                            : "Hapus"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
