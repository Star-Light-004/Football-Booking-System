import React from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import AuthLayout from "./components/AuthLayout/AuthLayout";
import AppRoutes from "./routes/AppRoutes";
import { useSystemSettings } from "./utils/systemSettings";
import "./styles/global.css";

function App() {

  const location = useLocation();
  const sysSettings = useSystemSettings();

  // kiểm tra có phải admin không
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isAuthRoute = location.pathname === "/login" || location.pathname === "/register";
  const isMaintenance = Boolean(sysSettings?.security?.maintenance_mode) && !isAdminRoute && !isAuthRoute;
  const announcement = (sysSettings?.general?.announcement || "").trim();

  if (isMaintenance) {
    return (
      <div className="App" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", background: "#f8fafc" }}>
        <div style={{ maxWidth: "480px", width: "100%", background: "#fff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "32px 28px", textAlign: "center", boxShadow: "0 16px 40px rgba(15, 23, 42, 0.08)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: "48px", color: "#059669" }}>construction</span>
          <h2 style={{ margin: "12px 0 8px", color: "#0f172a" }}>{sysSettings?.general?.site_name || "Sân Bóng Hải Châu"}</h2>
          <p style={{ margin: "0 0 16px", color: "#475569", lineHeight: 1.6 }}>
            {sysSettings?.security?.maintenance_message || "Hệ thống đang bảo trì định kỳ. Vui lòng quay lại sau ít phút."}
          </p>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
            Hotline hỗ trợ: <strong>{sysSettings?.general?.hotline || "1900 88 99 22"}</strong>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      {!isAdminRoute && !isAuthRoute && announcement && (
        <div style={{ background: "#065f46", color: "#ecfdf5", textAlign: "center", padding: "8px 16px", fontSize: "0.85rem", fontWeight: 600 }}>
          {announcement}
        </div>
      )}
      {isAuthRoute ? (
        <AuthLayout><AppRoutes /></AuthLayout>
      ) : (
        <>
          {!isAdminRoute && <Navbar />}
          <AppRoutes />
          {!isAdminRoute && <Footer />}
        </>
      )}
    </div>
  );
}

export default App;