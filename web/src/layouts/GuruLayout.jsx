import { Outlet } from "react-router-dom";
import Navbar from "../components/guru/Navbar";
import Sidebar from "../components/guru/Sidebar";

function GuruLayout() {
  return (
    <div className="guru-layout">
      <Sidebar />

      <div className="guru-content">
        <Navbar />

        <main className="guru-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default GuruLayout;
