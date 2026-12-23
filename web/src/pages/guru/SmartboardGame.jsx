import { useCallback, useEffect, useMemo, useState } from "react";
import { ambilPaketGame, bacaLaporanRoom } from "../../services/kuisSync";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const CHANNEL_NAME = "edugame_smartboard_sync_v1";

function bacaQuerySmartboard() {
  const params = new URLSearchParams(window.location.search);
  const room = (params.get("room") || "482910").trim().toUpperCase();
  const jenisParam = (params.get("jenis") || "pg").toLowerCase();
  const jenis = jenisParam === "essay" ? "Essay" : "Pilihan Ganda";
  const kuis = params.get("kuis") || (jenis === "Essay" ? "es-1" : "pg-1");
  return { room, jenis, kuis };
}

function buildJoinUrl(room, jenis, kuisId) {
  const basePath = window.location.pathname.includes("/Edu.Game")
    ? "/Edu.Game/main"
    : "/main";
  const url = new URL(`${window.location.origin}${basePath}`);
  url.searchParams.set("room", room);
  url.searchParams.set("jenis", jenis === "Essay" ? "essay" : "pg");
  if (kuisId) url.searchParams.set("kuis", String(kuisId));
  return url.toString();
}

export default function SmartboardGame() {
  const initial = useMemo(() => bacaQuerySmartboard(), []);
  const [room, setRoom] = useState(initial.room);
  const [paketRemote, setPaketRemote] = useState(null);
  const [idxSoal, setIdxSoal] = useState(0);
  const [tampilkanKunci, setTampilkanKunci] = useState(false);
  const [leaderboard, setLeaderboard] = useState(() =>
    bacaLaporanRoom(initial.room),
  );
  const [copied, setCopied] = useState(false);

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
  const soalList = paket.soalAktif || [];
  const soalAktif = soalList[idxSoal] || soalList[0] || null;
  const joinUrl = useMemo(
    () => buildJoinUrl(room, paket.jenis, paket.kuis?.id || initial.kuis),
    [room, paket.jenis, paket.kuis?.id, initial.kuis],
  );

  const refreshLeaderboard = useCallback(async () => {
    const lokal = bacaLaporanRoom(room);
    if (lokal.length > 0) {
      setLeaderboard(lokal);
    }
    try {
      const res = await fetch(
        `${API_BASE}/laporan?room=${encodeURIComponent(room)}`,
      );
      if (!res.ok) return;
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      const cocok = rows.filter(
        (r) => String(r?.room || "").toUpperCase() === room,
      );
      if (cocok.length > 0) {
        setLeaderboard(cocok);
      } else if (lokal.length === 0) {
        setLeaderboard([]);
      }
    } catch {
      if (lokal.length === 0) setLeaderboard([]);
    }
  }, [room]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/sesi/${encodeURIComponent(room)}/main`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        const { sesi, kuis, soal } = json.data;
        if (Array.isArray(soal) && soal.length > 0) {
          setPaketRemote({
            sesi,
            kuis: kuis || { judul: sesi?.judul || "Kuis" },
            jenis: sesi?.jenis_soal || paketLokal.jenis,
            soalAktif: soal,
            statusSesi: sesi?.status || "Berlangsung",
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [room, paketLokal.jenis]);

  useEffect(() => {
    refreshLeaderboard();

    const onStorage = (e) => {
      if (!e.key || e.key.includes("laporan")) {
        refreshLeaderboard();
      }
    };
    window.addEventListener("storage", onStorage);

    let bc = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (msg) => {
        if (
          msg?.data?.type === "LAPORAN_UPDATED" &&
          String(msg?.data?.room || "").toUpperCase() === room
        ) {
          refreshLeaderboard();
        }
      };
    }

    const poll = setInterval(refreshLeaderboard, 4000);
    return () => {
      window.removeEventListener("storage", onStorage);
      if (bc) bc.close();
      clearInterval(poll);
    };
  }, [room, refreshLeaderboard]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
    joinUrl,
  )}`;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "#f8fafc",
        padding: 24,
        boxSizing: "border-box",
        display: "grid",
        gridTemplateRows: "auto 1fr",
        gap: 20,
      }}
    >
      {/* Header Smartboard */}
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          background: "#1e293b",
          border: "1px solid #334155",
          borderRadius: 18,
          padding: "16px 22px",
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#38bdf8" }}>
            SMARTBOARD · {paket.jenis.toUpperCase()} · {paket.statusSesi}
          </div>
          <h1 style={{ margin: "4px 0 0", fontSize: 24 }}>
            {paket.kuis?.judul || "Arena Kuis"}
          </h1>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              background: "#0f172a",
              border: "1px solid #475569",
              borderRadius: 12,
              padding: "8px 14px",
              fontSize: 14,
            }}
          >
            Room:{" "}
            <strong
              style={{ fontSize: 20, letterSpacing: 2, color: "#facc15" }}
            >
              {room}
            </strong>
          </div>

          <input
            value={room}
            onChange={(e) => {
              setPaketRemote(null);
              setIdxSoal(0);
              setTampilkanKunci(false);
              setRoom(e.target.value.toUpperCase());
            }}
            placeholder="Kode room"
            style={{
              width: 110,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #475569",
              background: "#0f172a",
              color: "#f8fafc",
              fontWeight: 700,
            }}
          />

          <button
            type="button"
            onClick={handleCopyLink}
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "1px solid #475569",
              background: "#334155",
              color: "#f8fafc",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {copied ? "Link Tersalin" : "Salin Link Siswa"}
          </button>

          <button
            type="button"
            onClick={handleFullscreen}
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Layar Penuh
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 2fr) minmax(280px, 1fr)",
          gap: 20,
          alignItems: "start",
        }}
      >
        {/* Panel Soal */}
        <section
          style={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: 20,
            padding: 28,
            display: "grid",
            gap: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 14,
              color: "#94a3b8",
            }}
          >
            <span>
              Soal {soalList.length ? idxSoal + 1 : 0} dari {soalList.length}
            </span>
            <button
              type="button"
              onClick={() => setTampilkanKunci((v) => !v)}
              style={{
                padding: "8px 14px",
                borderRadius: 10,
                border: "1px solid #64748b",
                background: tampilkanKunci ? "#15803d" : "transparent",
                color: "#f8fafc",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {tampilkanKunci ? "Sembunyikan Kunci" : "Tampilkan Kunci"}
            </button>
          </div>

          {soalAktif ? (
            <>
              <h2 style={{ margin: 0, fontSize: 28, lineHeight: 1.35 }}>
                {soalAktif.pertanyaan}
              </h2>

              {paket.jenis === "Pilihan Ganda" &&
                Array.isArray(soalAktif.opsi) &&
                soalAktif.opsi.length > 0 && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(240px, 1fr))",
                      gap: 14,
                    }}
                  >
                    {soalAktif.opsi.map((opsi, i) => {
                      const isKunci = tampilkanKunci && i === soalAktif.jawaban;
                      return (
                        <div
                          key={`${soalAktif.id}-${i}`}
                          style={{
                            padding: 18,
                            borderRadius: 14,
                            background: isKunci ? "#14532d" : "#0f172a",
                            border: isKunci
                              ? "2px solid #22c55e"
                              : "1px solid #334155",
                            fontSize: 18,
                            fontWeight: 600,
                          }}
                        >
                          <span style={{ color: "#38bdf8", marginRight: 8 }}>
                            {String.fromCharCode(65 + i)}.
                          </span>
                          {opsi}
                        </div>
                      );
                    })}
                  </div>
                )}
            </>
          ) : (
            <div style={{ color: "#94a3b8", fontSize: 16 }}>
              Belum ada soal pada paket ini.
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: 8,
            }}
          >
            <button
              type="button"
              disabled={idxSoal <= 0}
              onClick={() => {
                setTampilkanKunci(false);
                setIdxSoal((i) => Math.max(0, i - 1));
              }}
              style={{
                padding: "12px 18px",
                borderRadius: 12,
                border: "1px solid #475569",
                background: "#0f172a",
                color: "#f8fafc",
                fontWeight: 600,
                cursor: idxSoal <= 0 ? "not-allowed" : "pointer",
              }}
            >
              Soal Sebelumnya
            </button>

            <button
              type="button"
              disabled={idxSoal >= soalList.length - 1}
              onClick={() => {
                setTampilkanKunci(false);
                setIdxSoal((i) => Math.min(soalList.length - 1, i + 1));
              }}
              style={{
                padding: "12px 20px",
                borderRadius: 12,
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                fontWeight: 700,
                cursor:
                  idxSoal >= soalList.length - 1 ? "not-allowed" : "pointer",
              }}
            >
              Soal Berikutnya
            </button>
          </div>
        </section>

        {/* Panel QR Join & Papan Skor */}
        <aside style={{ display: "grid", gap: 18 }}>
          <div
            style={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: 20,
              padding: 20,
              textAlign: "center",
              display: "grid",
              gap: 10,
              justifyItems: "center",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: "#94a3b8" }}>
              SCAN UNTUK JOIN DI HP
            </div>
            <img
              src={qrSrc}
              alt={`QR Room ${room}`}
              width={180}
              height={180}
              style={{ borderRadius: 12, background: "#ffffff", padding: 8 }}
            />
            <div
              style={{
                fontSize: 11,
                color: "#cbd5e1",
                wordBreak: "break-all",
              }}
            >
              {joinUrl}
            </div>
          </div>

          <div
            style={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: 20,
              padding: 20,
              display: "grid",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16 }}>Papan Skor / Peserta</h3>
              <button
                type="button"
                onClick={refreshLeaderboard}
                style={{
                  padding: "5px 10px",
                  borderRadius: 8,
                  border: "1px solid #475569",
                  background: "transparent",
                  color: "#e2e8f0",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Refresh
              </button>
            </div>

            {leaderboard.length === 0 ? (
              <div style={{ fontSize: 13, color: "#94a3b8" }}>
                Belum ada siswa yang menyelesaikan kuis di room ini.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {leaderboard.map((row, i) => (
                  <div
                    key={row.id || `${row.nama}-${i}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "#0f172a",
                      border: "1px solid #334155",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        #{i + 1} {row.nama || row.judul || "Peserta"}
                      </div>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>
                        {row.jenis || row.status || "Selesai"}
                      </div>
                    </div>
                    <div
                      style={{
                        fontWeight: 800,
                        color: "#38bdf8",
                        fontSize: 16,
                      }}
                    >
                      {row.skor ?? row.rata_rata_skor ?? "-"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
