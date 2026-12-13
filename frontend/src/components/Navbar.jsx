import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { LogOut, ShieldCheck, UserCheck } from "lucide-react";

export function Navbar({ user, onOpenAuth, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        backgroundColor: "rgba(250, 247, 240, 0.9)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid var(--border-hairline)",
      }}
    >
      <div
        className="container"
        style={{
          height: "68px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }}
      >
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "10px",
          }}
        >
          <span
            className="ml-script"
            style={{
              fontSize: "1.25rem",
              fontWeight: 700,
              color: "var(--green-leaf)",
            }}
          >
            വിരുന്ന്
          </span>
          <span
            style={{
              fontSize: "1.05rem",
              fontWeight: 800,
              letterSpacing: "0.06em",
              color: "var(--ink-primary)",
            }}
          >
            VIRUNNU<span style={{ color: "var(--gold-kasavu)" }}>.</span>
          </span>
        </Link>

        {isHome && (
          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: "24px",
              fontSize: "0.9rem",
              fontWeight: 500,
              color: "var(--ink-muted)",
            }}
            className="nav-links-desktop"
          >
            <a href="#how-it-works">How It Works</a>
            <a href="#live-shifts">Live Shifts</a>
            <a href="#roles">For Agencies &amp; Crew</a>
          </nav>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {user ? (
            <>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => navigate(user.role === "admin" ? "/admin" : "/crew")}
              >
                {user.role === "admin" ? (
                  <ShieldCheck size={15} color="var(--green-leaf)" />
                ) : (
                  <UserCheck size={15} color="var(--green-leaf)" />
                )}
                <span>{user.role === "admin" ? "Admin Portal" : "Crew Portal"}</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onLogout}
                title="Sign Out"
              >
                <LogOut size={15} />
                <span>Logout</span>
              </motion.button>
            </>
          ) : (
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenAuth("login")}
            >
              Login / Join
            </motion.button>
          )}
        </div>
      </div>
    </header>
  );
}
