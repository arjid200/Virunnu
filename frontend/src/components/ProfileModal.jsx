import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Settings, X } from "lucide-react";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function ProfileModal({ isOpen, user, token, onClose, onUserUpdated }) {
  const [name, setName] = useState("");
  const [upiId, setUpiId] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (isOpen && user) {
      setName(user.name || "");
      setUpiId(user.upi_id || "");
      setCurrentPassword("");
      setNewPassword("");
      setError("");
      setSuccess("");
    }
  }, [isOpen, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          upi_id: user.role === "crew" ? upiId : null,
          current_password: currentPassword || undefined,
          new_password: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update profile.");
        return;
      }
      onUserUpdated(data.user);
      setCurrentPassword("");
      setNewPassword("");
      setSuccess("Profile settings saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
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
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="card"
            style={{
              width: "100%",
              maxWidth: "440px",
              padding: "24px",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--ink-muted)",
              }}
            >
              <X size={20} />
            </button>

            <div style={{ marginBottom: "16px" }}>
              <span className="pill pill-gold" style={{ marginBottom: "6px" }}>
                <Settings size={12} /> Account Settings
              </span>
              <h2 style={{ fontSize: "1.3rem" }}>Profile &amp; Payout Details</h2>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px" }}>
              <div>
                <label className="field-label">Display Name</label>
                <input
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              {user.role === "crew" && (
                <div>
                  <label className="field-label">UPI ID (for shift payouts)</label>
                  <input
                    className="input mono"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>
              )}

              <div
                style={{
                  padding: "12px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--bg-kasavu)",
                  border: "1px solid var(--border-hairline)",
                  display: "grid",
                  gap: "10px",
                }}
              >
                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--ink-muted)" }}>
                  Change Password (optional)
                </div>
                <input
                  className="input"
                  type="password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <input
                  className="input"
                  type="password"
                  placeholder="New password (min 6 chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              {error && (
                <div className="pill pill-terracotta" style={{ borderRadius: "var(--radius-sm)" }}>
                  {error}
                </div>
              )}
              {success && (
                <div className="pill pill-leaf" style={{ borderRadius: "var(--radius-sm)" }}>
                  <CheckCircle2 size={14} /> {success}
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={saving}
                className="btn btn-primary"
              >
                {saving ? "Saving..." : "Save Profile Changes"}
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
