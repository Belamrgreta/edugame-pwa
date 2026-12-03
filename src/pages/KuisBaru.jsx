<<<<<<< HEAD

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./KuisBaru.css";

function KuisBaru() {
  const navigate = useNavigate();

  const [namaKuis, setNamaKuis] = useState("");
  const [kategori, setKategori] = useState("Matematika");
  const [deskripsi, setDeskripsi] = useState("");
  const [durasi, setDurasi] = useState(30);

  const simpanKuis = (e) => {
    e.preventDefault();

    const kuisBaru = {
      id: Date.now(),
      nama: namaKuis,
      kategori: kategori,
      deskripsi: deskripsi,
      durasi: Number(durasi),
      jumlahSoal: 0,
      tanggal: new Date().toLocaleDateString("id-ID"),
    };

    const dataLama = JSON.parse(
      localStorage.getItem("dataKuis") || "[]"
    );

    localStorage.setItem(
      "dataKuis",
      JSON.stringify([...dataLama, kuisBaru])
    );

    alert("Kuis berhasil dibuat!");

    navigate("/bank-soal");
  };

  return (
    <div className="kuis-baru-page">

      <div className="kuis-baru-header">
        <div>
          <h2>Buat Kuis Baru</h2>
          <p>
            Buat dan atur kuis pembelajaran untuk siswa.
          </p>
        </div>
      </div>

      <div className="kuis-form-card">

        <form onSubmit={simpanKuis}>

          <div className="form-group">
            <label>Nama Kuis</label>
            <input
              type="text"
              placeholder="Contoh: Kuis Matematika Bab 1"
              value={namaKuis}
              onChange={(e) => setNamaKuis(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Kategori Pelajaran</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
            >
              <option>Matematika</option>
              <option>Biologi</option>
              <option>Sejarah</option>
              <option>Informatika</option>
              <option>Bahasa Indonesia</option>
              <option>Bahasa Inggris</option>
            </select>
          </div>

          <div className="form-group">
            <label>Deskripsi Kuis</label>
            <textarea
              placeholder="Masukkan deskripsi kuis..."
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              rows="4"
            />
          </div>

          <div className="form-group">
            <label>Durasi Pengerjaan (Menit)</label>
            <input
              type="number"
              min="1"
              value={durasi}
              onChange={(e) => setDurasi(e.target.value)}
              required
            />
          </div>

          <div className="kuis-form-actions">

            <button
              type="button"
              className="btn-batal"
              onClick={() => navigate("/bank-soal")}
            >
              Batal
            </button>

            <button
              type="submit"
              className="btn-simpan"
            >
              Simpan Kuis
            </button>

          </div>

        </form>

      </div>
    </div>
=======
import { useState, useEffect } from "react";

const KUIS_STORAGE_KEY = "cerdasku_bank_kuis";

function KuisBaru({
  isOpen = false,
  onClose,
  onCreated,
  defaultMapel = "Matematika",
  renderTrigger = false,
  buttonStyle,
}) {
  const [modalTerbuka, setModalTerbuka] = useState(Boolean(isOpen));
  const [judul, setJudul] = useState("");
  const [bab, setBab] = useState("");
  const [mapel, setMapel] = useState(
    defaultMapel === "Semua" ? "Matematika" : defaultMapel,
  );

  useEffect(() => {
    setModalTerbuka(Boolean(isOpen));
  }, [isOpen]);

  useEffect(() => {
    if (defaultMapel && defaultMapel !== "Semua") {
      setMapel(defaultMapel);
    }
  }, [defaultMapel]);

  const bukaModal = () => {
    setJudul("");
    setBab("");
    setMapel(defaultMapel === "Semua" ? "Matematika" : defaultMapel);
    setModalTerbuka(true);
  };

  const tutupModal = () => {
    setModalTerbuka(false);
    if (typeof onClose === "function") {
      onClose();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const judulBersih = judul.trim();
    if (!judulBersih) return;

    const kuisBaru = {
      id: Date.now(),
      judul: judulBersih,
      bab: bab.trim() || "Bab Umum",
      mapel,
      soal: [],
    };

    try {
      const saved = localStorage.getItem(KUIS_STORAGE_KEY);
      const listLama = saved ? JSON.parse(saved) : [];
      const listAman = Array.isArray(listLama) ? listLama : [];
      localStorage.setItem(
        KUIS_STORAGE_KEY,
        JSON.stringify([kuisBaru, ...listAman]),
      );
    } catch {
      // Abaikan jika gagal menulis ke localStorage
    }

    if (typeof onCreated === "function") {
      onCreated(kuisBaru);
    }

    tutupModal();
  };

  return (
    <>
      {renderTrigger && (
        <button
          type="button"
          onClick={bukaModal}
          style={
            buttonStyle || {
              padding: "10px 16px",
              borderRadius: "10px",
              border: "none",
              background: "#4f46e5",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }
          }
        >
          + Kuis Baru
        </button>
      )}

      {modalTerbuka && (
        <div
          onClick={tutupModal}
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
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              width: "100%",
              maxWidth: "420px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <h3 style={{ margin: "0 0 14px" }}>Buat Kuis Baru</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Judul Kuis
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Kuis Sistem Pencernaan"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    marginBottom: "6px",
                  }}
                >
                  Bab / Topik
                </label>
                <input
                  type="text"
                  value={bab}
                  onChange={(e) => setBab(e.target.value)}
                  placeholder="Contoh: Bab 3 - Biologi Kelas XI"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "18px" }}>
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
                  value={mapel}
                  onChange={(e) => setMapel(e.target.value)}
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

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={tutupModal}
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
                  Simpan Kuis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
>>>>>>> main
  );
}

export default KuisBaru;
