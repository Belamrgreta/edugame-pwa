import React, { useState } from "react";
import "../App.css";

function DaftarPeserta() {
  const [search, setSearch] = useState("");

  const peserta = [];

  return (
    <div className="daftar-peserta">

      {/* HEADER */}
      <div className="peserta-heading">
        <div>
          <h1>Daftar Peserta</h1>
          <p>Kelola dan pantau seluruh peserta ujian.</p>
        </div>

        <button className="peserta-add-btn">
          + Tambah Peserta
        </button>
      </div>

      {/* STATISTIK */}
      <div className="peserta-stats">

        <div className="peserta-stat-card">
          <div className="stat-icon purple">👥</div>
          <div>
            <p>Total Peserta</p>
            <h2>0</h2>
            <small>Seluruh peserta terdaftar</small>
          </div>
        </div>

        <div className="peserta-stat-card">
          <div className="stat-icon green">✓</div>
          <div>
            <p>Peserta Aktif</p>
            <h2>0</h2>
            <small>Peserta aktif</small>
          </div>
        </div>

        <div className="peserta-stat-card">
          <div className="stat-icon orange">!</div>
          <div>
            <p>Tidak Aktif</p>
            <h2>0</h2>
            <small>Peserta tidak aktif</small>
          </div>
        </div>

      </div>

      {/* TABEL PESERTA */}
      <div className="peserta-table-container">

        <div className="peserta-table-header">
          <div>
            <h3>Semua Peserta</h3>
            <p>Daftar mahasiswa yang terdaftar dalam sistem.</p>
          </div>

          <input
            type="text"
            placeholder="Cari nama atau NIM..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="peserta-table-scroll">
          <table className="peserta-table">

            <thead>
              <tr>
                <th>No</th>
                <th>Nama Peserta</th>
                <th>NIM</th>
                <th>Kelas</th>
                <th>Email</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {peserta.length === 0 ? (
                <tr>
                  <td colSpan="7" className="peserta-empty">
                    <div className="empty-icon">👥</div>
                    <strong>Belum Ada Peserta</strong>
                    <p>Data peserta belum tersedia.</p>
                  </td>
                </tr>
              ) : (
                peserta.map((p, index) => (
                  <tr key={p.id}>
                    <td>{index + 1}</td>
                    <td>{p.nama}</td>
                    <td>{p.nim}</td>
                    <td>{p.kelas}</td>
                    <td>{p.email}</td>
                    <td>{p.status}</td>
                    <td>Aksi</td>
                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

        <div className="peserta-footer">
          Menampilkan 0 peserta
        </div>

      </div>
    </div>
  );
}

export default DaftarPeserta;