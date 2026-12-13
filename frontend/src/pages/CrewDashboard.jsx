import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { animate, stagger } from "animejs";
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  LocateFixed,
  MapPin,
  Search,
  Wallet,
} from "lucide-react";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { useAnimeScope } from "../hooks/useAnimeScope";

const TABS = [
  { id: "available", label: "Available Shifts" },
  { id: "my-shifts", label: "My Shifts & Check-In" },
  { id: "payouts", label: "Payout History" },
];

export function CrewDashboard({ user }) {
  const [activeTab, setActiveTab] = useState("available");
  const [events, setEvents] = useState([]);
  const [dashboard, setDashboard] = useState({
    summary: {
      total_paid: 0,
      pending_clearance: 0,
      shifts_completed: 0,
      upcoming_shifts: 0,
    },
    shifts: [],
  });
  const [cityFilter, setCityFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [claimingId, setClaimingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Venue Check-In State
  const [pinInputs, setPinInputs] = useState({}); // { [bookingId]: ['4','8','2','9'] }
  const [checkingInId, setCheckingInId] = useState(null);
  const [radarActiveId, setRadarActiveId] = useState(null);
  const pinBoxRefs = useRef({});

  const loadData = useCallback(async () => {
    const [evRes, dashRes] = await Promise.all([
      fetch(`/api/events?crew_id=${user.id}`),
      fetch(`/api/crew/${user.id}/dashboard`),
    ]);
    const evData = await evRes.json();
    const dashData = await dashRes.json();
    if (evRes.ok) setEvents(evData.events || []);
    if (dashRes.ok) setDashboard(dashData);
  }, [user.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const cascadeRef = useAnimeScope(() => {
    animate(".crew-card-item", {
      opacity: [0, 1],
      y: [14, 0],
      duration: 400,
      delay: stagger(55),
      ease: "outExpo",
    });
  }, [activeTab, events.length, dashboard.shifts.length]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => e.city)));
    return ["All", ...unique];
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesCity = cityFilter === "All" || ev.city === cityFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.venue_name.toLowerCase().includes(q) ||
        ev.role_type.toLowerCase().includes(q);
      return matchesCity && matchesSearch;
    });
  }, [events, cityFilter, searchQuery]);

  const handleClaimShift = async (eventId) => {
    setClaimingId(eventId);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_id: eventId, crew_id: user.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not claim shift." });
        return;
      }
      await loadData();
      setFeedback({ type: "success", text: "Shift claimed! View it in My Shifts & Check-In." });
      setActiveTab("my-shifts");
    } finally {
      setClaimingId(null);
    }
  };

  const handlePinDigit = (bookingId, idx, val) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    setPinInputs((prev) => {
      const current = prev[bookingId] ? [...prev[bookingId]] : ["", "", "", ""];
      current[idx] = clean;
      return { ...prev, [bookingId]: current };
    });
    if (clean && idx < 3) {
      pinBoxRefs.current[`${bookingId}-${idx + 1}`]?.focus();
    }
  };

  const handlePinCheckIn = async (bookingId) => {
    const digits = pinInputs[bookingId] || ["", "", "", ""];
    const pin = digits.join("");
    if (pin.length !== 4) {
      setFeedback({ type: "error", text: "Enter all 4 digits of the Venue PIN." });
      return;
    }

    setCheckingInId(bookingId);
    setRadarActiveId(bookingId);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booking_id: bookingId, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "PIN verification failed." });
        return;
      }
      await loadData();
      setFeedback({
        type: "success",
        text: "Venue check-in verified via 4-digit PIN! Wage added to Pending Clearance.",
      });
    } finally {
      setCheckingInId(null);
      setTimeout(() => setRadarActiveId(null), 1200);
    }
  };

  const handleGpsCheckIn = (bookingId) => {
    if (!navigator.geolocation) {
      setFeedback({ type: "error", text: "Browser GPS not available. Use 4-digit Venue PIN." });
      return;
    }
    setCheckingInId(bookingId);
    setRadarActiveId(bookingId);
    setFeedback({ type: "", text: "" });

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch("/api/checkin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              booking_id: bookingId,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setFeedback({ type: "error", text: data.error || "GPS check-in failed." });
            return;
          }
          await loadData();
          setFeedback({
            type: "success",
            text: `GPS Check-in verified (${data.distance_meters}m from venue)!`,
          });
        } finally {
          setCheckingInId(null);
          setTimeout(() => setRadarActiveId(null), 1200);
        }
      },
      () => {
        setCheckingInId(null);
        setRadarActiveId(null);
        setFeedback({
          type: "error",
          text: "Location permission denied. Enter the 4-digit Venue PIN from your supervisor.",
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const completedPayoutShifts = useMemo(
    () => dashboard.shifts.filter((s) => s.payout_id !== null),
    [dashboard.shifts]
  );

  return (
    <div ref={cascadeRef} className="container" style={{ padding: "28px 24px 64px" }}>
      {/* Kasavu-Green Earnings Wallet Banner */}
      <div
        className="card-leaf"
        style={{
          padding: "24px 28px",
          marginBottom: "24px",
          display: "grid",
          gridTemplateColumns: "minmax(220px, 1.2fr) repeat(3, minmax(130px, 1fr))",
          gap: "20px",
          alignItems: "center",
        }}
      >
        <div>
          <span className="pill pill-gold" style={{ marginBottom: "8px" }}>
            <Wallet size={12} /> Crew Earnings Wallet
          </span>
          <h1 style={{ fontSize: "1.55rem", color: "#FAF7F0" }}>{user.name}</h1>
          <div className="mono" style={{ fontSize: "0.82rem", color: "#D6D1C4", marginTop: "4px" }}>
            UPI: {user.upi_id || "Not set"}
          </div>
        </div>

        <div>
          <div style={{ fontSize: "0.76rem", color: "#C9C5B8" }}>Total Paid</div>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, color: "#FAF7F0" }}>
            <AnimatedCounter value={dashboard.summary.total_paid} prefix="₹" />
          </div>
        </div>

        <div>
          <div style={{ fontSize: "0.76rem", color: "#C9C5B8" }}>Pending Clearance</div>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, color: "#F6EBD0" }}>
            <AnimatedCounter value={dashboard.summary.pending_clearance} prefix="₹" />
          </div>
        </div>

        <div>
          <div style={{ fontSize: "0.76rem", color: "#C9C5B8" }}>Shifts Completed</div>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, color: "#FAF7F0" }}>
            <AnimatedCounter value={dashboard.summary.shifts_completed} />
          </div>
        </div>
      </div>

      {/* Animated layoutId Tabs */}
      <div
        style={{
          display: "flex",
          gap: "24px",
          borderBottom: "1px solid var(--border-hairline)",
          marginBottom: "22px",
          overflowX: "auto",
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                position: "relative",
                background: "none",
                border: "none",
                padding: "10px 4px 12px",
                cursor: "pointer",
                fontWeight: isActive ? 700 : 500,
                fontSize: "0.95rem",
                color: isActive ? "var(--green-leaf)" : "var(--ink-muted)",
                whiteSpace: "nowrap",
              }}
            >
              {tab.label}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: "-1px",
                    height: "2.5px",
                    background: "var(--gold-kasavu)",
                    borderRadius: "2px",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {feedback.text && (
        <div
          className={`pill ${feedback.type === "error" ? "pill-terracotta" : "pill-leaf"}`}
          style={{
            width: "100%",
            padding: "10px 14px",
            borderRadius: "var(--radius-md)",
            marginBottom: "18px",
            fontSize: "0.86rem",
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Tab 1: Available Shifts */}
      {activeTab === "available" && (
        <div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "18px",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {cities.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCityFilter(c)}
                  className={`btn btn-sm ${
                    cityFilter === c ? "btn-primary" : "btn-secondary"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div style={{ position: "relative", minWidth: "240px" }}>
              <Search
                size={15}
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--ink-muted)",
                }}
              />
              <input
                className="input"
                placeholder="Search venue, role, title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: "32px" }}
              />
            </div>
          </div>

          <div className="grid-2">
            {filteredEvents.map((ev) => {
              const pct = Math.min(100, Math.round((ev.booked_count / ev.slots_needed) * 100));
              const isFull = ev.remaining_slots <= 0;
              const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${ev.lat},${ev.lng}`;

              return (
                <motion.div
                  key={ev.id}
                  whileHover={{ borderColor: "#C69320" }}
                  className="card crew-card-item"
                  style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                    <div>
                      <span className="pill pill-gold" style={{ marginBottom: "6px" }}>
                        {ev.role_type}
                      </span>
                      <h3 style={{ fontSize: "1.12rem" }}>{ev.title}</h3>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="mono" style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--green-leaf)" }}>
                        ₹{ev.pay_amount}
                      </div>
                      <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>per shift</div>
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: "5px", fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <MapPin size={14} color="var(--green-leaf)" />
                        {ev.venue_name}, {ev.city}
                      </span>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          color: "var(--green-leaf)",
                          fontWeight: 600,
                          fontSize: "0.78rem",
                        }}
                      >
                        Maps <ExternalLink size={12} />
                      </a>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <Calendar size={14} />
                        <span className="mono">{ev.event_date}</span>
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <Clock size={14} />
                        <span className="mono">
                          {ev.shift_start} – {ev.shift_end}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.78rem",
                        marginBottom: "6px",
                      }}
                    >
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {ev.remaining_slots} slots remaining
                      </span>
                      <span className="mono" style={{ color: "var(--ink-muted)" }}>
                        {ev.booked_count}/{ev.slots_needed}
                      </span>
                    </div>
                    <div className="slot-bar-track">
                      <div className="slot-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    disabled={ev.already_booked || isFull || claimingId === ev.id}
                    onClick={() => handleClaimShift(ev.id)}
                    className={`btn ${ev.already_booked ? "btn-secondary" : "btn-primary"}`}
                    style={{ marginTop: "auto" }}
                  >
                    {ev.already_booked
                      ? "Claimed ✓"
                      : isFull
                      ? "Slots Full"
                      : claimingId === ev.id
                      ? "Claiming..."
                      : "Claim Shift"}
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: My Shifts & Venue Check-In */}
      {activeTab === "my-shifts" && (
        <div style={{ display: "grid", gap: "16px" }}>
          {dashboard.shifts.length === 0 ? (
            <div className="card" style={{ padding: "32px", textAlign: "center", color: "var(--ink-muted)" }}>
              You haven&apos;t claimed any shifts yet. Browse Available Shifts to get started.
            </div>
          ) : (
            dashboard.shifts.map((s) => {
              const isVerified = Boolean(s.check_in_time);
              const digits = pinInputs[s.booking_id] || ["", "", "", ""];

              return (
                <div
                  key={s.booking_id}
                  className="card crew-card-item"
                  style={{
                    padding: "20px",
                    borderColor: isVerified ? "var(--border-hairline)" : "var(--gold-kasavu)",
                    background: isVerified ? "var(--surface-card)" : "#FFFDF7",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "12px",
                      marginBottom: "14px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                        {!isVerified && <span className="radar-dot" />}
                        <span className={`pill ${isVerified ? "pill-leaf" : "pill-terracotta"}`}>
                          {isVerified
                            ? `Checked In (${s.verified_by.toUpperCase()})`
                            : "Venue Gate Check-In Ready"}
                        </span>
                        <span className="pill pill-muted mono">{s.event_date}</span>
                      </div>
                      <h3 style={{ fontSize: "1.18rem" }}>{s.title}</h3>
                      <div style={{ fontSize: "0.85rem", color: "var(--ink-muted)", marginTop: "3px" }}>
                        {s.role_type} · {s.venue_name}, {s.city} ·{" "}
                        <span className="mono">
                          {s.shift_start}–{s.shift_end}
                        </span>
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div className="mono" style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--green-leaf)" }}>
                        ₹{s.pay_amount}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                        {s.payout_status ? `Payout: ${s.payout_status.toUpperCase()}` : "Verify to unlock payout"}
                      </div>
                    </div>
                  </div>

                  {!isVerified ? (
                    <div
                      style={{
                        padding: "16px",
                        borderRadius: "var(--radius-md)",
                        background: "var(--bg-kasavu)",
                        border: "1px solid var(--border-hairline)",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "16px",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "4px" }}>
                          Verify Arrival at Venue Gate
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                          Use GPS within 200m of venue or enter the 4-digit PIN (Demo PIN: <span className="mono">4829</span>).
                        </div>
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          disabled={checkingInId === s.booking_id}
                          onClick={() => handleGpsCheckIn(s.booking_id)}
                          className="btn btn-primary btn-sm"
                          style={{
                            position: "relative",
                            boxShadow:
                              radarActiveId === s.booking_id
                                ? "0 0 0 6px rgba(200, 75, 40, 0.22)"
                                : "none",
                          }}
                        >
                          <LocateFixed size={15} /> Verify via GPS
                        </motion.button>

                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          {[0, 1, 2, 3].map((idx) => (
                            <input
                              key={idx}
                              ref={(el) => {
                                pinBoxRefs.current[`${s.booking_id}-${idx}`] = el;
                              }}
                              type="text"
                              inputMode="numeric"
                              maxLength={1}
                              value={digits[idx]}
                              onChange={(e) => handlePinDigit(s.booking_id, idx, e.target.value)}
                              className="input mono"
                              style={{
                                width: "38px",
                                height: "38px",
                                textAlign: "center",
                                padding: 0,
                                fontWeight: 700,
                                fontSize: "1rem",
                              }}
                            />
                          ))}
                          <motion.button
                            whileTap={{ scale: 0.98 }}
                            type="button"
                            disabled={checkingInId === s.booking_id}
                            onClick={() => handlePinCheckIn(s.booking_id)}
                            className="btn btn-gold btn-sm"
                          >
                            <KeyRound size={14} /> Verify PIN
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "0.84rem",
                        color: "var(--green-leaf)",
                        fontWeight: 600,
                      }}
                    >
                      <CheckCircle2 size={16} />
                      <span>
                        Check-in recorded at <span className="mono">{s.check_in_time}</span>
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Payout History */}
      {activeTab === "payouts" && (
        <div className="card" style={{ overflow: "hidden" }}>
          <div className="editorial-table-wrap">
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Event &amp; Venue</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>UPI Transaction Ref</th>
                </tr>
              </thead>
              <tbody>
                {completedPayoutShifts.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "32px", color: "var(--ink-muted)" }}>
                      Complete a venue check-in to see your payout ledger here.
                    </td>
                  </tr>
                ) : (
                  completedPayoutShifts.map((s) => (
                    <tr key={s.booking_id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.title}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          {s.venue_name}, {s.city}
                        </div>
                      </td>
                      <td className="mono">{s.event_date}</td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        ₹{s.payout_amount}
                      </td>
                      <td>
                        {s.payout_status === "paid" ? (
                          <span className="pill pill-leaf">Paid</span>
                        ) : (
                          <span className="pill pill-gold">Pending</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: "0.82rem" }}>
                        {s.transaction_ref || "Awaiting agency settlement"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 820px) {
          .card-leaf {
            grid-template-columns: 1fr 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
