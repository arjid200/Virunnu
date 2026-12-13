import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles, X } from "lucide-react";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function AuthModal({ isOpen, initialMode = "login", initialRole = "crew", onClose, onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [upiId, setUpiId] = useState("");
  const [agencyCode, setAgencyCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setRole(initialRole);
      setError("");
    }
  }, [isOpen, initialMode, initialRole]);

  const fillDemo = (targetRole) => {
    setMode("login");
    setError("");
    if (targetRole === "admin") {
      setPhone("9847000001");
      setPassword("password123");
    } else {
      setPhone("9847000002");
      setPassword("password123");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/login" : "/api/register";
      const payload =
        mode === "login"
          ? { phone, password }
          : {
              name,
              phone,
              password,
              role,
              upi_id: role === "crew" ? upiId : null,
              agency_code: role === "admin" ? agencyCode : null,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      onAuthSuccess(data.user, data.token);
      onClose();
    } catch {
      setError("Unable to reach server. Check that Flask backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            background: "rgba(18, 21, 19, 0.48)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="card"
            style={{
              width: "100%",
              maxWidth: "460px",
              padding: "26px",
              position: "relative",
              boxShadow: "0 20px 50px rgba(18, 21, 19, 0.16)",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                position: "absolute",
                top: "18px",
                right: "18px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "var(--ink-muted)",
              }}
            >
              <X size={20} />
            </button>

            <div style={{ marginBottom: "18px" }}>
              <span className="pill pill-gold" style={{ marginBottom: "8px" }}>
                <span className="ml-script">വിരുന്ന്</span> · Workforce Access
              </span>
              <h2 style={{ fontSize: "1.4rem" }}>
                {mode === "login" ? "Sign in to Virunnu" : "Create your account"}
              </h2>
            </div>

            {/* Mode Toggle */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                background: "var(--surface-tinted)",
                padding: "4px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-hairline)",
                marginBottom: "16px",
              }}
            >
              {["login", "register"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setError("");
                  }}
                  style={{
                    padding: "8px",
                    borderRadius: "var(--radius-sm)",
                    border: "none",
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.86rem",
                    background: mode === tab ? "var(--surface-card)" : "transparent",
                    color: mode === tab ? "var(--green-leaf)" : "var(--ink-muted)",
                    boxShadow:
                      mode === tab ? "0 1px 3px rgba(18,21,19,0.08)" : "none",
                  }}
                >
                  {tab === "login" ? "Login" : "Register"}
                </button>
              ))}
            </div>

            {/* 1-Click Demo Fill */}
            <div
              style={{
                background: "var(--bg-kasavu)",
                border: "1px dashed var(--gold-kasavu)",
                borderRadius: "var(--radius-md)",
                padding: "10px 12px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  color: "var(--ink-muted)",
                  marginBottom: "8px",
                }}
              >
                <Sparkles size={13} color="var(--gold-kasavu)" />
                <span>1-Click Demo Fill (Password: password123)</span>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => fillDemo("admin")}
                >
                  Fill Demo Admin
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => fillDemo("crew")}
                >
                  Fill Demo Crew
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px" }}>
              {mode === "register" && (
                <>
                  <div>
                    <label className="field-label">Account Role</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      {[
                        { id: "crew", label: "Event Crew" },
                        { id: "admin", label: "Catering Owner" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRole(opt.id)}
                          className={`btn btn-sm ${
                            role === opt.id ? "btn-primary" : "btn-secondary"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="field-label">Full Name / Catering Agency Name</label>
                    <input
                      className="input"
                      type="text"
                      required
                      placeholder={
                        role === "admin" ? "e.g., Travancore Feast Caterers" : "e.g., Karthik Menon"
                      }
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="field-label">Mobile Number</label>
                <input
                  className="input mono"
                  type="tel"
                  required
                  placeholder="9847000002"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label">Password</label>
                <input
                  className="input"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {mode === "register" && role === "crew" && (
                <div>
                  <label className="field-label">UPI ID (for instant shift payouts)</label>
                  <input
                    className="input mono"
                    type="text"
                    required
                    placeholder="arjun.nair@okaxis"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>
              )}

              {mode === "register" && role === "admin" && (
                <div>
                  <label className="field-label">Agency Invite Code (optional)</label>
                  <input
                    className="input mono"
                    type="text"
                    placeholder="e.g., KERALA26"
                    value={agencyCode}
                    onChange={(e) => setAgencyCode(e.target.value)}
                  />
                </div>
              )}

              {error && (
                <div
                  className="pill pill-terracotta"
                  style={{ borderRadius: "var(--radius-sm)", padding: "8px 12px" }}
                >
                  {error}
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: "100%", marginTop: "4px" }}
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
