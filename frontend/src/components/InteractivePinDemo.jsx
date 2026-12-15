import { useRef, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle2, KeyRound, RotateCcw } from "lucide-react";

const DEMO_PIN = "4829";

export function InteractivePinDemo() {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [status, setStatus] = useState("idle"); // idle | verified | error
  const boxRefs = useRef([]);

  const handleDigit = (idx, val) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    setStatus("idle");

    if (clean && idx < 3) {
      boxRefs.current[idx + 1]?.focus();
    }
    if (next.every((d) => d !== "")) {
      setStatus(next.join("") === DEMO_PIN ? "verified" : "error");
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      boxRefs.current[idx - 1]?.focus();
    }
  };

  const fillDemoPin = () => {
    setDigits(["4", "8", "2", "9"]);
    setStatus("verified");
  };

  const resetDemo = () => {
    setDigits(["", "", "", ""]);
    setStatus("idle");
    boxRefs.current[0]?.focus();
  };

  return (
    <div
      className="card-tinted scroll-card"
      style={{
        padding: "22px 24px",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "18px",
        borderColor: status === "verified" ? "var(--green-leaf)" : "var(--gold-kasavu)",
      }}
    >
      <div style={{ maxWidth: "460px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
          <span className="radar-dot" />
          <span className="mono" style={{ fontSize: "0.74rem", fontWeight: 700, color: "var(--gold-kasavu)" }}>
            INTERACTIVE GATE PREVIEW · TRY IT NOW
          </span>
        </div>
        <h3 style={{ fontSize: "1.12rem", marginBottom: "4px" }}>
          Test the 4-Digit Venue PIN Check-In
        </h3>
        <p style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
          Type <span className="mono" style={{ fontWeight: 700, color: "var(--ink-primary)" }}>4829</span> (or click Fill Demo PIN) to see how crew verify arrival at Bolgatty Palace.
        </p>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
        <div style={{ display: "flex", gap: "6px" }}>
          {[0, 1, 2, 3].map((idx) => (
            <input
              key={idx}
              ref={(el) => {
                boxRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digits[idx]}
              onChange={(e) => handleDigit(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className="input mono"
              aria-label={`Demo PIN digit ${idx + 1}`}
              style={{
                width: "42px",
                height: "44px",
                textAlign: "center",
                padding: 0,
                fontSize: "1.1rem",
                fontWeight: 700,
                borderColor:
                  status === "verified"
                    ? "var(--green-leaf)"
                    : status === "error"
                    ? "var(--spice-terracotta)"
                    : "var(--border-hairline)",
              }}
            />
          ))}
        </div>

        {status === "verified" ? (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ display: "flex", alignItems: "center", gap: "8px" }}
          >
            <span className="pill pill-leaf" style={{ padding: "8px 12px", fontSize: "0.82rem" }}>
              <CheckCircle2 size={15} /> Verified · ₹900 Unlocked
            </span>
            <button type="button" onClick={resetDemo} className="btn btn-secondary btn-sm" title="Reset Demo">
              <RotateCcw size={13} />
            </button>
          </motion.div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={fillDemoPin}
              className="btn btn-gold btn-sm"
            >
              <KeyRound size={14} /> Fill Demo PIN (4829)
            </motion.button>
            {status === "error" && (
              <span className="pill pill-terracotta">Try 4829</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
