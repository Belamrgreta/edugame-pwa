USE dolan_db;

-- 1. DATA GURU
INSERT INTO guru
(nama, email, password_hash, mapel, sekolah)
VALUES
(
    'Guru DOLAN',
    'guru@dolan.com',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Informatika',
    'Sekolah DOLAN'
);

-- 2. DATA KELAS
INSERT INTO kelas
(guru_id, nama, tahun_ajaran, kode_gabung)
VALUES
(1, 'Kelas 7A', '2026/2027', 'DOLAN7A'),
(1, 'Kelas 7B', '2026/2027', 'DOLAN7B');

-- 3. DATA SISWA
INSERT INTO siswa
(kelas_id, nama, nis, tim_default)
VALUES
(1, 'Andi', '1001', 'A'),
(1, 'Budi', '1002', 'B'),
(1, 'Citra', '1003', 'C'),
(1, 'Dina', '1004', 'D'),
(1, 'Eka', '1005', 'A'),
(1, 'Fajar', '1006', 'B'),
(1, 'Gita', '1007', 'C'),
(1, 'Hadi', '1008', 'D'),
(1, 'Intan', '1009', 'A'),
(1, 'Joko', '1010', 'B'),

(2, 'Kiki', '2001', 'A'),
(2, 'Lina', '2002', 'B'),
(2, 'Maya', '2003', 'C'),
(2, 'Nanda', '2004', 'D'),
(2, 'Oki', '2005', 'A'),
(2, 'Putri', '2006', 'B'),
(2, 'Rian', '2007', 'C'),
(2, 'Sari', '2008', 'D'),
(2, 'Tono', '2009', 'A'),
(2, 'Wulan', '2010', 'B');

-- 4. DATA KUIS
INSERT INTO kuis
(guru_id, judul, mapel, bab, kelas_sasaran, status)
VALUES
(1, 'Pengenalan Informatika', 'Informatika', 'Bab 1', 'Kelas 7A', 'siap'),
(1, 'Dasar Komputer', 'Informatika', 'Bab 2', 'Kelas 7A', 'siap'),
(1, 'Teknologi Informasi', 'Informatika', 'Bab 3', 'Kelas 7B', 'draf');