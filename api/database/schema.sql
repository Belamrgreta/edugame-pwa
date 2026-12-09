-- DATABASE DOLAN
-- Struktur tabel berdasarkan ERD pada file tugas

CREATE DATABASE IF NOT EXISTS dolan_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE dolan_db;

-- 1. TABEL GURU
CREATE TABLE guru (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    mapel VARCHAR(100),
    sekolah VARCHAR(150),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. TABEL KELAS
CREATE TABLE kelas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guru_id INT NOT NULL,
    nama VARCHAR(100) NOT NULL,
    tahun_ajaran VARCHAR(20),
    kode_gabung VARCHAR(20) NOT NULL UNIQUE,

    FOREIGN KEY (guru_id) REFERENCES guru(id)
) ENGINE=InnoDB;

-- 3. TABEL SISWA
CREATE TABLE siswa (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kelas_id INT NOT NULL,
    nama VARCHAR(100) NOT NULL,
    nis VARCHAR(30) NOT NULL,
    tim_default CHAR(1),
    login_terakhir DATETIME,

    UNIQUE (kelas_id, nis),
    FOREIGN KEY (kelas_id) REFERENCES kelas(id)
) ENGINE=InnoDB;

-- 4. TABEL KUIS
CREATE TABLE kuis (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guru_id INT NOT NULL,
    judul VARCHAR(150) NOT NULL,
    mapel VARCHAR(100),
    bab VARCHAR(150),
    kelas_sasaran VARCHAR(100),
    status ENUM('draf', 'siap') DEFAULT 'draf',

    FOREIGN KEY (guru_id) REFERENCES guru(id)
) ENGINE=InnoDB;

-- 5. TABEL SOAL
CREATE TABLE soal (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kuis_id INT NOT NULL,
    tipe ENUM('pilihan_ganda', 'benar_salah', 'isian') NOT NULL,
    teks TEXT NOT NULL,
    bloom ENUM('C1', 'C2', 'C3', 'C4', 'C5', 'C6') NOT NULL,
    kesulitan ENUM('mudah', 'sedang', 'sulit') NOT NULL,
    durasi_detik INT DEFAULT 30,
    pembahasan TEXT,

    FOREIGN KEY (kuis_id) REFERENCES kuis(id)
) ENGINE=InnoDB;

-- 6. TABEL OPSI
CREATE TABLE opsi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    soal_id INT NOT NULL,
    huruf CHAR(1) NOT NULL,
    teks VARCHAR(255) NOT NULL,
    is_kunci BOOLEAN DEFAULT FALSE,

    UNIQUE (soal_id, huruf),
    FOREIGN KEY (soal_id) REFERENCES soal(id)
) ENGINE=InnoDB;

-- 7. TABEL SESI
CREATE TABLE sesi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guru_id INT NOT NULL,
    kuis_id INT NOT NULL,
    kelas_id INT NOT NULL,
    nama VARCHAR(150) NOT NULL,
    template ENUM('speed_clash', 'rebut_sawah') NOT NULL,
    mode ENUM('latihan', 'arena') NOT NULL,
    kode_room VARCHAR(20) NOT NULL UNIQUE,
    status ENUM('draf', 'terjadwal', 'berlangsung', 'selesai')
        DEFAULT 'draf',
    jadwal DATETIME,
    mulai_at DATETIME,
    selesai_at DATETIME,

    FOREIGN KEY (guru_id) REFERENCES guru(id),
    FOREIGN KEY (kuis_id) REFERENCES kuis(id),
    FOREIGN KEY (kelas_id) REFERENCES kelas(id)
) ENGINE=InnoDB;

-- 8. TABEL PESERTA_SESI
CREATE TABLE peserta_sesi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sesi_id INT NOT NULL,
    siswa_id INT NOT NULL,
    tim CHAR(1),
    poin INT DEFAULT 0,
    tereliminasi BOOLEAN DEFAULT FALSE,

    UNIQUE (sesi_id, siswa_id),
    FOREIGN KEY (sesi_id) REFERENCES sesi(id),
    FOREIGN KEY (siswa_id) REFERENCES siswa(id)
) ENGINE=InnoDB;

-- 9. TABEL PETAK_SAWAH
CREATE TABLE petak_sawah (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sesi_id INT NOT NULL,
    baris TINYINT NOT NULL,
    kolom TINYINT NOT NULL,
    nilai INT NOT NULL,
    tim_pemilik CHAR(1),

    UNIQUE (sesi_id, baris, kolom),
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
) ENGINE=InnoDB;

-- 10. TABEL LATIHAN
CREATE TABLE latihan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    siswa_id INT NOT NULL,
    kuis_id INT NOT NULL,
    skor INT DEFAULT 0,
    mulai_at DATETIME,
    selesai_at DATETIME,

    FOREIGN KEY (siswa_id) REFERENCES siswa(id),
    FOREIGN KEY (kuis_id) REFERENCES kuis(id)
) ENGINE=InnoDB;

-- 11. TABEL JAWABAN
CREATE TABLE jawaban (
    id INT AUTO_INCREMENT PRIMARY KEY,
    siswa_id INT NOT NULL,
    soal_id INT NOT NULL,
    opsi_id INT NULL,
    sesi_id INT NULL,
    latihan_id INT NULL,
    isian VARCHAR(255),
    benar BOOLEAN DEFAULT FALSE,
    waktu_ms INT,
    yakin ENUM('ragu', 'cukup', 'yakin'),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (siswa_id) REFERENCES siswa(id),
    FOREIGN KEY (soal_id) REFERENCES soal(id),
    FOREIGN KEY (opsi_id) REFERENCES opsi(id),
    FOREIGN KEY (sesi_id) REFERENCES sesi(id),
    FOREIGN KEY (latihan_id) REFERENCES latihan(id),

    CHECK (
        (sesi_id IS NOT NULL AND latihan_id IS NULL)
        OR
        (sesi_id IS NULL AND latihan_id IS NOT NULL)
    )
) ENGINE=InnoDB;

-- 12. TABEL SMARTBOARD
CREATE TABLE smartboard (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guru_id INT NOT NULL,
    nama VARCHAR(100) NOT NULL,
    kode_pairing VARCHAR(50) NOT NULL UNIQUE,
    terakhir_aktif DATETIME,

    FOREIGN KEY (guru_id) REFERENCES guru(id)
) ENGINE=InnoDB;