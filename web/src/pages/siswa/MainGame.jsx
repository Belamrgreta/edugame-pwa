import { useEffect, useMemo, useState } from "react";
import {
  ambilPaketGame,
  simpanLaporanDanBroadcast,
} from "../../services/kuisSync";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

function bacaQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const room = (params.get("room") || "").trim().toUpperCase();
  const jenisParam = (params.get("jenis") || "pg").toLowerCase();
  const jenis = jenisParam === "essay" ? "Essay" : "Pilihan Ganda";
  const kuis = params.get("kuis") || (jenis === "Essay" ? "es-1" : "pg-1");
  return { room, jenis, kuis };
}

export default function MainGame() {
  const initial = useMemo(() => bacaQueryParams(), []);

  const [room, setRoom] = useState(initial.room || "482910");
  const [namaSiswa, setNamaSiswa] = useState("");
  const [nisSiswa, setNisSiswa] = useState("");
  const [joined, setJoined] = useState(false);
  const [errorJoin, setErrorJoin] = useState("");

  const [paketRemote, setPaketRemote] = useState(null);

  const paketLokal = useMemo(
    () =>
      ambilPaketGame({
        room,
        jenis: initial.jenis,
        kuisId: initial.kuis,
      }),
    [room, initial.jenis, initial.kuis],
  );

  const paket = paketRemote || paketLokal;

  const [idxSoal, setIdxSoal] = useState(0);
  const [skor, setSkor] = useState(0);
  const [jawabanPg, setJawabanPg] = useState({});
  const [jawabanEssay, setJawabanEssay] = useState({});
  const [selesai, setSelesai] = useState(false);
  const [detikSisa, setDetikSisa] = useState(60);

  // Coba ambil paket sesi + soal dari API backend jika tersedia
  useEffect(() => {
    const cleanRoom = String(room || "").trim();
    if (!cleanRoom) return;
    let active = true;

    fetch(`${API_BASE}/sesi/${encodeURIComponent(cleanRoom)}/main`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        const { sesi, kuis, soal } = json.data;
        if (Array.isArray(soal) && soal.length > 0) {
          setPaketRemote({
            sesi,
            kuis: kuis || { judul: sesi?.paket || "Kuis" },
            jenis: sesi?.jenis_soal || paketLokal.jenis,
            soalAktif: soal,
            statusSesi: sesi?.status || "Berlangsung",
          });
        }
      })
      .catch(() => {
        // Fallback otomatis ke paketLokal (localStorage)
      });

    return () => {
      active = false;
    };
  }, [room, paketLokal.jenis]);

  useEffect(() => {
    if (!joined || selesai || paket.jenis !== "Pilihan Ganda") return;
    if (detikSisa <= 0) {
      setSelesai(true);
      return;
    }
    const timer = setInterval(() => {
      setDetikSisa((d) => (d > 0 ? d - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [joined, selesai, paket.jenis, detikSisa]);

  const soalAktif = paket.soalAktif[idxSoal] || paket.soalAktif[0];

  const handleJoin = (e) => {
    e.preventDefault();
    if (!namaSiswa.trim() || !room.trim()) {
      setErrorJoin("Nama siswa dan kode room wajib diisi.");
      return;
    }
    if (paket.statusSesi === "Selesai") {
      setErrorJoin("Sesi ini sudah selesai.");
      return;
    }
    if (!paket.soalAktif || paket.soalAktif.length === 0) {
      setErrorJoin("Kuis belum punya soal.");
      return;
    }
    setErrorJoin("");
    setJoined(true);
    setIdxSoal(0);
    setSkor(0);
    setSelesai(false);
    setDetikSisa(60);
  };

  const handlePilihPg = (opsiIdx) => {
    if (!soalAktif || jawabanPg[soalAktif.id] !== undefined) return;
    const benar = opsiIdx === soalAktif.jawaban;
    setJawabanPg((prev) => ({ ...prev, [soalAktif.id]: opsiIdx }));
    if (benar) setSkor((s) => s + 100);
  };

  const handleSelesai = async () => {
    const record = {
      id: Date.now(),
      room: room.trim().toUpperCase(),
      nama: namaSiswa.trim(),
      nis: nisSiswa.trim() || "-",
      kuis: paket.kuis?.judul || "Kuis",
      jenis: paket.jenis,
      skor: paket.jenis === "Pilihan Ganda" ? skor : null,
      jawabanEssay: paket.jenis === "Essay" ? jawabanEssay : undefined,
      waktu: new Date().toISOString(),
    };

    simpanLaporanDanBroadcast(record);
    setSelesai(true);

    try {
      await fetch(`${API_BASE}/laporan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
    } catch {
      // Tetap aman walau offline / tanpa API
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: 24,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 640,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 18,
          padding: 24,
          boxSizing: "border-box",
        }}
      >
        {!joined ? (
          <form onSubmit={handleJoin} style={{ display: "grid", gap: 14 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#2563eb" }}>
                EDU.GAME · {paket.jenis.toUpperCase()}
              </div>
              <h1
                style={{ margin: "4px 0 6px", fontSize: 24, color: "#0f172a" }}
              >
                Masuk Permainan
              </h1>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Paket: <strong>{paket.kuis?.judul}</strong> (
                {paket.soalAktif.length} soal)
              </p>
            </div>

            <label
              style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}
            >
              Kode Room (6 Digit)
              <input
                value={room}
                onChange={(e) => setRoom(e.target.value.toUpperCase())}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                }}
              />
            </label>

            <label
              style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}
            >
              Nama Lengkap Siswa
              <input
                value={namaSiswa}
                onChange={(e) => setNamaSiswa(e.target.value)}
                placeholder="Contoh: Alya Putri"
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                }}
              />
            </label>

            <label
              style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}
            >
              NIS (opsional)
              <input
                value={nisSiswa}
                onChange={(e) => setNisSiswa(e.target.value)}
                placeholder="Contoh: 240101"
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                }}
              />
            </label>

            {errorJoin && (
              <div style={{ color: "#dc2626", fontSize: 13, fontWeight: 600 }}>
                {errorJoin}
              </div>
            )}

            <button
              type="submit"
              style={{
                padding: "12px 16px",
                borderRadius: 10,
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Mulai Main
            </button>
          </form>
        ) : selesai ? (
          <div style={{ textAlign: "center", display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 24, color: "#0f172a" }}>
              Permainan Selesai!
            </h2>
            <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>
              Peserta: <strong>{namaSiswa}</strong> · Room{" "}
              <strong>{room}</strong>
            </p>
            {paket.jenis === "Pilihan Ganda" ? (
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: "#2563eb",
                  padding: "12px 0",
                }}
              >
                Skor: {skor}
              </div>
            ) : (
              <div style={{ fontSize: 14, color: "#15803d", fontWeight: 600 }}>
                Jawaban essay tersimpan untuk dinilai guru.
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setJoined(false);
                setJawabanPg({});
                setJawabanEssay({});
              }}
              style={{
                padding: "10px 16px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontWeight: 600,
                cursor: "pointer",
                justifySelf: "center",
              }}
            >
              Kembali ke Lobby
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 13,
                color: "#475569",
              }}
            >
              <span>
                Room: <strong>{room}</strong> · Soal {idxSoal + 1}/
                {paket.soalAktif.length}
              </span>
              <span>
                {paket.jenis === "Pilihan Ganda"
                  ? `Waktu: ${detikSisa}s · Skor: ${skor}`
                  : "Mode Essay"}
              </span>
            </div>

            <h2 style={{ margin: 0, fontSize: 19, color: "#0f172a" }}>
              {soalAktif?.pertanyaan}
            </h2>

            {paket.jenis === "Pilihan Ganda" ? (
              <div style={{ display: "grid", gap: 10 }}>
                {(soalAktif?.opsi || []).map((opsi, i) => {
                  const dipilih = jawabanPg[soalAktif.id];
                  const isSelected = dipilih === i;
                  const isCorrect = i === soalAktif.jawaban;
                  let bg = "#ffffff";
                  let border = "1px solid #cbd5e1";
                  if (dipilih !== undefined) {
                    if (isCorrect) {
                      bg = "#dcfce7";
                      border = "2px solid #16a34a";
                    } else if (isSelected) {
                      bg = "#fef2f2";
                      border = "2px solid #dc2626";
                    }
                  }
                  return (
                    <button
                      key={`${soalAktif.id}-${i}`}
                      type="button"
                      onClick={() => handlePilihPg(i)}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 12,
                        border,
                        background: bg,
                        textAlign: "left",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                      }}
                    >
                      {String.fromCharCode(65 + i)}. {opsi}
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={5}
                placeholder="Tulis jawaban essay kamu di sini..."
                value={jawabanEssay[soalAktif.id] || ""}
                onChange={(e) =>
                  setJawabanEssay((prev) => ({
                    ...prev,
                    [soalAktif.id]: e.target.value,
                  }))
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 12,
                  borderRadius: 12,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                }}
              />
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <button
                type="button"
                disabled={idxSoal === 0}
                onClick={() => setIdxSoal((i) => Math.max(0, i - 1))}
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  cursor: idxSoal === 0 ? "not-allowed" : "pointer",
                }}
              >
                Sebelumnya
              </button>

              {idxSoal < paket.soalAktif.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setIdxSoal((i) => i + 1)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: "#2563eb",
                    color: "#ffffff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Soal Berikutnya
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSelesai}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Kirim &amp; Selesai
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
