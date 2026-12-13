import { useEffect, useState } from "react";
import { animate, stagger } from "animejs";
import { motion } from "motion/react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  KeyRound,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useAnimeScope } from "../hooks/useAnimeScope";
import { KasavuDivider } from "../components/KasavuDivider";
import { AnimatedCounter } from "../components/AnimatedCounter";

const KERALA_HUBS = [
  "KOCHI",
  "THRISSUR",
  "ERNAKULAM",
  "KAKKANAD",
  "KOZHIKODE",
  "THIRUVANANTHAPURAM",
];

export function LandingPage({ onOpenAuth }) {
  const [stats, setStats] = useState({
    total_events: 4,
    active_slots: 45,
    booked_slots: 3,
    registered_crew: 4,
    featured_shifts: [],
  });

  useEffect(() => {
    fetch("/api/public-stats")
      .then((r) => r.json())
      .then((data) => {
        if (data && Array.isArray(data.featured_shifts)) {
          setStats(data);
        }
      })
      .catch(() => {});
  }, []);

  const heroRef = useAnimeScope(() => {
    animate(".hero-reveal", {
      opacity: [0, 1],
      y: [22, 0],
      duration: 540,
      delay: stagger(70),
      ease: "outExpo",
    });

    const scrollCards = document.querySelectorAll(".scroll-card");
    scrollCards.forEach((el) => {
      el.style.opacity = "0";
    });

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target);
        if (visible.length > 0) {
          animate(visible, {
            opacity: [0, 1],
            y: [24, 0],
            duration: 520,
            delay: stagger(85),
            ease: "outExpo",
          });
          visible.forEach((el) => observer.unobserve(el));
        }
      },
      { threshold: 0.15 }
    );

    scrollCards.forEach((el) => observer.observe(el));
  }, []);

  return (
    <div ref={heroRef}>
      {/* Hero Section */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          padding: "52px 0 44px",
          background:
            "radial-gradient(circle at 82% 28%, rgba(198, 147, 32, 0.12) 0%, rgba(250, 247, 240, 0) 52%)",
        }}
      >
        {/* Subtle Nilavilakku / Banana Leaf Line Motif */}
        <svg
          aria-hidden="true"
          className="nilavilakku-float"
          viewBox="0 0 500 500"
          fill="none"
          style={{
            position: "absolute",
            right: "-40px",
            top: "-20px",
            width: "520px",
            height: "520px",
            opacity: 0.08,
            pointerEvents: "none",
          }}
        >
          <path
            d="M250 36 C270 74, 270 106, 250 132 C230 106, 230 74, 250 36 Z"
            stroke="#C69320"
            strokeWidth="2.8"
          />
          <path
            d="M168 150 Q250 188 332 150 Q290 206 250 206 Q210 206 168 150 Z"
            stroke="#C69320"
            strokeWidth="2.5"
          />
          <line x1="250" y1="206" x2="250" y2="392" stroke="#143D29" strokeWidth="3" />
          <path
            d="M178 418 Q250 385 322 418 H178 Z"
            stroke="#143D29"
            strokeWidth="2.5"
          />
          <path
            d="M84 364 C106 218, 212 126, 396 96 C374 242, 270 354, 84 364 Z"
            stroke="#143D29"
            strokeWidth="1.8"
          />
          <path d="M118 342 L344 136" stroke="#143D29" strokeWidth="1.4" />
        </svg>

        <div className="container">
          <div
            className="grid-2"
            style={{ alignItems: "center", gap: "44px" }}
          >
            {/* Left Column: High-Impact Editorial Copy */}
            <div>
              <div className="hero-reveal" style={{ marginBottom: "16px", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <span className="pill pill-gold" style={{ fontSize: "0.78rem", padding: "5px 12px" }}>
                  <span className="ml-script">വിരുന്ന്</span> · Kerala Banquet Operations
                </span>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                  v1.0 · LIVE DISPATCH
                </span>
              </div>

              <h1
                className="hero-reveal"
                style={{
                  fontSize: "clamp(2.4rem, 4.8vw, 3.65rem)",
                  lineHeight: 1.04,
                  marginBottom: "20px",
                  fontWeight: 800,
                }}
              >
                Kerala&apos;s Catering Workforce,{" "}
                <span
                  style={{
                    color: "var(--green-leaf)",
                    display: "inline-block",
                    borderBottom: "3px solid var(--gold-kasavu)",
                    paddingBottom: "2px",
                  }}
                >
                  Verified at the Venue.
                </span>
              </h1>

              <p
                className="hero-reveal"
                style={{
                  fontSize: "1.06rem",
                  color: "var(--ink-muted)",
                  maxWidth: "520px",
                  marginBottom: "28px",
                  lineHeight: 1.62,
                }}
              >
                From Grand Sadhyas in Kochi to Royal Nikah banquets in Thrissur —
                agencies post live shifts, crew claim slots with zero overbooking,
                verify arrival with a <strong style={{ color: "var(--ink-primary)" }}>4-digit Venue PIN</strong>, and settle UPI wages cleanly.
              </p>

              <div
                className="hero-reveal"
                style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "30px" }}
              >
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: "12px 22px", fontSize: "0.95rem" }}
                  onClick={() => onOpenAuth("register", "admin")}
                >
                  Post a Catering Shift <ArrowRight size={17} />
                </motion.button>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: "12px 22px", fontSize: "0.95rem" }}
                  onClick={() => onOpenAuth("register", "crew")}
                >
                  Join as Event Crew
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  className="btn btn-gold"
                  style={{ padding: "12px 18px", fontSize: "0.9rem" }}
                  onClick={() => onOpenAuth("login")}
                >
                  <Sparkles size={15} /> Try 1-Click Demo
                </motion.button>
              </div>

              {/* KPI Telemetry Bar */}
              <div
                className="hero-reveal hero-kpi-grid"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "16px",
                  padding: "16px 18px",
                  background: "var(--surface-card)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "var(--radius-md)",
                }}
              >
                <div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--green-leaf)" }}>
                    <AnimatedCounter value={stats.total_events} />
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)", fontWeight: 500 }}>
                    Active Banquets
                  </div>
                </div>
                <div className="hero-kpi-divider" style={{ borderLeft: "1px solid var(--border-hairline)", paddingLeft: "16px" }}>
                  <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--green-leaf)" }}>
                    <AnimatedCounter value={stats.active_slots} />
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)", fontWeight: 500 }}>
                    Open Crew Slots
                  </div>
                </div>
                <div className="hero-kpi-divider" style={{ borderLeft: "1px solid var(--border-hairline)", paddingLeft: "16px" }}>
                  <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 800, color: "var(--gold-kasavu)" }}>
                    ₹750–950
                  </div>
                  <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)", fontWeight: 500 }}>
                    Shift Payout Range
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: High-Contrast Banana Leaf Live Dispatch Console */}
            <div id="live-shifts" className="hero-reveal">
              <div
                className="card-leaf"
                style={{
                  padding: "24px",
                  border: "1px solid rgba(198, 147, 32, 0.45)",
                  boxShadow: "0 24px 48px rgba(20, 61, 41, 0.16)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "16px",
                    paddingBottom: "14px",
                    borderBottom: "1px solid rgba(250, 247, 240, 0.14)",
                  }}
                >
                  <div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "0.72rem",
                        color: "#E8C364",
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                      }}
                    >
                      LIVE SHIFT FEED · KERALA
                    </div>
                    <h3 style={{ fontSize: "1.15rem", color: "#FAF7F0", marginTop: "2px" }}>
                      Upcoming Banquet Calls
                    </h3>
                  </div>
                  <span
                    className="pill"
                    style={{
                      background: "rgba(250, 247, 240, 0.1)",
                      color: "#FAF7F0",
                      borderColor: "rgba(198, 147, 32, 0.45)",
                    }}
                  >
                    <span className="radar-dot" style={{ width: "7px", height: "7px" }} />
                    Live
                  </span>
                </div>

                <div style={{ display: "grid", gap: "12px" }}>
                  {stats.featured_shifts.map((shift) => {
                    const pct = Math.min(
                      100,
                      Math.round((shift.booked_count / shift.slots_needed) * 100)
                    );
                    const isLow = shift.remaining_slots <= 3;

                    return (
                      <motion.div
                        key={shift.id}
                        whileHover={{ y: -2, borderColor: "#C69320" }}
                        style={{
                          padding: "14px 16px",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid rgba(250, 247, 240, 0.14)",
                          background: "rgba(255, 255, 255, 0.06)",
                          transition: "border-color 180ms ease",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: "10px",
                            marginBottom: "6px",
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: "0.97rem", color: "#FAF7F0" }}>
                              {shift.title}
                            </div>
                            <div
                              style={{
                                fontSize: "0.8rem",
                                color: "#D2CEC2",
                                display: "flex",
                                alignItems: "center",
                                gap: "5px",
                                marginTop: "2px",
                              }}
                            >
                              <MapPin size={13} color="#E8C364" />
                              {shift.venue_name}, {shift.city}
                            </div>
                          </div>
                          <span
                            className="mono pill"
                            style={{
                              background: "#C69320",
                              color: "#121513",
                              fontWeight: 700,
                            }}
                          >
                            ₹{shift.pay_amount}
                          </span>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: "0.78rem",
                            color: "#C9C5B8",
                            marginBottom: "8px",
                          }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <Calendar size={12} color="#E8C364" />
                            <span className="mono">{shift.event_date}</span> ·{" "}
                            <span className="mono">
                              {shift.shift_start}–{shift.shift_end}
                            </span>
                          </span>
                          <span
                            className="mono"
                            style={{
                              fontWeight: 700,
                              color: isLow ? "#F6A68E" : "#E8C364",
                            }}
                          >
                            {shift.booked_count}/{shift.slots_needed} filled
                          </span>
                        </div>

                        <div
                          style={{
                            width: "100%",
                            height: "6px",
                            background: "rgba(250, 247, 240, 0.12)",
                            borderRadius: "999px",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.max(8, pct)}%`,
                              height: "100%",
                              background: "#C69320",
                              borderRadius: "999px",
                              transition: "width 380ms cubic-bezier(0.22, 1, 0.36, 1)",
                            }}
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                <div
                  style={{
                    marginTop: "16px",
                    paddingTop: "14px",
                    borderTop: "1px solid rgba(250, 247, 240, 0.14)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <span style={{ fontSize: "0.8rem", color: "#D2CEC2" }}>
                    Demo PIN today: <span className="mono" style={{ color: "#E8C364", fontWeight: 700 }}>4829</span>
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => onOpenAuth("login")}
                  >
                    Claim Shift in Portal <ArrowRight size={14} />
                  </motion.button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kerala Hubs Ticker Strip */}
      <div
        style={{
          borderTop: "1px solid var(--border-hairline)",
          borderBottom: "1px solid var(--border-hairline)",
          background: "var(--surface-tinted)",
          padding: "12px 0",
          overflowX: "auto",
        }}
      >
        <div
          className="container mono"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
            fontSize: "0.76rem",
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: "var(--green-leaf)",
            whiteSpace: "nowrap",
          }}
        >
          {KERALA_HUBS.map((city, idx) => (
            <span key={city} style={{ display: "inline-flex", alignItems: "center", gap: "18px" }}>
              <span>{city}</span>
              {idx < KERALA_HUBS.length - 1 && (
                <span style={{ color: "var(--gold-kasavu)" }}>◆</span>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="container">
        <KasavuDivider />
      </div>

      {/* 3-Step Workflow Grid */}
      <section id="how-it-works" style={{ padding: "18px 0 40px" }}>
        <div className="container">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <div>
              <span className="mono" style={{ fontSize: "0.76rem", color: "var(--gold-kasavu)", fontWeight: 700 }}>
                OPERATIONS WORKFLOW
              </span>
              <h2 style={{ fontSize: "1.95rem", marginTop: "4px" }}>
                Three steps from banquet call to UPI settlement
              </h2>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <span className="pill pill-leaf">
                <ShieldCheck size={13} /> Zero Overbooking
              </span>
              <span className="pill pill-gold">
                <KeyRound size={13} /> 4-Digit Venue PIN
              </span>
            </div>
          </div>

          <div className="grid-3">
            {[
              {
                num: "01",
                title: "Agency Posts Banquet Shift",
                desc: "Set required headcount, Sadhya or buffet role, venue, shift hours, pay rate in ₹, and auto-generate a 4-digit Venue PIN.",
                icon: Calendar,
              },
              {
                num: "02",
                title: "Crew Claims & Checks In",
                desc: "Workers claim open shifts with SQLite concurrency locks preventing overbooking, then verify arrival at the venue with the 4-digit PIN.",
                icon: ShieldCheck,
              },
              {
                num: "03",
                title: "Instant Payout Ledger",
                desc: "Verified check-in automatically creates a pending wage entry linked to the worker's UPI ID. Agencies settle and export clean CSV wage sheets.",
                icon: Wallet,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  whileHover={{ y: -4, borderColor: "#C69320" }}
                  transition={{ duration: 0.2 }}
                  className="card scroll-card"
                  style={{
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    borderTop: "3px solid var(--gold-kasavu)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      className="mono pill pill-gold"
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 700,
                      }}
                    >
                      STEP {step.num}
                    </span>
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "9px",
                        background: "var(--surface-tinted)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--green-leaf)",
                      }}
                    >
                      <Icon size={18} />
                    </div>
                  </div>
                  <h3 style={{ fontSize: "1.18rem" }}>{step.title}</h3>
                  <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Role Comparison Split */}
      <section id="roles" style={{ padding: "20px 0 72px" }}>
        <div className="container">
          <div className="grid-2">
            <motion.div
              whileHover={{ y: -3 }}
              className="card-leaf scroll-card"
              style={{
                padding: "30px",
                border: "1px solid rgba(198, 147, 32, 0.35)",
              }}
            >
              <span className="pill pill-gold" style={{ marginBottom: "12px" }}>
                For Catering Agencies
              </span>
              <h3 style={{ fontSize: "1.5rem", color: "#FAF7F0", marginBottom: "12px" }}>
                Zero WhatsApp chaos on Sadhya morning
              </h3>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 22px",
                  display: "grid",
                  gap: "10px",
                  fontSize: "0.92rem",
                  color: "#E7E2D6",
                }}
              >
                {[
                  "Live headcount meters & 4-digit Venue PIN per event",
                  "PIN-verified attendance roster with worker UPI IDs",
                  "1-click UPI reference settlement & CSV wage export",
                ].map((item) => (
                  <li key={item} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <CheckCircle2 size={16} color="#C69320" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => onOpenAuth("register", "admin")}
              >
                Launch Agency Dashboard <ArrowRight size={15} />
              </button>
            </motion.div>

            <motion.div
              whileHover={{ y: -3, borderColor: "#C69320" }}
              className="card scroll-card"
              style={{ padding: "30px" }}
            >
              <span className="pill pill-leaf" style={{ marginBottom: "12px" }}>
                <Users size={13} /> For Part-Time Event Crew
              </span>
              <h3 style={{ fontSize: "1.5rem", marginBottom: "12px" }}>
                Transparent shifts, verified check-in, fast UPI pay
              </h3>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 22px",
                  display: "grid",
                  gap: "10px",
                  fontSize: "0.92rem",
                  color: "var(--ink-muted)",
                }}
              >
                {[
                  "Browse Kochi, Thrissur & Ernakulam shifts with upfront ₹ pay",
                  "1-tap shift claim + Google Maps venue directions",
                  "Check in at the venue gate with a 4-digit PIN",
                ].map((item) => (
                  <li key={item} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <CheckCircle2 size={16} color="var(--green-leaf)" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenAuth("register", "crew")}
              >
                Join Crew Portal <ArrowRight size={15} />
              </button>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
