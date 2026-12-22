import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Bell, LogOut, Menu, Settings, ShieldCheck, UserCheck, X } from "lucide-react";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function Navbar({ user, token, onOpenAuth, onOpenProfile, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifWrapRef = useRef(null);
  const [dismissedKeys, setDismissedKeys] = useState(() => {
    try {
      const raw = localStorage.getItem("virunnu_dismissed_notifs");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const notifKey = (n) => `${user?.id || "anon"}:${n.id}:${n.title}`;
  const unreadNotifications = notifications.filter(
    (n) => !dismissedKeys.includes(notifKey(n))
  );

  const dismissNotification = (n) => {
    const key = notifKey(n);
    setDismissedKeys((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev.slice(-30), key];
      localStorage.setItem("virunnu_dismissed_notifs", JSON.stringify(next));
      return next;
    });
  };

  const clearAllNotifications = () => {
    const keys = notifications.map(notifKey);
    setDismissedKeys((prev) => {
      const next = Array.from(new Set([...prev, ...keys])).slice(-40);
      localStorage.setItem("virunnu_dismissed_notifs", JSON.stringify(next));
      return next;
    });
    setNotifOpen(false);
  };

  const fetchNotifications = useCallback(async () => {
    if (!user || !token) {
      setNotifications([]);
      return;
    }
    try {
      const res = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch {
      // ignore transient network errors
    }
  }, [user, token]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, location.pathname]);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const handlePointer = (e) => {
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [notifOpen]);

  const closeAnd = (fn) => {
    setMobileOpen(false);
    setNotifOpen(false);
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
          onClick={() => {
            setMobileOpen(false);
            setNotifOpen(false);
          }}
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

        <div ref={notifWrapRef} style={{ display: "flex", alignItems: "center", gap: "8px", position: "relative" }}>
          {user ? (
            <>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-label="Notifications"
                className="btn btn-secondary btn-sm"
                style={{ padding: "7px 9px", position: "relative" }}
                onClick={() => {
                  fetchNotifications();
                  setNotifOpen((prev) => !prev);
                }}
              >
                <Bell size={15} />
                {unreadNotifications.length > 0 && (
                  <span
                    className="mono"
                    style={{
                      position: "absolute",
                      top: "-4px",
                      right: "-4px",
                      minWidth: "16px",
                      height: "16px",
                      borderRadius: "999px",
                      background: "var(--spice-terracotta)",
                      color: "#FFFFFF",
                      fontSize: "0.65rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "0 4px",
                    }}
                  >
                    {unreadNotifications.length}
                  </span>
                )}
              </motion.button>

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
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-label="Profile Settings"
                title="Profile & Payout Settings"
                className="btn btn-secondary btn-sm nav-links-desktop"
                style={{ padding: "7px 9px" }}
                onClick={() => closeAnd(onOpenProfile)}
              >
                <Settings size={15} />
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

          {/* Notifications Dropdown */}
          <AnimatePresence>
            {notifOpen && user && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                className="card"
                style={{
                  position: "absolute",
                  top: "44px",
                  right: 0,
                  width: "300px",
                  maxWidth: "calc(100vw - 32px)",
                  padding: "14px",
                  zIndex: 55,
                  boxShadow: "0 16px 36px rgba(18,21,19,0.14)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--gold-kasavu)" }}>
                    LIVE ALERTS
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {unreadNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllNotifications}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          color: "var(--green-leaf)",
                        }}
                      >
                        Clear all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-muted)" }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
                {unreadNotifications.length === 0 ? (
                  <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)", padding: "8px 0" }}>
                    All caught up — no unread alerts.
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "8px" }}>
                    {unreadNotifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          dismissNotification(n);
                          closeAnd(() => navigate(n.target));
                        }}
                        style={{
                          textAlign: "left",
                          padding: "9px 10px",
                          borderRadius: "var(--radius-sm)",
                          background: "var(--bg-kasavu)",
                          border: "1px solid var(--border-hairline)",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--ink-primary)" }}>
                          {n.title}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)", marginTop: "2px" }}>
                          {n.detail}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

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
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: "100%" }}
                    onClick={() => closeAnd(onOpenProfile)}
                  >
                    <Settings size={15} /> Profile &amp; Payout Settings
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: "100%" }}
                    onClick={() => closeAnd(onLogout)}
                  >
                    <LogOut size={15} /> Sign Out ({user.name})
                  </button>
                </>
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
