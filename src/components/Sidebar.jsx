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
            <span>➕</span> Tambah Soal
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="avatar">AD</div>
        <div>
          <strong>Admin Guru</strong>
          <small>Mode PWA Aktif</small>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
