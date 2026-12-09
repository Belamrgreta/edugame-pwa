
import React, { useState, useEffect } from "react";
import "./Pengaturan.css";

const PROFILE_KEY = "edugame_profile";
const SETTINGS_KEY = "edugame_settings";
const BOARD_KEY = "edugame_boards";

const defaultProfile = {
  nama: "Nama Guru",
  email: "guru@sekolah.sch.id",
  mapel: "Matematika",
  sekolah: "SMA [Nama Sekolah]",
  foto: "",
};

const defaultSettings = {
  durasi: "30 detik",
  mode: "Latihan (semua main sampai akhir)",
  pembahasan: true,
  efekSuara: true,
  acakSoal: true,
  pengingat: true,
  ringkasan: false,
  otomatis: "30 menit tidak aktif",
};

const defaultBoards = [
  {
    id: 1,
    nama: "Smartboard ruang XII IPA 2",
    status: "Aktif sekarang",
    waktu: "terhubung 07.31",
    connected: true,
  },
  {
    id: 2,
    nama: "Smartboard laboratorium",
    status: "Terakhir dipakai",
    waktu: "Jumat, 28 Nov",
    connected: false,
  },
];

function getStorage(key, fallback) {
  try {
    const data = localStorage.getItem(key);
    return data ? { ...fallback, ...JSON.parse(data) } : fallback;
  } catch {
    return fallback;
  }
}

export default function Pengaturan() {
  const [profil, setProfil] = useState(() =>
    getStorage(PROFILE_KEY, defaultProfile)
  );

  const [settings, setSettings] = useState(() =>
    getStorage(SETTINGS_KEY, defaultSettings)
  );

  const [boards, setBoards] = useState(() => {
    try {
      const saved = localStorage.getItem(BOARD_KEY);
      return saved ? JSON.parse(saved) : defaultBoards;
    } catch {
      return defaultBoards;
    }
  });

  const [pesan, setPesan] = useState("");

  const [password, setPassword] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profil));
  }, [profil]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(BOARD_KEY, JSON.stringify(boards));
  }, [boards]);

  const ubahProfil = (key, value) => {
    setProfil((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const ubahSetting = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const simpanProfil = () => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profil));
    setPesan("Profil berhasil disimpan!");
  };

  const handleFoto = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPesan("File harus berupa gambar.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      ubahProfil("foto", reader.result);
      setPesan("Foto profil berhasil diperbarui!");
    };

    reader.readAsDataURL(file);
  };

  const hubungkanBoard = () => {
    const namaBoard = window.prompt(
      "Masukkan nama smartboard yang ingin dihubungkan:"
    );

    if (!namaBoard || !namaBoard.trim()) return;

    const boardBaru = {
      id: Date.now(),
      nama: namaBoard.trim(),
      status: "Aktif sekarang",
      waktu: "Baru saja terhubung",
      connected: true,
    };

    setBoards((prev) => [...prev, boardBaru]);
    setPesan("Smartboard berhasil ditambahkan!");
  };

  const putuskanBoard = (id) => {
    setBoards((prev) =>
      prev.map((board) =>
        board.id === id
          ? {
              ...board,
              connected: false,
              status: "Tidak terhubung",
              waktu: "Koneksi diputuskan",
            }
          : board
      )
    );

    setPesan("Koneksi smartboard diputuskan.");
  };

  const Toggle = ({ checked, onChange }) => (
    <label className="setting-toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span></span>
    </label>
  );

  const gantiPassword = () => {
    if (!password || !passwordBaru) {
      setPesan("Isi kata sandi lama dan kata sandi baru.");
      return;
    }

    if (passwordBaru.length < 6) {
      setPesan("Kata sandi baru minimal 6 karakter.");
      return;
    }

    setPesan(
      "Simulasi berhasil. Hubungkan fitur ini ke backend untuk mengganti kata sandi akun."
    );

    setPassword("");
    setPasswordBaru("");
    setShowPassword(false);
  };

  return (
    <div className="pengaturan-page">
      <h2>Pengaturan</h2>

      {pesan && (
        <div className="setting-message">
          {pesan}
          <button onClick={() => setPesan("")}>×</button>
        </div>
      )}

      {/* PROFIL GURU */}
      <section className="setting-card">
        <h3>Profil guru</h3>

        <div className="profile-photo">
          <div className="avatar">
            {profil.foto ? (
              <img src={profil.foto} alt="Foto profil" />
            ) : (
              profil.nama
                .split(" ")
                .filter(Boolean)
                .map((kata) => kata[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()
            )}
          </div>

          <label className="change-photo">
            Ganti foto
            <input
              type="file"
              accept="image/*"
              onChange={handleFoto}
            />
          </label>
        </div>

        <div className="setting-grid">
          <div className="setting-field">
            <label>Nama lengkap</label>
            <input
              value={profil.nama}
              onChange={(e) =>
                ubahProfil("nama", e.target.value)
              }
            />
          </div>

          <div className="setting-field">
            <label>Email</label>
            <input
              type="email"
              value={profil.email}
              onChange={(e) =>
                ubahProfil("email", e.target.value)
              }
            />
          </div>

          <div className="setting-field">
            <label>Mapel utama</label>
            <select
              value={profil.mapel}
              onChange={(e) =>
                ubahProfil("mapel", e.target.value)
              }
            >
              <option>Matematika</option>
              <option>Bahasa Indonesia</option>
              <option>Bahasa Inggris</option>
              <option>Informatika</option>
              <option>IPA</option>
              <option>IPS</option>
            </select>
          </div>

          <div className="setting-field">
            <label>Sekolah</label>
            <input
              value={profil.sekolah}
              onChange={(e) =>
                ubahProfil("sekolah", e.target.value)
              }
            />
          </div>
        </div>

        <div className="setting-actions">
          <button className="btn-primary" onClick={simpanProfil}>
            Simpan profil
          </button>
        </div>
      </section>

      {/* SMARTBOARD */}
      <section className="setting-card">
        <div className="card-heading">
          <h3>Smartboard terhubung</h3>

          <button
            className="btn-connect"
            onClick={hubungkanBoard}
          >
            + Hubungkan smartboard
          </button>
        </div>

        {boards.length === 0 ? (
          <p>Belum ada smartboard yang ditambahkan.</p>
        ) : (
          boards.map((board) => (
            <div className="board-item" key={board.id}>
              <div className="board-icon">▣</div>

              <div className="board-info">
                <strong>{board.nama}</strong>
                <small>
                  {board.status} · {board.waktu}
                </small>
              </div>

              {board.connected ? (
                <button
                  className="btn-disconnect"
                  onClick={() => putuskanBoard(board.id)}
                >
                  Putuskan
                </button>
              ) : (
                <button
                  className="btn-connect"
                  onClick={() =>
                    setBoards((prev) =>
                      prev.map((item) =>
                        item.id === board.id
                          ? {
                              ...item,
                              connected: true,
                              status: "Aktif sekarang",
                              waktu: "Baru saja terhubung",
                            }
                          : item
                      )
                    )
                  }
                >
                  Hubungkan
                </button>
              )}
            </div>
          ))
        )}
      </section>

      {/* PREFERENSI GAME */}
      <section className="setting-card">
        <h3>Preferensi game</h3>

        <div className="setting-grid">
          <div className="setting-field">
            <label>Durasi default per soal</label>

            <select
              value={settings.durasi}
              onChange={(e) =>
                ubahSetting("durasi", e.target.value)
              }
            >
              <option>15 detik</option>
              <option>30 detik</option>
              <option>45 detik</option>
              <option>60 detik</option>
              <option>90 detik</option>
            </select>
          </div>

          <div className="setting-field">
            <label>Mode default</label>

            <select
              value={settings.mode}
              onChange={(e) =>
                ubahSetting("mode", e.target.value)
              }
            >
              <option>Latihan (semua main sampai akhir)</option>
              <option>Kompetisi</option>
              <option>Belajar mandiri</option>
            </select>
          </div>
        </div>

        <div className="setting-option">
          <div>
            <strong>Tampilkan pembahasan</strong>
            <small>
              Pembahasan muncul di HP siswa setelah jawaban dibuka
            </small>
          </div>

          <Toggle
            checked={settings.pembahasan}
            onChange={(value) => ubahSetting("pembahasan", value)}
          />
        </div>

        <div className="setting-option">
          <div>
            <strong>Efek suara di smartboard</strong>
            <small>
              Bunyi saat timer habis dan saat poin didapat
            </small>
          </div>

          <Toggle
            checked={settings.efekSuara}
            onChange={(value) => ubahSetting("efekSuara", value)}
          />
        </div>

        <div className="setting-option">
          <div>
            <strong>Acak urutan opsi jawaban</strong>
            <small>
              Mengacak pilihan jawaban siswa
            </small>
          </div>

          <Toggle
            checked={settings.acakSoal}
            onChange={(value) => ubahSetting("acakSoal", value)}
          />
        </div>
      </section>

      {/* KEAMANAN DAN NOTIFIKASI */}
      <section className="setting-card">
        <h3>Keamanan dan notifikasi</h3>

        <div className="security-row">
          <div className="setting-field security-select">
            <label>Keluar otomatis di smartboard</label>

            <select
              value={settings.otomatis}
              onChange={(e) =>
                ubahSetting("otomatis", e.target.value)
              }
            >
              <option>15 menit tidak aktif</option>
              <option>30 menit tidak aktif</option>
              <option>60 menit tidak aktif</option>
            </select>
          </div>

          <button
            className="change-password"
            onClick={() => setShowPassword(!showPassword)}
          >
            Ganti kata sandi
          </button>
        </div>

        {showPassword && (
          <div className="password-form">
            <div className="setting-field">
              <label>Kata sandi lama</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi lama"
              />
            </div>

            <div className="setting-field">
              <label>Kata sandi baru</label>
              <input
                type="password"
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                placeholder="Masukkan kata sandi baru"
              />
            </div>

            <button
              className="btn-primary"
              onClick={gantiPassword}
            >
              Simpan kata sandi
            </button>
          </div>
        )}

        <div className="setting-option">
          <div>
            <strong>Pengingat sebelum sesi terjadwal</strong>
            <small>
              Notifikasi 10 menit sebelum sesi dimulai
            </small>
          </div>

          <Toggle
            checked={settings.pengingat}
            onChange={(value) => ubahSetting("pengingat", value)}
          />
        </div>

        <div className="setting-option">
          <div>
            <strong>Ringkasan mingguan lewat email</strong>
            <small>
              Menerima laporan aktivitas game mingguan
            </small>
          </div>

          <Toggle
            checked={settings.ringkasan}
            onChange={(value) => ubahSetting("ringkasan", value)}
          />
        </div>
      </section>
    </div>
  );
}
