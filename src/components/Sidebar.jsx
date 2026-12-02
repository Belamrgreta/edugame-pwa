import { NavLink } from "react-router-dom";

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-badge">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <rect x="3" y="3" width="8" height="8" rx="2" />
            <rect x="13" y="3" width="8" height="8" rx="2" opacity="0.7" />
            <rect x="3" y="13" width="8" height="8" rx="2" opacity="0.7" />
            <rect x="13" y="13" width="8" height="8" rx="2" opacity="0.45" />
          </svg>
        </div>
        <span className="brand-name">CerdasKU</span>
      </div>

        <p className="menu-label">Menu Utama</p>
        <nav className="sidebar-nav">
          <NavLink to="/" end>
            <span>📊</span> Dashboard
          </NavLink>
          <NavLink to="/tambah-soal">
            <span>➕</span> Bank soal
          </NavLink>
        </nav>
        <NavLink to="/daftar-peserta">
  Daftar Peserta
</NavLink>
      </div>

      <button onClick={() => setActivePage("peserta")}>
  👥 Daftar Peserta
</button>

      <div className="sidebar-footer">
        <div className="avatar">AD</div>
        <div>
          <strong>Admin Guru</strong>
          <small>Mode PWA Aktif</small>
        </div>
      </div>
      <nav className="sidebar-nav">
        <NavLink to="/" end>
          <svg
            className="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
          </svg>
          <span>Beranda</span>
        </NavLink>

        <NavLink to="/tambah-soal">
          <svg
            className="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
          </svg>
          <span>Bank soal</span>
        </NavLink>

        <NavLink to="/sesi-game">
          <svg
            className="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <rect x="2" y="6" width="20" height="12" rx="6" />
            <path
              d="M8 10v4M6 12h4M15.5 11h.01M18 13h.01"
              strokeLinecap="round"
            />
          </svg>
          <span>Sesi game</span>
        </NavLink>

        <NavLink to="/kelas-siswa">
          <svg
            className="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="9" cy="8" r="3" />
            <path d="M3.5 19a5.5 5.5 0 0 1 11 0" strokeLinecap="round" />
            <circle cx="17" cy="9" r="2.2" />
            <path d="M16 19a4.2 4.2 0 0 1 5-3.5" strokeLinecap="round" />
          </svg>
          <span>Kelas &amp; siswa</span>
        </NavLink>

        <NavLink to="/laporan">
          <svg
            className="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M5 19V11M12 19V5M19 19v-8" strokeLinecap="round" />
          </svg>
          <span>Laporan</span>
        </NavLink>

        <NavLink to="/pengaturan">
          <svg
            className="nav-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Pengaturan</span>
        </NavLink>
      </nav>
    </aside>
  );
}

export default Sidebar;
