import { useEffect, useMemo, useState } from "react";
import * as apiModule from "../../services/api";

const SESI_STORAGE_KEY = apiModule.STORAGE_KEYS?.sesi || "dolan_sesi_game_v1";
const KELAS_STORAGE_KEY =
  apiModule.STORAGE_KEYS?.kelas || "dolan_kelas_siswa_v1";

const BANK_SOAL_KEYS = [
  "dolan_bank_soal_v1",
  "edugame_bank_soal_v1",
  "edugame_kuis_v1",
  "bank_soal_v1",
];

const DEFAULT_BANK_KUIS = {
  "Pilihan Ganda": [
    {
      id: "pg-1",
      judul: "PG Matematika Dasar — Pecahan & Rasio",
      jumlahSoal: 15,
    },
    {
      id: "pg-2",
      judul: "PG IPA Kelas 7 — Klasifikasi Makhluk Hidup",
      jumlahSoal: 20,
    },
    { id: "pg-3", judul: "PG Kuis Kosong (Uji E3)", jumlahSoal: 0 },
  ],
  Essay: [
    {
      id: "es-1",
      judul: "Essay IPA — Studi Kasus Pencemaran Air",
      jumlahSoal: 5,
    },
    {
      id: "es-2",
      judul: "Essay Bahasa Indonesia — Analisis Teks",
      jumlahSoal: 4,
    },
  ],
};

const TEMPLATE_OPTIONS = [
  { value: "Speed Clash", badgeBg: "#fef3c7", badgeColor: "#92400e" },
  { value: "Rebut Sawah", badgeBg: "#dcfce7", badgeColor: "#166534" },
  { value: "Kuis Kilat", badgeBg: "#e0e7ff", badgeColor: "#3730a3" },
];

const STATUS_STYLE = {
  Berlangsung: { bg: "#dcfce7", color: "#15803d" },
  Terjadwal: { bg: "#dbeafe", color: "#1d4ed8" },
  Selesai: { bg: "#e2e8f0", color: "#334155" },
  Draf: { bg: "#ffedd5", color: "#c2410c" },
};

const inputStyle = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "9px 12px",
  borderRadius: "8px",
  border: "1px solid #cbd5e1",
  fontSize: "13px",
  background: "#ffffff",
  color: "#0f172a",
};

function buatKodeRoom6Digit(existingCodes = new Set()) {
  let kode = "";
  let guard = 0;
  do {
    kode = String(Math.floor(100000 + Math.random() * 900000));
    guard += 1;
  } while (existingCodes.has(kode) && guard < 50);
  return kode;
}

function bacaKuisDariStorage() {
  const hasil = {
    "Pilihan Ganda": [...DEFAULT_BANK_KUIS["Pilihan Ganda"]],
    Essay: [...DEFAULT_BANK_KUIS.Essay],
  };

  for (const key of BANK_SOAL_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.items)
          ? parsed.items
          : [];

      items.forEach((item, idx) => {
        const tipeRaw = String(
          item?.tipe || item?.jenis || item?.jenisSoal || "",
        ).toLowerCase();
        const kategori =
          tipeRaw.includes("essay") || tipeRaw.includes("esai")
            ? "Essay"
            : "Pilihan Ganda";
        const judul = String(
          item?.judul || item?.nama || item?.paket || "",
        ).trim();
        if (!judul) return;

        const id = String(item?.id || `${key}-${idx}`);
        const jumlahSoal = Number(
          item?.jumlahSoal ??
            item?.jumlah_soal ??
            (Array.isArray(item?.soal) ? item.soal.length : 0),
        );

        const existingIdx = hasil[kategori].findIndex((q) => q.judul === judul);
        const entry = {
          id,
          judul,
          jumlahSoal: Number.isFinite(jumlahSoal) ? jumlahSoal : 0,
        };
        if (existingIdx >= 0) {
          hasil[kategori][existingIdx] = entry;
        } else {
          hasil[kategori].push(entry);
        }
      });
    } catch {
      // Abaikan format storage tidak valid
    }
  }
  return hasil;
}

function bacaKelasDariStorage() {
  try {
    const raw = localStorage.getItem(KELAS_STORAGE_KEY);
    if (!raw) return ["Kelas 7B", "XI IPA 1", "XI IPA 2"];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return ["Kelas 7B", "XI IPA 1", "XI IPA 2"];
    }
    const names = parsed
      .map((k) => String(k?.nama ?? k?.nama_kelas ?? "").trim())
      .filter(Boolean);
    return names.length > 0 ? names : ["Kelas 7B"];
  } catch {
    return ["Kelas 7B"];
  }
}

function buildLinkJoin(kuisId, jenis, kodeRoom) {
  const basePath = `${window.location.origin}/Edu.Game/main`;
  const params = new URLSearchParams({
    jenis: jenis === "Essay" ? "essay" : "pg",
    kuis: kuisId,
    room: kodeRoom,
  });
  return `${basePath}?${params.toString()}`;
}

function buildQrMatrix(value) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));
  const drawFinder = (r0, c0) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[r0 + r][c0 + c] = border || center;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8);
      if (inFinder) continue;
      const seed = (hash ^ (r * 73856093) ^ (c * 19349663)) >>> 0;
      matrix[r][c] = seed % 2 === 0;
    }
  }
  return matrix;
}

function QrMatrix({ value }) {
  const cells = useMemo(() => buildQrMatrix(value), [value]);
  return (
    <svg
      viewBox="0 0 21 21"
      width="156"
      height="156"
      style={{
        background: "#ffffff",
        padding: 8,
        borderRadius: 10,
        border: "1px solid #cbd5e1",
        display: "block",
      }}
      aria-label={`QR Code ${value}`}
    >
      {cells.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width="1"
              height="1"
              fill="#0f172a"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

const INITIAL_SESI = [
  {
    id: 1,
    judul: "Latihan Pecahan 7B",
    jenisSoal: "Pilihan Ganda",
    kuisId: "pg-1",
    paket: "PG Matematika Dasar — Pecahan & Rasio",
    jumlahSoal: 10,
    maxSoalKuis: 15,
    mode: "Latihan",
    template: "Speed Clash",
    kelas: "Kelas 7B",
    jadwal: "Kamis 08.00",
    status: "Terjadwal",
    kodeRoom: "482910",
  },
  {
    id: 2,
    judul: "Draf Essay IPA",
    jenisSoal: "Essay",
    kuisId: "es-1",
    paket: "Essay IPA — Studi Kasus Pencemaran Air",
    jumlahSoal: 3,
    maxSoalKuis: 5,
    mode: "Arena",
    template: "Rebut Sawah",
    kelas: "Kelas 7B",
    jadwal: "Jumat 09.30",
    status: "Draf",
    kodeRoom: "719402",
  },
];

export default function SesiGame() {
  const bankKuis = useMemo(() => bacaKuisDariStorage(), []);
  const kelasOptions = useMemo(() => bacaKelasDariStorage(), []);

  const [sesiList, setSesiList] = useState(() => {
    try {
      const saved = localStorage.getItem(SESI_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Abaikan error parse
    }
    return INITIAL_SESI;
  });

  const [activeJenis, setActiveJenis] = useState("Pilihan Ganda");
  const [activeStatusTab, setActiveStatusTab] = useState("Semua");
  const [toast, setToast] = useState("");
  const [sesiBaruLink, setSesiBaruLink] = useState(null);

  const [selectedKuisByJenis, setSelectedKuisByJenis] = useState({
    "Pilihan Ganda": bankKuis["Pilihan Ganda"][0]?.id || "",
    Essay: bankKuis.Essay[0]?.id || "",
  });

  // Form Buat / Edit Sesi
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [judul, setJudul] = useState("");
  const [jenisSoal, setJenisSoal] = useState("Pilihan Ganda");
  const [kuisId, setKuisId] = useState("");
  const [jumlahSoal, setJumlahSoal] = useState("5");
  const [mode, setMode] = useState("Latihan");
  const [template, setTemplate] = useState("Speed Clash");
  const [kelas, setKelas] = useState("");
  const [jadwal, setJadwal] = useState("");
  const [status, setStatus] = useState("Terjadwal");

  // Modal QR
  const [qrSesi, setQrSesi] = useState(null);

  useEffect(() => {
    try {
      if (typeof apiModule.tulisLocalStorage === "function") {
        apiModule.tulisLocalStorage(SESI_STORAGE_KEY, sesiList);
      } else {
        localStorage.setItem(SESI_STORAGE_KEY, JSON.stringify(sesiList));
      }
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }, [sesiList]);

  const sesiByJenis = useMemo(
    () =>
      sesiList.filter((s) => (s.jenisSoal || "Pilihan Ganda") === activeJenis),
    [sesiList, activeJenis],
  );

  const counts = useMemo(
    () => ({
      Semua: sesiByJenis.length,
      Berlangsung: sesiByJenis.filter((s) => s.status === "Berlangsung").length,
      Terjadwal: sesiByJenis.filter((s) => s.status === "Terjadwal").length,
      Selesai: sesiByJenis.filter((s) => s.status === "Selesai").length,
      Draf: sesiByJenis.filter((s) => s.status === "Draf").length,
    }),
    [sesiByJenis],
  );

  const filteredSesi = useMemo(() => {
    if (activeStatusTab === "Semua") return sesiByJenis;
    return sesiByJenis.filter((s) => s.status === activeStatusTab);
  }, [sesiByJenis, activeStatusTab]);

  const kuisAktifPanel = useMemo(() => {
    const list = bankKuis[activeJenis] || [];
    return (
      list.find((q) => q.id === selectedKuisByJenis[activeJenis]) || list[0]
    );
  }, [bankKuis, activeJenis, selectedKuisByJenis]);

  const linkPanelAktif = kuisAktifPanel
    ? buildLinkJoin(kuisAktifPanel.id, activeJenis, "000000")
    : "";

  const salinTeks = async (teks, label = "Link join") => {
    try {
      await navigator.clipboard.writeText(teks);
      setToast(`${label} berhasil disalin.`);
    } catch {
      setToast(`Gagal menyalin ${label.toLowerCase()}.`);
    }
  };

  const bukaFormBaru = () => {
    const list = bankKuis[activeJenis] || [];
    const firstKuis = list.find((q) => q.jumlahSoal > 0) || list[0];
    setEditingId(null);
    setJudul("");
    setJenisSoal(activeJenis);
    setKuisId(firstKuis?.id || "");
    setJumlahSoal(String(Math.min(5, firstKuis?.jumlahSoal || 1)));
    setMode("Latihan");
    setTemplate("Speed Clash");
    setKelas(kelasOptions[0] || "");
    setJadwal("");
    setStatus("Terjadwal");
    setFormError("");
    setFormOpen(true);
  };

  const bukaFormEdit = (item) => {
    if (item.status === "Berlangsung") {
      setToast("Sesi yang sedang berlangsung tidak bisa diedit.");
      return;
    }
    setEditingId(item.id);
    setJudul(item.judul);
    setJenisSoal(item.jenisSoal || "Pilihan Ganda");
    setKuisId(item.kuisId || "");
    setJumlahSoal(String(item.jumlahSoal || 1));
    setMode(item.mode || "Latihan");
    setTemplate(item.template || "Speed Clash");
    setKelas(item.kelas || "");
    setJadwal(item.jadwal || "");
    setStatus(item.status || "Terjadwal");
    setFormError("");
    setFormOpen(true);
  };

  const handleSimpanSesi = (e) => {
    e.preventDefault();
    const list = bankKuis[jenisSoal] || [];
    const kuisDipilih = list.find((q) => q.id === kuisId);

    // E2: Wajib pilih kuis dan kelas
    if (!kuisDipilih || !kelas.trim()) {
      setFormError("Wajib memilih kuis dan kelas terlebih dahulu.");
      return;
    }

    // E3: Kuis belum punya soal
    if ((kuisDipilih.jumlahSoal ?? 0) <= 0) {
      setFormError("Kuis belum punya soal");
      return;
    }

    const jml = Number(jumlahSoal);
    // E6: Jumlah soal tidak boleh melebihi jumlah soal di kuis
    if (!Number.isFinite(jml) || jml <= 0) {
      setFormError("Jumlah soal minimal 1.");
      return;
    }
    if (jml > kuisDipilih.jumlahSoal) {
      setFormError(
        `Jumlah soal melebihi kuis (maksimal ${kuisDipilih.jumlahSoal} soal).`,
      );
      return;
    }

    const judulFinal = judul.trim() || kuisDipilih.judul;

    if (editingId !== null) {
      // E7: Edit sesi yang belum dimulai
      setSesiList((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                judul: judulFinal,
                jenisSoal,
                kuisId: kuisDipilih.id,
                paket: kuisDipilih.judul,
                jumlahSoal: jml,
                maxSoalKuis: kuisDipilih.jumlahSoal,
                mode,
                template,
                kelas: kelas.trim(),
                jadwal: jadwal.trim() || "-",
                status,
              }
            : s,
        ),
      );
      setToast(`Perubahan sesi "${judulFinal}" tersimpan.`);
      setFormOpen(false);
      return;
    }

    // E4 & E5: Kode room 6 digit angka unik
    const existingCodes = new Set(sesiList.map((s) => String(s.kodeRoom)));
    const kodeRoom = buatKodeRoom6Digit(existingCodes);

    const baru = {
      id: Date.now(),
      judul: judulFinal,
      jenisSoal,
      kuisId: kuisDipilih.id,
      paket: kuisDipilih.judul,
      jumlahSoal: jml,
      maxSoalKuis: kuisDipilih.jumlahSoal,
      mode,
      template,
      kelas: kelas.trim(),
      jadwal: jadwal.trim() || "-",
      status,
      kodeRoom,
    };

    const linkJoin = buildLinkJoin(kuisDipilih.id, jenisSoal, kodeRoom);

    setSesiList((prev) => [baru, ...prev]);
    setSelectedKuisByJenis((prev) => ({
      ...prev,
      [jenisSoal]: kuisDipilih.id,
    }));
    setActiveJenis(jenisSoal);
    setActiveStatusTab("Semua");
    setFormOpen(false);

    setSesiBaruLink({ ...baru, linkJoin });
    setQrSesi(baru);
    setToast(`Sesi "${judulFinal}" tersimpan. Kode room: ${kodeRoom}.`);
  };

  const handleToggleMulai = (item) => {
    const nextStatus =
      item.status === "Berlangsung" ? "Selesai" : "Berlangsung";
    setSesiList((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, status: nextStatus } : s)),
    );
    setToast(
      nextStatus === "Berlangsung"
        ? `Sesi "${item.judul}" dimulai.`
        : `Sesi "${item.judul}" diselesaikan.`,
    );
  };

  // E8: Konfirmasi hapus
  const handleHapus = (item) => {
    if (!window.confirm(`Hapus sesi "${item.judul}"?`)) return;
    setSesiList((prev) => prev.filter((s) => s.id !== item.id));
    if (sesiBaruLink?.id === item.id) setSesiBaruLink(null);
    if (qrSesi?.id === item.id) setQrSesi(null);
    setToast(`Sesi "${item.judul}" dihapus.`);
  };

  const kuisFormList = bankKuis[jenisSoal] || [];

  return (
    <section
      style={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        padding: 24,
        overflowX: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 18,
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 6px", fontSize: 26, color: "#0f172a" }}>
            Sesi game
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            Buat, lihat, ubah, dan hapus sesi dengan kode room 6 digit angka,
            QR, dan link join siswa.
          </p>
        </div>

        <button
          type="button"
          onClick={bukaFormBaru}
          style={{
            padding: "10px 16px",
            borderRadius: 10,
            border: "none",
            background: "#2563eb",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          + Buat sesi
        </button>
      </div>

      {/* Banner Link Join Langsung Setelah Buat Sesi */}
      {sesiBaruLink && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #86efac",
            borderRadius: 14,
            padding: "14px 16px",
            marginBottom: 16,
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: "#166534" }}>
              Sesi &quot;{sesiBaruLink.judul}&quot; · Kode Room:{" "}
              {sesiBaruLink.kodeRoom}
            </div>
            <input
              type="text"
              readOnly
              value={sesiBaruLink.linkJoin}
              style={{ ...inputStyle, marginTop: 6, fontSize: 12 }}
            />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => salinTeks(sesiBaruLink.linkJoin, "Link join")}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "none",
                background: "#16a34a",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Salin Link
            </button>
            <button
              type="button"
              onClick={() => setQrSesi(sesiBaruLink)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #86efac",
                background: "#ffffff",
                color: "#166534",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Lihat QR
            </button>
          </div>
        </div>
      )}

      {/* Tab Pilihan Ganda & Essay */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        {["Pilihan Ganda", "Essay"].map((jenis) => {
          const aktif = activeJenis === jenis;
          const totalJenis = sesiList.filter(
            (s) => (s.jenisSoal || "Pilihan Ganda") === jenis,
          ).length;
          return (
            <button
              key={jenis}
              type="button"
              onClick={() => {
                setActiveJenis(jenis);
                setActiveStatusTab("Semua");
              }}
              style={{
                padding: "14px 16px",
                borderRadius: 14,
                border: aktif ? "2px solid #2563eb" : "1px solid #cbd5e1",
                background: aktif ? "#eff6ff" : "#ffffff",
                color: aktif ? "#1d4ed8" : "#0f172a",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{jenis}</span>
              <span
                style={{
                  fontSize: 12,
                  padding: "3px 10px",
                  borderRadius: 999,
                  background: aktif ? "#2563eb" : "#f1f5f9",
                  color: aktif ? "#ffffff" : "#475569",
                }}
              >
                {totalJenis} sesi
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel Pilihan Kuis + QR + Link */}
      {kuisAktifPanel && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 16,
            padding: 18,
            marginBottom: 18,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 18,
            alignItems: "center",
          }}
        >
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a" }}>
              Pilihan Kuis — {activeJenis}
            </div>
            <select
              value={kuisAktifPanel.id}
              onChange={(e) =>
                setSelectedKuisByJenis((prev) => ({
                  ...prev,
                  [activeJenis]: e.target.value,
                }))
              }
              style={inputStyle}
            >
              {bankKuis[activeJenis].map((q) => (
                <option key={q.id} value={q.id}>
                  {q.judul} ({q.jumlahSoal} soal)
                </option>
              ))}
            </select>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="text"
                readOnly
                value={linkPanelAktif}
                style={{ ...inputStyle, flex: "1 1 220px", fontSize: 12 }}
              />
              <button
                type="button"
                onClick={() => salinTeks(linkPanelAktif, "Link kuis")}
                style={{
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: "#2563eb",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Salin Link
              </button>
              <a
                href={linkPanelAktif}
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontWeight: 600,
                  fontSize: 13,
                  textDecoration: "none",
                }}
              >
                Buka Link
              </a>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <QrMatrix value={linkPanelAktif} />
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            color: "#1e40af",
            fontSize: 13,
            marginBottom: 16,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast("")}
            style={{
              border: "none",
              background: "transparent",
              color: "#1e40af",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* E9: Filter Status */}
      <div
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}
      >
        {["Semua", "Berlangsung", "Terjadwal", "Selesai", "Draf"].map((tab) => {
          const active = activeStatusTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveStatusTab(tab)}
              style={{
                padding: "7px 14px",
                borderRadius: 999,
                border: active ? "1px solid #0f172a" : "1px solid #e2e8f0",
                background: active ? "#0f172a" : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {tab} ({counts[tab]})
            </button>
          );
        })}
      </div>

      {/* E1: Tabel Sesi */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 16,
          overflowX: "auto",
        }}
      >
        <table
          style={{ width: "100%", minWidth: 740, borderCollapse: "collapse" }}
        >
          <thead>
            <tr
              style={{
                borderBottom: "1px solid #e2e8f0",
                color: "#2563eb",
                fontSize: 13,
                textAlign: "left",
              }}
            >
              <th style={{ padding: "14px 18px" }}>Sesi &amp; Kuis</th>
              <th style={{ padding: "14px 12px" }}>Kode Room</th>
              <th style={{ padding: "14px 12px" }}>Kelas</th>
              <th style={{ padding: "14px 12px" }}>Mode &amp; Soal</th>
              <th style={{ padding: "14px 12px" }}>Status</th>
              <th style={{ padding: "14px 18px" }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredSesi.length === 0 ? (
              <tr>
                <td
                  colSpan="6"
                  style={{ padding: 28, textAlign: "center", color: "#64748b" }}
                >
                  Belum ada sesi pada filter ini.
                </td>
              </tr>
            ) : (
              filteredSesi.map((item) => {
                const tpl =
                  TEMPLATE_OPTIONS.find((t) => t.value === item.template) ||
                  TEMPLATE_OPTIONS[0];
                const st = STATUS_STYLE[item.status] || STATUS_STYLE.Draf;
                return (
                  <tr
                    key={item.id}
                    style={{ borderBottom: "1px solid #f1f5f9", fontSize: 13 }}
                  >
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>
                        {item.judul}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        {item.paket}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "14px 12px",
                        fontWeight: 700,
                        fontFamily: "monospace",
                      }}
                    >
                      {item.kodeRoom}
                    </td>
                    <td style={{ padding: "14px 12px" }}>{item.kelas}</td>
                    <td style={{ padding: "14px 12px" }}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          background: tpl.badgeBg,
                          color: tpl.badgeColor,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {item.mode} · {item.jumlahSoal} soal
                      </span>
                    </td>
                    <td style={{ padding: "14px 12px" }}>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          background: st.bg,
                          color: st.color,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td style={{ padding: "14px 18px" }}>
                      <div
                        style={{ display: "flex", gap: 6, flexWrap: "wrap" }}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleMulai(item)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 8,
                            border: "1px solid #bfdbfe",
                            background: "#eff6ff",
                            color: "#2563eb",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {item.status === "Berlangsung" ? "Selesai" : "Mulai"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrSesi(item)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 8,
                            border: "1px solid #c7d2fe",
                            background: "#eef2ff",
                            color: "#4338ca",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          QR &amp; Link
                        </button>
                        <button
                          type="button"
                          onClick={() => bukaFormEdit(item)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 8,
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            fontSize: 12,
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleHapus(item)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 8,
                            border: "1px solid #fecaca",
                            background: "#fff5f5",
                            color: "#e11d48",
                            fontSize: 12,
                            cursor: "pointer",
                          }}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Buat / Edit Sesi */}
      {formOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 50,
          }}
          onClick={() => setFormOpen(false)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 480,
              background: "#ffffff",
              borderRadius: 16,
              padding: 20,
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>
              {editingId !== null ? "Edit Sesi Game" : "Buat Sesi Game"}
            </h2>
            <form
              onSubmit={handleSimpanSesi}
              style={{ display: "grid", gap: 10 }}
            >
              <input
                placeholder="Nama sesi (opsional, default nama kuis)"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                style={inputStyle}
              />
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <select
                  value={jenisSoal}
                  onChange={(e) => {
                    const nextJenis = e.target.value;
                    setJenisSoal(nextJenis);
                    setKuisId(bankKuis[nextJenis]?.[0]?.id || "");
                  }}
                  style={inputStyle}
                >
                  <option value="Pilihan Ganda">Pilihan Ganda</option>
                  <option value="Essay">Essay</option>
                </select>
                <select
                  value={kuisId}
                  onChange={(e) => setKuisId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">-- Pilih Kuis --</option>
                  {kuisFormList.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.judul} ({q.jumlahSoal} soal)
                    </option>
                  ))}
                </select>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <select
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">-- Pilih Kelas --</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Jumlah soal sesi"
                  value={jumlahSoal}
                  onChange={(e) => setJumlahSoal(e.target.value)}
                  style={inputStyle}
                />
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  style={inputStyle}
                >
                  <option value="Latihan">Latihan</option>
                  <option value="Arena">Arena</option>
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  style={inputStyle}
                >
                  <option value="Terjadwal">Terjadwal</option>
                  <option value="Draf">Draf</option>
                </select>
              </div>
              {formError && (
                <div
                  style={{ color: "#dc2626", fontSize: 12, fontWeight: 600 }}
                >
                  {formError}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                  marginTop: 4,
                }}
              >
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#fff",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#2563eb",
                    color: "#fff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal QR & Link Join */}
      {qrSesi && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 50,
          }}
          onClick={() => setQrSesi(null)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 400,
              background: "#ffffff",
              borderRadius: 16,
              padding: 22,
              textAlign: "center",
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>{qrSesi.judul}</h2>
            <p style={{ margin: "0 0 12px", fontSize: 12, color: "#64748b" }}>
              Kode Room: <strong>{qrSesi.kodeRoom}</strong> · {qrSesi.kelas}
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginBottom: 12,
              }}
            >
              <QrMatrix
                value={buildLinkJoin(
                  qrSesi.kuisId,
                  qrSesi.jenisSoal,
                  qrSesi.kodeRoom,
                )}
              />
            </div>
            <input
              readOnly
              value={buildLinkJoin(
                qrSesi.kuisId,
                qrSesi.jenisSoal,
                qrSesi.kodeRoom,
              )}
              style={{ ...inputStyle, fontSize: 12, marginBottom: 12 }}
            />
            <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
              <button
                type="button"
                onClick={() =>
                  salinTeks(
                    buildLinkJoin(
                      qrSesi.kuisId,
                      qrSesi.jenisSoal,
                      qrSesi.kodeRoom,
                    ),
                    "Link join",
                  )
                }
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: "#2563eb",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Salin Link
              </button>
              <button
                type="button"
                onClick={() => setQrSesi(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
