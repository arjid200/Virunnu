import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { AuthModal } from "./components/AuthModal";
import { ProfileModal } from "./components/ProfileModal";
import { LandingPage } from "./pages/LandingPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { CrewDashboard } from "./pages/CrewDashboard";

function readStoredAuth() {
  try {
    const rawUser = localStorage.getItem("virunnu_user");
    const token = localStorage.getItem("virunnu_token");
    if (!rawUser || !token) return { user: null, token: null };
    return { user: JSON.parse(rawUser), token };
  } catch {
    return { user: null, token: null };
  }
}

export default function App() {
  const initial = readStoredAuth();
  const [user, setUser] = useState(initial.user);
  const [token, setToken] = useState(initial.token);
  const [authChecked, setAuthChecked] = useState(!initial.token);
  const [authModal, setAuthModal] = useState({
    isOpen: false,
    mode: "login",
    role: "crew",
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  // Verify stored token against backend /api/me on mount
  useEffect(() => {
    if (!token) {
      setAuthChecked(true);
      return;
    }
    fetch("/api/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Invalid session");
        return res.json();
      })
      .then((data) => {
        setUser(data.user);
        localStorage.setItem("virunnu_user", JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem("virunnu_user");
        localStorage.removeItem("virunnu_token");
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, [token]);

  const openAuth = (mode = "login", role = "crew") => {
    setAuthModal({ isOpen: true, mode, role });
  };

  const handleAuthSuccess = (loggedUser, newToken) => {
    localStorage.setItem("virunnu_user", JSON.stringify(loggedUser));
    localStorage.setItem("virunnu_token", newToken);
    setUser(loggedUser);
    setToken(newToken);
    navigate(loggedUser.role === "admin" ? "/admin" : "/crew");
  };

  const handleLogout = () => {
    localStorage.removeItem("virunnu_user");
    localStorage.removeItem("virunnu_token");
    setUser(null);
    setToken(null);
    navigate("/");
  };

  const handleUserUpdated = (updatedUser) => {
    localStorage.setItem("virunnu_user", JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  if (!authChecked) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--ink-muted)",
        }}
      >
        Verifying session...
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar
        user={user}
        token={token}
        onOpenAuth={openAuth}
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<LandingPage onOpenAuth={openAuth} />} />
          <Route
            path="/admin"
            element={
              user && token && user.role === "admin" ? (
                <AdminDashboard user={user} token={token} onUnauthorized={handleLogout} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/crew"
            element={
              user && token && user.role === "crew" ? (
                <CrewDashboard user={user} token={token} onUnauthorized={handleLogout} />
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

      <ProfileModal
        isOpen={profileOpen}
        user={user}
        token={token}
        onClose={() => setProfileOpen(false)}
        onUserUpdated={handleUserUpdated}
      />
    </div>
  );
}
