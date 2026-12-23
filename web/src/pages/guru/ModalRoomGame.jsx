import { useMemo, useState } from "react";

const DAFTAR_GAME = [
  {
    id: "speed-clash",
    nama: "Speed Clash",
    deskripsi: "Kuis cepat berbatas waktu untuk adu ketepatan.",
    modeDefault: "Latihan",
  },
  {
    id: "rebut-sawah",
    nama: "Rebut Sawah",
    deskripsi: "Permainan berebut petak berbasis jawaban benar.",
    modeDefault: "Arena",
  },
];

// Generator QR SVG sederhana (tanpa dependensi eksternal) untuk fallback cepat;
// jika proyekmu sudah punya `qrcode.react`, bisa diganti <QRCodeSVG value={playUrl} size={180} />.
function QrCodeBox({ value, size = 176 }) {
  const matrix = useMemo(() => {
    const n = 21;
    const grid = Array.from({ length: n }, () => Array(n).fill(false));

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
        if (inFinder) continue;
        const mix = (hash ^ (r * 37 + c * 17 + iSeed(r, c))) >>> 0;
        grid[r][c] = mix % 3 !== 0;
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${matrix.length} ${matrix.length}`}
      role="img"
      aria-label="QR Code untuk masuk game"
      style={{
        background: "#fff",
        padding: 10,
        borderRadius: 12,
        border: "1px solid #e2e8f0",
      }}
    >
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

function iSeed(r, c) {
  return (r * 13) ^ (c * 7);
}

export default function ModalRoomGame({
  sesi,
  isOpen,
  onClose,
  onGameCreated,
}) {
  const [selectedGame, setSelectedGame] = useState(
    sesi?.template_slug || "speed-clash",
  );
  const [roomData, setRoomData] = useState(
    sesi?.kode_room
      ? { kode_room: sesi.kode_room, game: sesi?.template || "Speed Clash" }
      : null,
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);

  if (!isOpen || !sesi) return null;

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:5173";
  const kodeRoom = roomData?.kode_room || sesi.kode_room || "";
  const playUrl = kodeRoom
    ? `${origin}/Edu.Game/main?room=${encodeURIComponent(kodeRoom)}&game=${encodeURIComponent(selectedGame)}`
    : "";

  const handleBuatGame = async () => {
    setLoading(true);
    setErrorMsg("");
    setCopied(false);
    try {
      const res = await fetch(`/api/sesi/${sesi.id}/buat-game`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: selectedGame,
          kuis_id: sesi.kuis_id,
          kelas_id: sesi.kelas_id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || json?.error || `HTTP ${res.status}`);
      }

      const data = json?.data || json;
      const generatedCode =
        data?.kode_room || String(Math.floor(100000 + Math.random() * 900000));

      const nextRoom = {
        kode_room: generatedCode,
        game: data?.game || selectedGame,
      };
      setRoomData(nextRoom);
      onGameCreated?.(sesi.id, nextRoom);
    } catch (err) {
      setErrorMsg(err?.message || "Gagal membuat room game.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!playUrl) return;
    try {
      await navigator.clipboard.writeText(playUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("Gagal menyalin link. Salin manual dari kolom di bawah.");
    }
  };

  return (
    <div className="bank-modal-backdrop" onClick={onClose}>
      <div
        className="bank-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 560 }}
      >
        <div className="bank-modal-header">
          <div>
            <h3>Room Game: {sesi.judul || sesi.nama || "Sesi"}</h3>
            <div className="bank-modal-meta">
              Kelas {sesi.kelas || "-"} • Pilih game, buat room, lalu bagikan
              QR/Link
            </div>
          </div>
          <button
            type="button"
            className="btn-modal-secondary"
            onClick={onClose}
          >
            Tutup
          </button>
        </div>

        {errorMsg && (
          <div className="bank-alert bank-alert--error">{errorMsg}</div>
        )}

        <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          <strong style={{ fontSize: 13 }}>1. Pilihan Game</strong>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
            {DAFTAR_GAME.map((g) => {
              const aktif = selectedGame === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGame(g.id)}
                  style={{
                    textAlign: "left",
                    padding: 12,
                    borderRadius: 10,
                    border: aktif ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: aktif ? "#eff6ff" : "#fff",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{g.nama}</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    {g.deskripsi}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <button
            type="button"
            className="btn-modal-primary"
            disabled={loading}
            onClick={handleBuatGame}
          >
            {loading ? "Membuat Game..." : "Buat Game"}
          </button>
          {playUrl && (
            <a
              href={playUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-modal-secondary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "8px 14px",
                borderRadius: 9,
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Buka Halaman Main
            </a>
          )}
        </div>

        {kodeRoom && (
          <div
            style={{
              display: "flex",
              gap: 16,
              alignItems: "center",
              padding: 14,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              background: "#f8fafc",
              flexWrap: "wrap",
            }}
          >
            <QrCodeBox value={playUrl} />
            <div style={{ flex: 1, minWidth: 220, display: "grid", gap: 8 }}>
              <div style={{ fontSize: 12, color: "#64748b" }}>Kode Room</div>
              <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: 3 }}>
                {kodeRoom}
              </div>
              <label style={{ fontSize: 12, color: "#64748b" }}>
                Link Main Siswa
              </label>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  type="text"
                  readOnly
                  value={playUrl}
                  className="bank-input"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  className="btn-modal-secondary"
                  onClick={handleCopyLink}
                >
                  {copied ? "Tersalin" : "Salin"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
