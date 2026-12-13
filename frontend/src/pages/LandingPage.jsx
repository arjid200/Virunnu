import { useEffect, useState } from "react";
import { animate, stagger } from "animejs";
import { motion } from "motion/react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useAnimeScope } from "../hooks/useAnimeScope";
import { KasavuDivider } from "../components/KasavuDivider";
import { AnimatedCounter } from "../components/AnimatedCounter";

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
      y: [20, 0],
      duration: 520,
      delay: stagger(75),
      ease: "outExpo",
    });
  }, []);

  return (
    <div ref={heroRef}>
      {/* Hero Section */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          padding: "56px 0 40px",
        }}
      >
        {/* Subtle Nilavilakku / Banana Leaf Line Motif (0.06 opacity) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 500 500"
          fill="none"
          style={{
            position: "absolute",
            right: "-60px",
            top: "-30px",
            width: "480px",
            height: "480px",
            opacity: 0.06,
            pointerEvents: "none",
          }}
        >
          {/* Nilavilakku Brass Lamp + Banana Leaf Geometric Motif */}
          <path
            d="M250 40 C268 75, 268 105, 250 130 C232 105, 232 75, 250 40 Z"
            stroke="#143D29"
            strokeWidth="2.5"
          />
          <path
            d="M170 150 Q250 185 330 150 Q290 205 250 205 Q210 205 170 150 Z"
            stroke="#C69320"
            strokeWidth="2.5"
          />
          <line x1="250" y1="205" x2="250" y2="390" stroke="#143D29" strokeWidth="3" />
          <path
            d="M180 415 Q250 385 320 415 H180 Z"
            stroke="#143D29"
            strokeWidth="2.5"
          />
          {/* Botanical Banana Leaf Ribs */}
          <path
            d="M90 360 C110 220, 210 130, 390 100 C370 240, 270 350, 90 360 Z"
            stroke="#143D29"
            strokeWidth="1.8"
          />
          <path d="M120 340 L340 140" stroke="#143D29" strokeWidth="1.4" />
        </svg>

        <div className="container">
          <div
            className="grid-2"
            style={{ alignItems: "center", gap: "40px" }}
          >
            {/* Left Column */}
            <div>
              <div className="hero-reveal" style={{ marginBottom: "16px" }}>
                <span className="pill pill-gold">
                  <span className="ml-script">വിരുന്ന്</span> · Kerala Banquet Operations
                </span>
              </div>

              <h1
                className="hero-reveal"
                style={{
                  fontSize: "clamp(2.15rem, 4.2vw, 3.25rem)",
                  lineHeight: 1.08,
                  marginBottom: "18px",
                }}
              >
                Kerala&apos;s Catering Workforce,{" "}
                <span style={{ color: "var(--green-leaf)" }}>
                  Verified at the Venue.
                </span>
              </h1>

              <p
                className="hero-reveal"
                style={{
                  fontSize: "1.05rem",
                  color: "var(--ink-muted)",
                  maxWidth: "520px",
                  marginBottom: "26px",
                }}
              >
                From Grand Sadhyas in Kochi to Royal Nikah banquets in Thrissur —
                agencies post live shifts, crew claim slots with zero overbooking,
                verify arrival via GPS or 4-digit Venue PIN, and settle UPI wages cleanly.
              </p>

              <div
                className="hero-reveal"
                style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "28px" }}
              >
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenAuth("register", "admin")}
                >
                  Post a Catering Shift <ArrowRight size={16} />
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onOpenAuth("register", "crew")}
                >
                  Join as Event Crew
                </motion.button>
              </div>

              <div
                className="hero-reveal"
                style={{
                  display: "flex",
                  gap: "28px",
                  paddingTop: "18px",
                  borderTop: "1px solid var(--border-hairline)",
                }}
              >
                <div>
                  <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--green-leaf)" }}>
                    <AnimatedCounter value={stats.total_events} />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    Active Kerala Banquets
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--green-leaf)" }}>
                    <AnimatedCounter value={stats.active_slots} />
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    Open Crew Positions
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--gold-kasavu)" }}>
                    100%
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                    GPS / PIN Gate Verified
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Live Shift Preview Card */}
            <div id="live-shifts" className="hero-reveal">
              <div
                className="card"
                style={{
                  padding: "22px",
                  borderColor: "var(--border-hairline)",
                  boxShadow: "0 12px 32px rgba(20, 61, 41, 0.05)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "16px",
                    paddingBottom: "12px",
                    borderBottom: "1px solid var(--border-hairline)",
                  }}
                >
                  <div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "0.72rem",
                        color: "var(--gold-kasavu)",
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                      }}
                    >
                      LIVE SHIFT FEED · KERALA
                    </div>
                    <h3 style={{ fontSize: "1.08rem" }}>Upcoming Banquet Calls</h3>
                  </div>
                  <span className="pill pill-leaf">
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
                        whileHover={{ borderColor: "#C69320" }}
                        style={{
                          padding: "14px",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border-hairline)",
                          background: "var(--bg-kasavu)",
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
                            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                              {shift.title}
                            </div>
                            <div
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--ink-muted)",
                                display: "flex",
                                alignItems: "center",
                                gap: "5px",
                                marginTop: "2px",
                              }}
                            >
                              <MapPin size={13} color="var(--green-leaf)" />
                              {shift.venue_name}, {shift.city}
                            </div>
                          </div>
                          <span className="mono pill pill-gold">₹{shift.pay_amount}</span>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: "0.78rem",
                            color: "var(--ink-muted)",
                            marginBottom: "8px",
                          }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <Calendar size={12} />
                            <span className="mono">{shift.event_date}</span> ·{" "}
                            <span className="mono">
                              {shift.shift_start}–{shift.shift_end}
                            </span>
                          </span>
                          <span
                            className="mono"
                            style={{
                              fontWeight: 600,
                              color: isLow ? "var(--spice-terracotta)" : "var(--green-leaf)",
                            }}
                          >
                            {shift.booked_count}/{shift.slots_needed} filled
                          </span>
                        </div>

                        <div className="slot-bar-track">
                          <div className="slot-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                <div style={{ marginTop: "14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                    Sign in with 1-click Demo Crew to claim a shift
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenAuth("login")}
                  >
                    Open Portal
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <KasavuDivider />
      </div>

      {/* 3-Step Workflow Grid */}
      <section id="how-it-works" style={{ padding: "24px 0 40px" }}>
        <div className="container">
          <div style={{ marginBottom: "24px" }}>
            <span className="mono" style={{ fontSize: "0.76rem", color: "var(--gold-kasavu)", fontWeight: 700 }}>
              OPERATIONS WORKFLOW
            </span>
            <h2 style={{ fontSize: "1.85rem", marginTop: "4px" }}>
              Three steps from banquet call to UPI settlement
            </h2>
          </div>

          <div className="grid-3">
            {[
              {
                num: "01",
                title: "Agency Posts Banquet Shift",
                desc: "Set required headcount, Sadhya or buffet role, venue GPS coordinates, shift hours, pay rate in ₹, and auto-generate a 4-digit Venue PIN.",
                icon: Calendar,
              },
              {
                num: "02",
                title: "Crew Claims & Checks In",
                desc: "Workers claim open shifts with SQLite concurrency locks preventing overbooking, then verify arrival within 200m GPS radius or 4-digit Venue PIN.",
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
                <div
                  key={step.num}
                  className="card"
                  style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "12px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: "0.82rem",
                        fontWeight: 700,
                        color: "var(--gold-kasavu)",
                      }}
                    >
                      {step.num} /
                    </span>
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "8px",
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
                  <h3 style={{ fontSize: "1.15rem" }}>{step.title}</h3>
                  <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Role Comparison Split */}
      <section id="roles" style={{ padding: "24px 0 72px" }}>
        <div className="container">
          <div className="grid-2">
            <div className="card-leaf" style={{ padding: "28px" }}>
              <span className="pill pill-gold" style={{ marginBottom: "12px" }}>
                For Catering Agencies
              </span>
              <h3 style={{ fontSize: "1.45rem", color: "#FAF7F0", marginBottom: "12px" }}>
                Zero WhatsApp chaos on Sadhya morning
              </h3>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 20px",
                  display: "grid",
                  gap: "10px",
                  fontSize: "0.92rem",
                  color: "#E7E2D6",
                }}
              >
                {[
                  "Live headcount meters & 4-digit Venue PIN per event",
                  "GPS-verified attendance roster with worker UPI IDs",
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
                Launch Agency Dashboard
              </button>
            </div>

            <div className="card" style={{ padding: "28px" }}>
              <span className="pill pill-leaf" style={{ marginBottom: "12px" }}>
                <Users size={13} /> For Part-Time Event Crew
              </span>
              <h3 style={{ fontSize: "1.45rem", marginBottom: "12px" }}>
                Transparent shifts, verified check-in, fast UPI pay
              </h3>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 20px",
                  display: "grid",
                  gap: "10px",
                  fontSize: "0.92rem",
                  color: "var(--ink-muted)",
                }}
              >
                {[
                  "Browse Kochi, Thrissur & Ernakulam shifts with upfront ₹ pay",
                  "1-tap shift claim + Google Maps venue directions",
                  "Check in at the venue gate via GPS or 4-digit PIN",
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
                Join Crew Portal
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
