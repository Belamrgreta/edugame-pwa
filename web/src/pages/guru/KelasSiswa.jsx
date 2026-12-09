import { useState, useEffect, useRef } from "react";

const STORAGE_KEY = "dolan_kelas_siswa_v1";
const TIM_LIST = ["Komering", "Ogan", "Lematang", "Musi"];

const DATA_AWAL_KELAS = [
  {
    id: "kls-xi-ipa-2",
    nama: "XI IPA 2",
    mapel: "Matematika",
    kode: "KLS-7Q2",
    totalSiswa: 0,
    siswa: [],
  },
  {
    id: "kls-x-ipa-1",
    nama: "X IPA 1",
    mapel: "Matematika",
    kode: "KLS-4M8",
    totalSiswa: 0,
    siswa: [],
  },
  {
    id: "kls-xi-ipa-1",
    nama: "XI IPA 1",
    mapel: "Matematika",
    kode: "KLS-9T5",
    totalSiswa: 0,
    siswa: [],
  },
];

const KELAS_SISWA_CSS = `
  .ks-page {
    padding: 24px 28px;
    background: #f5f7fb;
    min-height: 100%;
    width: 100%;
    box-sizing: border-box;
    font-family: inherit;
  }

  .ks-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: 24px;
  }

  .ks-title {
    margin: 0 0 6px;
    font-size: 28px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-subtitle {
    margin: 0;
    font-size: 14px;
    color: #64748b;
  }

  .ks-toast {
    background: #eff6ff;
    color: #1d4ed8;
    border: 1px solid #bfdbfe;
    padding: 8px 14px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 500;
  }

  .ks-layout {
    display: grid;
    grid-template-columns: 270px minmax(0, 1fr);
    gap: 24px;
    align-items: start;
  }

  .ks-sidebar-panel {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .ks-panel-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .ks-panel-title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-class-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .ks-class-card {
    width: 100%;
    text-align: left;
    background: #ffffff;
    border: 1.5px solid #e2e8f0;
    border-radius: 14px;
    padding: 14px 16px;
    cursor: pointer;
    transition: all 0.15s ease;
    box-sizing: border-box;
  }

  .ks-class-card.is-active {
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.12);
  }

  .ks-class-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 6px;
  }

  .ks-class-name {
    font-size: 16px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-class-count {
    font-size: 13px;
    color: #64748b;
  }

  .ks-class-code {
    font-size: 13px;
    color: #64748b;
  }

  .ks-class-code strong {
    color: #1e293b;
  }

  .ks-detail-card {
    background: #ffffff;
    border-radius: 18px;
    padding: 24px;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
    border: 1px solid #eef2f6;
    box-sizing: border-box;
  }

  .ks-detail-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 22px;
  }

  .ks-detail-title {
    margin: 0 0 6px;
    font-size: 22px;
    font-weight: 700;
    color: #0f172a;
  }

  .ks-detail-meta {
    margin: 0;
    font-size: 13px;
    color: #64748b;
  }

  .ks-action-group {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .ks-btn-primary {
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    padding: 9px 14px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .ks-btn-primary:hover {
    background: #1d4ed8;
  }

  .ks-btn-outline {
    background: #ffffff;
    color: #334155;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 9px 14px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }

  .ks-btn-outline:hover {
    background: #f8fafc;
  }

  .ks-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .ks-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 640px;
  }

  .ks-table th {
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    color: #64748b;
    padding: 12px 14px;
    border-bottom: 1px solid #e2e8f0;
  }

  .ks-table td {
    padding: 14px;
    border-bottom: 1px solid #f1f5f9;
    font-size: 14px;
    vertical-align: middle;
  }

  .ks-nama-siswa {
    font-weight: 600;
    color: #0f172a;
  }

  .ks-muted {
    color: #64748b;
  }

  .ks-tim-badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
  }

  .tim-komering {
    background: #e0e7ff;
    color: #3730a3;
  }

  .tim-ogan {
    background: #ffedd5;
    color: #c2410c;
  }

  .tim-lematang {
    background: #d1fae5;
    color: #047857;
  }

  .tim-musi {
    background: #fce7f3;
    color: #be185d;
  }

  .ks-akun-aktif {
    color: #15803d;
    font-weight: 500;
    font-size: 13px;
  }

  .ks-akun-belum {
    color: #b45309;
    font-weight: 500;
    font-size: 13px;
  }

  .ks-aksi-cell {
    white-space: nowrap;
    text-align: right;
  }

  .ks-btn-mini {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    color: #334155;
    border-radius: 8px;
    padding: 5px 10px;
    font-size: 12px;
    cursor: pointer;
    margin-left: 6px;
  }

  .ks-btn-hapus {
    color: #dc2626;
    border-color: #fecaca;
  }

  .ks-empty {
    text-align: center;
    padding: 28px 16px !important;
    color: #64748b;
  }

  .ks-modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 1000;
  }

  .ks-modal {
    background: #ffffff;
    border-radius: 16px;
    padding: 24px;
    width: 100%;
    max-width: 440px;
    box-shadow: 0 20px 40px rgba(15, 23, 42, 0.18);
  }

  .ks-modal h3 {
    margin: 0 0 16px;
    font-size: 18px;
    color: #0f172a;
  }

  .ks-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
    flex: 1;
  }

  .ks-field label {
    font-size: 13px;
    font-weight: 600;
    color: #334155;
  }

  .ks-field input,
  .ks-field select {
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 9px 12px;
    font-size: 14px;
  }

  .ks-field-row {
    display: flex;
    gap: 12px;
  }

  .ks-modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 8px;
  }

  @media (max-width: 900px) {
    .ks-layout {
      grid-template-columns: 1fr;
    }
  }
`;

function buatKodeKelas() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let acak = "";
  for (let i = 0; i < 4; i++) {
    acak += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KLS-${acak}`;
}

function KelasSiswa() {
  const fileInputRef = useRef(null);

  const [daftarKelas, setDaftarKelas] = useState(() => {
    try {
      const tersimpan = localStorage.getItem(STORAGE_KEY);
      if (tersimpan) {
        const parsed = JSON.parse(tersimpan);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Gunakan data awal jika gagal membaca localStorage
    }
    return DATA_AWAL_KELAS;
  });

  const [kelasAktifId, setKelasAktifId] = useState(() => {
    return daftarKelas[0]?.id || "";
  });

  // Modal Kelas (+ Kelas / Edit Kelas)
  const [modalKelasTerbuka, setModalKelasTerbuka] = useState(false);
  const [modeEditKelas, setModeEditKelas] = useState(false);
  const [formNamaKelas, setFormNamaKelas] = useState("");
  const [formMapelKelas, setFormMapelKelas] = useState("Matematika");
  const [formKodeKelas, setFormKodeKelas] = useState("");

  // Modal Siswa (+ Tambah siswa / Edit siswa)
  const [modalSiswaTerbuka, setModalSiswaTerbuka] = useState(false);
  const [siswaDieditId, setSiswaDieditId] = useState(null);
  const [formNamaSiswa, setFormNamaSiswa] = useState("");
  const [formNisSiswa, setFormNisSiswa] = useState("");
  const [formTimSiswa, setFormTimSiswa] = useState("Komering");
  const [formAkunSiswa, setFormAkunSiswa] = useState("Aktif");

  const [pesanInfo, setPesanInfo] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(daftarKelas));
    } catch {
      // Abaikan error kuota penyimpanan
    }
  }, [daftarKelas]);

  const kelasAktif =
    daftarKelas.find((k) => k.id === kelasAktifId) || daftarKelas[0] || null;

  const tampilkanInfo = (teks) => {
    setPesanInfo(teks);
    setTimeout(() => {
      setPesanInfo((prev) => (prev === teks ? "" : prev));
    }, 3000);
  };

  // --- Handler Kelas ---
  const bukaModalTambahKelas = () => {
    setModeEditKelas(false);
    setFormNamaKelas("");
    setFormMapelKelas("Matematika");
    setFormKodeKelas(buatKodeKelas());
    setModalKelasTerbuka(true);
  };

  const bukaModalEditKelas = () => {
    if (!kelasAktif) return;
    setModeEditKelas(true);
    setFormNamaKelas(kelasAktif.nama);
    setFormMapelKelas(kelasAktif.mapel);
    setFormKodeKelas(kelasAktif.kode);
    setModalKelasTerbuka(true);
  };

  const handleSimpanKelas = (e) => {
    e.preventDefault();
    if (!formNamaKelas.trim()) return;

    if (modeEditKelas && kelasAktif) {
      setDaftarKelas((prev) =>
        prev.map((k) =>
          k.id === kelasAktif.id
            ? {
                ...k,
                nama: formNamaKelas.trim(),
                mapel: formMapelKelas.trim() || "Umum",
                kode: formKodeKelas.trim().toUpperCase() || k.kode,
              }
            : k,
        ),
      );
      tampilkanInfo(`Kelas "${formNamaKelas.trim()}" berhasil diperbarui.`);
    } else {
      const kelasBaru = {
        id: `kls-${Date.now()}`,
        nama: formNamaKelas.trim(),
        mapel: formMapelKelas.trim() || "Umum",
        kode: formKodeKelas.trim().toUpperCase() || buatKodeKelas(),
        totalSiswa: 0,
        siswa: [],
      };
      setDaftarKelas((prev) => [...prev, kelasBaru]);
      setKelasAktifId(kelasBaru.id);
      tampilkanInfo(`Kelas "${kelasBaru.nama}" berhasil ditambahkan.`);
    }

    setModalKelasTerbuka(false);
  };

  // --- Handler Siswa ---
  const bukaModalTambahSiswa = () => {
    setSiswaDieditId(null);
    setFormNamaSiswa("");
    setFormNisSiswa("");
    setFormTimSiswa(TIM_LIST[0]);
    setFormAkunSiswa("Aktif");
    setModalSiswaTerbuka(true);
  };

  const bukaModalEditSiswa = (item) => {
    setSiswaDieditId(item.id);
    setFormNamaSiswa(item.nama);
    setFormNisSiswa(item.nis);
    setFormTimSiswa(item.tim);
    setFormAkunSiswa(item.akun);
    setModalSiswaTerbuka(true);
  };

  const handleSimpanSiswa = (e) => {
    e.preventDefault();
    if (!kelasAktif || !formNamaSiswa.trim() || !formNisSiswa.trim()) return;

    setDaftarKelas((prev) =>
      prev.map((k) => {
        if (k.id !== kelasAktif.id) return k;

        if (siswaDieditId !== null) {
          const daftarBaru = k.siswa.map((s) =>
            s.id === siswaDieditId
              ? {
                  ...s,
                  nama: formNamaSiswa.trim(),
                  nis: formNisSiswa.trim(),
                  tim: formTimSiswa,
                  akun: formAkunSiswa,
                }
              : s,
          );
          return { ...k, siswa: daftarBaru };
        }

        const siswaBaru = {
          id: Date.now(),
          nama: formNamaSiswa.trim(),
          nis: formNisSiswa.trim(),
          tim: formTimSiswa,
          akun: formAkunSiswa,
        };
        const siswaUpdated = [...k.siswa, siswaBaru];
        return {
          ...k,
          siswa: siswaUpdated,
          totalSiswa: siswaUpdated.length,
        };
      }),
    );

    setModalSiswaTerbuka(false);
    tampilkanInfo(
      siswaDieditId !== null
        ? "Data siswa berhasil diperbarui."
        : "Siswa baru berhasil ditambahkan ke kelas.",
    );
  };

  const handleHapusSiswa = (siswaId) => {
    if (!kelasAktif) return;
    setDaftarKelas((prev) =>
      prev.map((k) => {
        if (k.id !== kelasAktif.id) return k;
        const tersisa = k.siswa.filter((s) => s.id !== siswaId);
        return {
          ...k,
          siswa: tersisa,
          totalSiswa: tersisa.length,
        };
      }),
    );
    tampilkanInfo("Data siswa dihapus.");
  };

  // --- Bagi Tim Acak ---
  const handleBagiTimAcak = () => {
    if (!kelasAktif || kelasAktif.siswa.length === 0) return;

    setDaftarKelas((prev) =>
      prev.map((k) => {
        if (k.id !== kelasAktif.id) return k;
        const diacak = k.siswa.map((s, idx) => ({
          ...s,
          tim: TIM_LIST[
            (idx + Math.floor(Math.random() * TIM_LIST.length)) %
              TIM_LIST.length
          ],
        }));
        return { ...k, siswa: diacak };
      }),
    );
    tampilkanInfo(
      "Tim default siswa berhasil dibagi acak (Komering, Ogan, Lematang, Musi).",
    );
  };

  // --- Impor CSV (format: Nama,NIS,Tim,Akun) ---
  const handleFileCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file || !kelasAktif) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const teks = String(event.target?.result || "");
      const baris = teks
        .split(/\r?\n/)
        .map((b) => b.trim())
        .filter(Boolean);

      const hasilImpor = [];
      baris.forEach((line, idx) => {
        const kolom = line.split(",").map((c) => c.trim());
        if (idx === 0 && kolom[0]?.toLowerCase() === "nama") return;
        if (kolom.length >= 2 && kolom[0] && kolom[1]) {
          const timValid = TIM_LIST.includes(kolom[2])
            ? kolom[2]
            : TIM_LIST[idx % TIM_LIST.length];
          const akunValid =
            kolom[3] === "Belum login" ? "Belum login" : "Aktif";
          hasilImpor.push({
            id: Date.now() + idx,
            nama: kolom[0],
            nis: kolom[1],
            tim: timValid,
            akun: akunValid,
          });
        }
      });

      if (hasilImpor.length > 0) {
        setDaftarKelas((prev) =>
          prev.map((k) => {
            if (k.id !== kelasAktif.id) return k;
            const gabungan = [...k.siswa, ...hasilImpor];
            return {
              ...k,
              siswa: gabungan,
              totalSiswa: gabungan.length,
            };
          }),
        );
        tampilkanInfo(`${hasilImpor.length} siswa berhasil diimpor dari CSV.`);
      } else {
        tampilkanInfo(
          "Format CSV tidak terbaca. Gunakan format: Nama,NIS,Tim,Akun",
        );
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const jumlahTampil = kelasAktif?.siswa.length || 0;
  const jumlahTotal = kelasAktif
    ? Math.max(kelasAktif.totalSiswa ?? jumlahTampil, jumlahTampil)
    : 0;

  return (
    <section className="ks-page">
      <style>{KELAS_SISWA_CSS}</style>

      <div className="ks-header">
        <div>
          <h1 className="ks-title">Kelas &amp; siswa</h1>
          <p className="ks-subtitle">
            Siswa bergabung ke kelas dengan kode kelas. Tim default dipakai
            otomatis di Rebut Sawah.
          </p>
        </div>
        {pesanInfo && <div className="ks-toast">{pesanInfo}</div>}
      </div>

      <div className="ks-layout">
        {/* Panel Kiri: Kelas saya */}
        <aside className="ks-sidebar-panel">
          <div className="ks-panel-top">
            <h2 className="ks-panel-title">Kelas saya</h2>
            <button
              type="button"
              className="ks-btn-primary"
              onClick={bukaModalTambahKelas}
            >
              + Kelas
            </button>
          </div>

          <div className="ks-class-list">
            {daftarKelas.map((kls) => {
              const aktif = kelasAktif?.id === kls.id;
              const jmlSiswa = Math.max(
                kls.totalSiswa ?? kls.siswa.length,
                kls.siswa.length,
              );
              return (
                <button
                  key={kls.id}
                  type="button"
                  onClick={() => setKelasAktifId(kls.id)}
                  className={`ks-class-card ${aktif ? "is-active" : ""}`}
                >
                  <div className="ks-class-row">
                    <span className="ks-class-name">{kls.nama}</span>
                    <span className="ks-class-count">{jmlSiswa} siswa</span>
                  </div>
                  <div className="ks-class-code">
                    Kode bergabung: <strong>{kls.kode}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Panel Kanan: Detail Kelas & Tabel Siswa */}
        {kelasAktif && (
          <div className="ks-detail-card">
            <div className="ks-detail-top">
              <div>
                <h2 className="ks-detail-title">{kelasAktif.nama}</h2>
                <p className="ks-detail-meta">
                  {kelasAktif.mapel} · {jumlahTotal} siswa · kode bergabung{" "}
                  <strong>{kelasAktif.kode}</strong> (ditampilkan {jumlahTampil}{" "}
                  siswa)
                </p>
              </div>

              <div className="ks-action-group">
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={bukaModalEditKelas}
                >
                  Edit kelas
                </button>
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Impor CSV
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  style={{ display: "none" }}
                  onChange={handleFileCsv}
                />
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={handleBagiTimAcak}
                >
                  Bagi tim acak
                </button>
                <button
                  type="button"
                  className="ks-btn-primary"
                  onClick={bukaModalTambahSiswa}
                >
                  + Tambah siswa
                </button>
              </div>
            </div>

            <div className="ks-table-wrap">
              <table className="ks-table">
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Nama</th>
                    <th>NIS</th>
                    <th>Tim default</th>
                    <th>Akun</th>
                    <th className="ks-col-aksi"></th>
                  </tr>
                </thead>
                <tbody>
                  {kelasAktif.siswa.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="ks-empty">
                        Belum ada data siswa di kelas ini. Klik{" "}
                        <strong>+ Tambah siswa</strong> atau{" "}
                        <strong>Impor CSV</strong>.
                      </td>
                    </tr>
                  ) : (
                    kelasAktif.siswa.map((item, index) => (
                      <tr key={item.id}>
                        <td className="ks-muted">{index + 1}</td>
                        <td className="ks-nama-siswa">{item.nama}</td>
                        <td className="ks-muted">{item.nis}</td>
                        <td>
                          <span
                            className={`ks-tim-badge tim-${item.tim.toLowerCase()}`}
                          >
                            {item.tim}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              item.akun === "Aktif"
                                ? "ks-akun-aktif"
                                : "ks-akun-belum"
                            }
                          >
                            {item.akun}
                          </span>
                        </td>
                        <td className="ks-aksi-cell">
                          <button
                            type="button"
                            className="ks-btn-mini"
                            onClick={() => bukaModalEditSiswa(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ks-btn-mini ks-btn-hapus"
                            onClick={() => handleHapusSiswa(item.id)}
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Kelas */}
      {modalKelasTerbuka && (
        <div className="ks-modal-backdrop">
          <div className="ks-modal">
            <h3>{modeEditKelas ? "Edit kelas" : "Tambah kelas baru"}</h3>
            <form onSubmit={handleSimpanKelas}>
              <div className="ks-field">
                <label>Nama Kelas</label>
                <input
                  type="text"
                  value={formNamaKelas}
                  onChange={(e) => setFormNamaKelas(e.target.value)}
                  placeholder="Contoh: XI IPA 3"
                  required
                />
              </div>
              <div className="ks-field">
                <label>Mata Pelajaran</label>
                <input
                  type="text"
                  value={formMapelKelas}
                  onChange={(e) => setFormMapelKelas(e.target.value)}
                  placeholder="Contoh: Matematika"
                />
              </div>
              <div className="ks-field">
                <label>Kode Bergabung</label>
                <input
                  type="text"
                  value={formKodeKelas}
                  onChange={(e) => setFormKodeKelas(e.target.value)}
                  placeholder="KLS-7Q2"
                />
              </div>
              <div className="ks-modal-actions">
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={() => setModalKelasTerbuka(false)}
                >
                  Batal
                </button>
                <button type="submit" className="ks-btn-primary">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Siswa */}
      {modalSiswaTerbuka && (
        <div className="ks-modal-backdrop">
          <div className="ks-modal">
            <h3>
              {siswaDieditId !== null ? "Edit data siswa" : "Tambah siswa"}
            </h3>
            <form onSubmit={handleSimpanSiswa}>
              <div className="ks-field">
                <label>Nama Lengkap</label>
                <input
                  type="text"
                  value={formNamaSiswa}
                  onChange={(e) => setFormNamaSiswa(e.target.value)}
                  placeholder="Masukkan nama siswa"
                  required
                />
              </div>
              <div className="ks-field">
                <label>NIS</label>
                <input
                  type="text"
                  value={formNisSiswa}
                  onChange={(e) => setFormNisSiswa(e.target.value)}
                  placeholder="Contoh: 20261048"
                  required
                />
              </div>
              <div className="ks-field-row">
                <div className="ks-field">
                  <label>Tim default</label>
                  <select
                    value={formTimSiswa}
                    onChange={(e) => setFormTimSiswa(e.target.value)}
                  >
                    {TIM_LIST.map((tim) => (
                      <option key={tim} value={tim}>
                        {tim}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ks-field">
                  <label>Status Akun</label>
                  <select
                    value={formAkunSiswa}
                    onChange={(e) => setFormAkunSiswa(e.target.value)}
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Belum login">Belum login</option>
                  </select>
                </div>
              </div>
              <div className="ks-modal-actions">
                <button
                  type="button"
                  className="ks-btn-outline"
                  onClick={() => setModalSiswaTerbuka(false)}
                >
                  Batal
                </button>
                <button type="submit" className="ks-btn-primary">
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default KelasSiswa;
