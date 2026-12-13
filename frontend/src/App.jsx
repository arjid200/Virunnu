import { useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { AuthModal } from "./components/AuthModal";
import { LandingPage } from "./pages/LandingPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { CrewDashboard } from "./pages/CrewDashboard";

function readStoredUser() {
  try {
    const raw = localStorage.getItem("virunnu_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(readStoredUser);
  const [authModal, setAuthModal] = useState({
    isOpen: false,
    mode: "login",
    role: "crew",
  });
  const navigate = useNavigate();

  const openAuth = (mode = "login", role = "crew") => {
    setAuthModal({ isOpen: true, mode, role });
  };

  const handleAuthSuccess = (loggedUser) => {
    localStorage.setItem("virunnu_user", JSON.stringify(loggedUser));
    setUser(loggedUser);
    navigate(loggedUser.role === "admin" ? "/admin" : "/crew");
  };

  const handleLogout = () => {
    localStorage.removeItem("virunnu_user");
    setUser(null);
    navigate("/");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar user={user} onOpenAuth={openAuth} onLogout={handleLogout} />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<LandingPage onOpenAuth={openAuth} />} />
          <Route
            path="/admin"
            element={
              user && user.role === "admin" ? (
                <AdminDashboard user={user} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/crew"
            element={
              user && user.role === "crew" ? (
                <CrewDashboard user={user} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer
        style={{
          borderTop: "1px solid var(--border-hairline)",
          padding: "20px 24px",
          textAlign: "center",
          fontSize: "0.82rem",
          color: "var(--ink-muted)",
          background: "var(--surface-tinted)",
        }}
      >
        <span className="ml-script" style={{ color: "var(--green-leaf)", fontWeight: 600 }}>
          വിരുന്ന്
        </span>{" "}
        · Virunnu Workforce Platform · Kerala Hospitality &amp; Banquet Operations
      </footer>

      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        initialRole={authModal.role}
        onClose={() => setAuthModal((prev) => ({ ...prev, isOpen: false }))}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
