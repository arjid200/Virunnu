import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { LogOut, Menu, ShieldCheck, UserCheck, X } from "lucide-react";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function Navbar({ user, onOpenAuth, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeAnd = (fn) => {
    setMobileOpen(false);
    fn();
  };

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        backgroundColor: "rgba(250, 247, 240, 0.92)",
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
          onClick={() => setMobileOpen(false)}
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

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {user ? (
            <>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  closeAnd(() => navigate(user.role === "admin" ? "/admin" : "/crew"))
                }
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
                className="btn btn-secondary btn-sm nav-links-desktop"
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
              onClick={() => closeAnd(() => onOpenAuth("login"))}
            >
              Login / Join
            </motion.button>
          )}

          {/* Mobile Hamburger Toggle */}
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="btn btn-secondary btn-sm nav-mobile-toggle"
            style={{ padding: "7px 9px" }}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </motion.button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            style={{
              overflow: "hidden",
              borderTop: "1px solid var(--border-hairline)",
              background: "var(--surface-card)",
            }}
          >
            <div
              className="container"
              style={{
                padding: "14px 16px 18px",
                display: "grid",
                gap: "8px",
              }}
            >
              {isHome ? (
                <>
                  <a
                    href="#how-it-works"
                    onClick={() => setMobileOpen(false)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      fontWeight: 600,
                      fontSize: "0.94rem",
                      background: "var(--bg-kasavu)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    How It Works
                  </a>
                  <a
                    href="#live-shifts"
                    onClick={() => setMobileOpen(false)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      fontWeight: 600,
                      fontSize: "0.94rem",
                      background: "var(--bg-kasavu)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    Live Shifts
                  </a>
                  <a
                    href="#roles"
                    onClick={() => setMobileOpen(false)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      fontWeight: 600,
                      fontSize: "0.94rem",
                      background: "var(--bg-kasavu)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  >
                    For Agencies &amp; Crew
                  </a>
                </>
              ) : (
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    fontWeight: 600,
                    fontSize: "0.94rem",
                    background: "var(--bg-kasavu)",
                    border: "1px solid var(--border-hairline)",
                  }}
                >
                  Home Page
                </Link>
              )}

              {user ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: "100%", marginTop: "4px" }}
                  onClick={() => closeAnd(onLogout)}
                >
                  <LogOut size={15} /> Sign Out ({user.name})
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "100%", marginTop: "4px" }}
                  onClick={() => closeAnd(() => onOpenAuth("login"))}
                >
                  Login / Join Virunnu
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
