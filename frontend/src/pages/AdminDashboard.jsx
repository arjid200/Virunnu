import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { animate, stagger } from "animejs";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { useAnimeScope } from "../hooks/useAnimeScope";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export function AdminDashboard({ user, token, onUnauthorized }) {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [roster, setRoster] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [showTeamPanel, setShowTeamPanel] = useState(false);
  const [reviewingMemberId, setReviewingMemberId] = useState(null);
  const [confirmRemoveMemberId, setConfirmRemoveMemberId] = useState(null);
  const [confirmDeclineMemberId, setConfirmDeclineMemberId] = useState(null);
  const [confirmRemoveBookingId, setConfirmRemoveBookingId] = useState(null);
  const [removingBookingId, setRemovingBookingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Payout inline state: { [payoutId]: txRef }
  const [txRefs, setTxRefs] = useState({});
  const [bonusAmounts, setBonusAmounts] = useState({});
  const [payingId, setPayingId] = useState(null);
  const [payingAll, setPayingAll] = useState(false);
  const [confirmPayAll, setConfirmPayAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");
  const [editingEventId, setEditingEventId] = useState(null);
  const [rosterSearch, setRosterSearch] = useState("");
  const [teamSearch, setTeamSearch] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  // Create Event Form
  const [form, setForm] = useState({
    title: "",
    role_type: "Sadhya Leaf Server",
    venue_name: "",
    city: "Kochi",
    lat: "9.9894",
    lng: "76.2683",
    event_date: new Date().toISOString().slice(0, 10),
    shift_start: "09:00",
    shift_end: "16:30",
    slots_needed: "10",
    pay_amount: "900",
    dress_code: "Kasavu Mundu & White Shirt",
    work_notes: "Report 20 mins early · Meals provided",
    audience: "public",
  });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const authHeaders = useMemo(
    () => ({ Authorization: `Bearer ${token}` }),
    [token]
  );

  const fetchEvents = useCallback(async () => {
    try {
      const [evRes, memRes] = await Promise.all([
        fetch("/api/events", { headers: authHeaders }),
        fetch("/api/admin/members", { headers: authHeaders }),
      ]);
      if (evRes.status === 401 || memRes.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await evRes.json();
      const memData = await memRes.json();
      const list = data.events || [];
      setEvents(list);
      if (memRes.ok) {
        setTeamMembers(memData.members || []);
      }
      if (list.length > 0) {
        setSelectedEventId((prev) => prev || list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [authHeaders, onUnauthorized]);

  const fetchRoster = useCallback(async (eventId) => {
    if (!eventId) return;
    const res = await fetch(`/api/events/${eventId}/roster`, {
      headers: authHeaders,
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    const data = await res.json();
    if (res.ok) {
      setRoster(data.roster || []);
    }
  }, [authHeaders, onUnauthorized]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (selectedEventId) {
      fetchRoster(selectedEventId);
    }
  }, [selectedEventId, fetchRoster]);

  useEffect(() => {
    if (!statusBanner) return undefined;
    const t = setTimeout(() => setStatusBanner(""), 4500);
    return () => clearTimeout(t);
  }, [statusBanner]);

  const cascadeRef = useAnimeScope(() => {
    if (events.length > 0) {
      animate(".admin-event-card", {
        opacity: [0, 1],
        y: [14, 0],
        duration: 420,
        delay: stagger(55),
        ease: "outExpo",
      });
    }
  }, [events.length]);

  const totalConfirmedCrew = useMemo(
    () => events.reduce((acc, ev) => acc + (ev.booked_count || 0), 0),
    [events]
  );

  const pendingPayoutTotal = useMemo(
    () =>
      roster
        .filter((r) => r.payout_status === "pending")
        .reduce((acc, r) => acc + (r.payout_amount || 0), 0),
    [roster]
  );

  const pendingMembersCount = useMemo(
    () => teamMembers.filter((m) => m.status === "pending").length,
    [teamMembers]
  );

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const handleCopyCode = () => {
    const code = user.agency_code || "KERALA26";
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const copyText = (e, key, value, label) => {
    e.stopPropagation();
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setStatusBanner(`Copied ${label}: ${value}`);
    setTimeout(() => setCopiedKey(""), 1600);
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (r) =>
        r.crew_name.toLowerCase().includes(q) ||
        r.crew_phone.toLowerCase().includes(q) ||
        (r.upi_id || "").toLowerCase().includes(q)
    );
  }, [roster, rosterSearch]);

  const filteredTeamMembers = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return teamMembers;
    return teamMembers.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.latest_role || "").toLowerCase().includes(q)
    );
  }, [teamMembers, teamSearch]);

  const openCreateDrawer = () => {
    setEditingEventId(null);
    setFormError("");
    setForm({
      title: "",
      role_type: "Sadhya Leaf Server",
      venue_name: "",
      city: "Kochi",
      lat: "9.9894",
      lng: "76.2683",
      event_date: new Date().toISOString().slice(0, 10),
      shift_start: "09:00",
      shift_end: "16:30",
      slots_needed: "10",
      pay_amount: "900",
      dress_code: "Kasavu Mundu & White Shirt",
      work_notes: "Report 20 mins early · Meals provided",
      audience: "public",
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (e, ev) => {
    e.stopPropagation();
    setEditingEventId(ev.id);
    setFormError("");
    setForm({
      title: ev.title,
      role_type: ev.role_type,
      venue_name: ev.venue_name,
      city: ev.city,
      lat: String(ev.lat ?? "9.9894"),
      lng: String(ev.lng ?? "76.2683"),
      event_date: ev.event_date,
      shift_start: ev.shift_start,
      shift_end: ev.shift_end,
      slots_needed: String(ev.slots_needed),
      pay_amount: String(ev.pay_amount),
      dress_code: ev.dress_code || "Kasavu Mundu & White Shirt",
      work_notes: ev.work_notes || "Report 20 mins early · Meals provided",
      audience: ev.audience || "public",
    });
    setDrawerOpen(true);
  };

  const handleToggleEventStatus = async (e, ev) => {
    e.stopPropagation();
    const nextStatus = ev.status === "open" ? "completed" : "open";
    const res = await fetch(`/api/events/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (res.ok) {
      await fetchEvents();
      setStatusBanner(
        nextStatus === "completed"
          ? `Marked "${ev.title}" as Completed.`
          : `Reopened "${ev.title}" for bookings.`
      );
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setFormError("");
    setCreating(true);
    try {
      const url = editingEventId ? `/api/events/${editingEventId}` : "/api/events";
      const method = editingEventId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({
          ...form,
          slots_needed: Number(form.slots_needed),
          pay_amount: Number(form.pay_amount),
          lat: Number(form.lat),
          lng: Number(form.lng),
        }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not save event.");
        return;
      }
      await fetchEvents();
      setSelectedEventId(data.event.id);
      setDrawerOpen(false);
      setStatusBanner(
        editingEventId
          ? `Updated "${data.event.title}".`
          : `Created "${data.event.title}" · Venue PIN: ${data.event.venue_pin}`
      );
      setEditingEventId(null);
    } finally {
      setCreating(false);
    }
  };

  const handleMarkPaid = async (payoutId, isDemo = false) => {
    const ref = isDemo
      ? `UPIDEMO${Math.floor(100000 + Math.random() * 900000)}`
      : (txRefs[payoutId] || "").trim() || `UPI${Date.now().toString().slice(-8)}`;
    const bonus = Math.max(0, Number(bonusAmounts[payoutId] || 0));
    setPayingId(payoutId);
    try {
      const res = await fetch(`/api/payouts/${payoutId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ transaction_ref: ref, bonus_amount: bonus }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (res.ok) {
        await fetchRoster(selectedEventId);
        setStatusBanner(
          bonus > 0
            ? `Payout settled (+₹${bonus} bonus) with UPI Ref ${ref}`
            : `Payout settled with UPI Ref ${ref}`
        );
      }
    } finally {
      setPayingId(null);
    }
  };

  const handlePayAllPending = async () => {
    if (!selectedEventId || pendingPayoutTotal <= 0) return;
    setPayingAll(true);
    try {
      const res = await fetch(`/api/events/${selectedEventId}/pay-all`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({}),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setConfirmPayAll(false);
        await fetchRoster(selectedEventId);
        setStatusBanner(
          `Settled ${data.paid_count} pending payout(s) totaling ₹${data.total_settled} (Batch Ref: ${data.transaction_ref})`
        );
      }
    } finally {
      setPayingAll(false);
    }
  };

  const handleExportCsv = async (e, eventId) => {
    e.stopPropagation();
    const res = await fetch(`/api/events/${eventId}/export-csv`, {
      headers: authHeaders,
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `virunnu_event_${eventId}_wages.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteEvent = async (e, eventId, title) => {
    e.stopPropagation();
    const res = await fetch(`/api/events/${eventId}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    if (res.status === 401) {
      onUnauthorized?.();
      return;
    }
    if (res.ok) {
      setConfirmDeleteId(null);
      if (selectedEventId === eventId) {
        setSelectedEventId(null);
        setRoster([]);
      }
      await fetchEvents();
      setStatusBanner(`Deleted event "${title}".`);
    }
  };

  const handleReviewMember = async (membershipId, action, name) => {
    setReviewingMemberId(membershipId);
    try {
      const res = await fetch(`/api/admin/members/${membershipId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ action }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      if (res.ok) {
        setConfirmRemoveMemberId(null);
        setConfirmDeclineMemberId(null);
        await fetchEvents();
        setStatusBanner(
          action === "approve"
            ? `Approved ${name} into your agency team.`
            : action === "remove"
            ? `Removed ${name} from your agency team.`
            : `Declined ${name}'s join request.`
        );
      }
    } finally {
      setReviewingMemberId(null);
    }
  };

  const handleRemoveFromRoster = async (bookingId, crewName) => {
    if (!selectedEventId) return;
    setRemovingBookingId(bookingId);
    try {
      const res = await fetch(
        `/api/events/${selectedEventId}/bookings/${bookingId}`,
        { method: "DELETE", headers: authHeaders }
      );
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setStatusBanner(data.error || "Could not remove crew member.");
        return;
      }
      setConfirmRemoveBookingId(null);
      await Promise.all([fetchEvents(), fetchRoster(selectedEventId)]);
      setStatusBanner(`Removed ${crewName} from event roster and freed their slot.`);
    } finally {
      setRemovingBookingId(null);
    }
  };

  return (
    <div ref={cascadeRef} className="container" style={{ padding: "28px 24px 64px" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div>
          <span className="pill pill-leaf" style={{ marginBottom: "6px" }}>
            Catering Agency Console
          </span>
          <h1 style={{ fontSize: "1.75rem" }}>{user.name}</h1>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            className={`btn ${showTeamPanel ? "btn-gold" : "btn-secondary"}`}
            onClick={() => setShowTeamPanel((prev) => !prev)}
          >
            <Users size={16} /> Agency Team ({teamMembers.length})
            {pendingMembersCount > 0 && (
              <span className="pill pill-terracotta" style={{ padding: "2px 7px", fontSize: "0.7rem" }}>
                {pendingMembersCount} pending
              </span>
            )}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.98 }}
            type="button"
            className="btn btn-primary"
            onClick={openCreateDrawer}
          >
            <Plus size={16} /> Post New Catering Event
          </motion.button>
        </div>
      </div>

      {/* Collapsible Agency Team Members Panel */}
      <AnimatePresence>
        {showTeamPanel && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="card"
            style={{ marginBottom: "22px", overflow: "hidden" }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid var(--border-hairline)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: "0.72rem", color: "var(--gold-kasavu)", fontWeight: 700 }}>
                  INVITE CODE: {user.agency_code || "KERALA26"}
                </div>
                <h2 style={{ fontSize: "1.1rem" }}>
                  Joined Agency Team Members ({teamMembers.length})
                </h2>
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <Search
                    size={13}
                    style={{
                      position: "absolute",
                      left: "9px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--ink-muted)",
                    }}
                  />
                  <input
                    className="input"
                    placeholder="Search team..."
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    style={{ padding: "5px 10px 5px 28px", fontSize: "0.8rem", width: "170px" }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowTeamPanel(false)}
                >
                  Hide Team
                </button>
              </div>
            </div>
            <div className="editorial-table-wrap">
              <table className="editorial-table">
                <thead>
                  <tr>
                    <th>Crew Member</th>
                    <th>Phone</th>
                    <th>UPI ID</th>
                    <th>Primary Role</th>
                    <th>Verified Shifts</th>
                    <th>Status / Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeamMembers.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "var(--ink-muted)" }}>
                        {teamMembers.length === 0
                          ? `No crew members have requested to join with code ${user.agency_code || "KERALA26"} yet.`
                          : "No team members match your search."}
                      </td>
                    </tr>
                  ) : (
                    filteredTeamMembers.map((m) => (
                      <tr key={m.membership_id}>
                        <td style={{ fontWeight: 600 }}>{m.name}</td>
                        <td className="mono">{m.phone}</td>
                        <td className="mono">
                          {m.upi_id ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                              <span>{m.upi_id}</span>
                              <button
                                type="button"
                                onClick={(e) => copyText(e, `tm-upi-${m.id}`, m.upi_id, "UPI ID")}
                                title="Copy UPI ID"
                                style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "var(--green-leaf)" }}
                              >
                                {copiedKey === `tm-upi-${m.id}` ? <Check size={13} /> : <Copy size={13} />}
                              </button>
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td>
                          <span className="pill pill-leaf">{m.latest_role || "Event Crew"}</span>
                        </td>
                        <td className="mono">{m.shifts_completed}</td>
                        <td>
                          {m.status === "pending" ? (
                            confirmDeclineMemberId === m.membership_id ? (
                              <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  disabled={reviewingMemberId === m.membership_id}
                                  onClick={() => handleReviewMember(m.membership_id, "decline", m.name)}
                                  className="btn btn-sm"
                                  style={{ background: "var(--spice-terracotta)", color: "#FFFFFF" }}
                                >
                                  Confirm Decline
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeclineMemberId(null)}
                                  className="btn btn-secondary btn-sm"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  disabled={reviewingMemberId === m.membership_id}
                                  onClick={() => handleReviewMember(m.membership_id, "approve", m.name)}
                                  className="btn btn-primary btn-sm"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={reviewingMemberId === m.membership_id}
                                  onClick={() => setConfirmDeclineMemberId(m.membership_id)}
                                  className="btn btn-secondary btn-sm"
                                  style={{ color: "var(--spice-terracotta)" }}
                                >
                                  Decline
                                </button>
                              </div>
                            )
                          ) : confirmRemoveMemberId === m.membership_id ? (
                            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                disabled={reviewingMemberId === m.membership_id}
                                onClick={() => handleReviewMember(m.membership_id, "remove", m.name)}
                                className="btn btn-sm"
                                style={{ background: "var(--spice-terracotta)", color: "#FFFFFF" }}
                              >
                                Confirm Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveMemberId(null)}
                                className="btn btn-secondary btn-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                              <span className="pill pill-leaf">Approved</span>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveMemberId(m.membership_id)}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  padding: "3px 9px",
                                  fontSize: "0.74rem",
                                  color: "var(--spice-terracotta)",
                                  borderColor: "rgba(200,75,40,0.3)",
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {statusBanner && (
        <div
          className="pill pill-gold"
          style={{
            width: "100%",
            justifyContent: "space-between",
            padding: "10px 14px",
            borderRadius: "var(--radius-md)",
            marginBottom: "18px",
          }}
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner("")}
            style={{ background: "none", border: "none", cursor: "pointer" }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Top KPI Strip */}
      <div className="grid-4" style={{ marginBottom: "28px" }}>
        <div className="card" style={{ padding: "18px" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            Active Events
          </div>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, marginTop: "6px", color: "var(--green-leaf)" }}>
            <AnimatedCounter value={events.length} />
          </div>
        </div>

        <div className="card" style={{ padding: "18px" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            Total Confirmed Crew
          </div>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, marginTop: "6px", color: "var(--green-leaf)" }}>
            <AnimatedCounter value={totalConfirmedCrew} />
          </div>
        </div>

        <div className="card" style={{ padding: "18px" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            Pending Payouts (Selected)
          </div>
          <div style={{ fontSize: "1.65rem", fontWeight: 700, marginTop: "6px", color: "var(--gold-kasavu)" }}>
            <AnimatedCounter value={pendingPayoutTotal} prefix="₹" />
          </div>
        </div>

        <div className="card-tinted" style={{ padding: "18px" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", fontWeight: 600 }}>
            Agency Invite Code
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "6px",
            }}
          >
            <span className="mono" style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--green-leaf)" }}>
              {user.agency_code || "KERALA26"}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopyCode}
            >
              {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedCode ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Events & Live Roster Split View */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(300px, 1fr) minmax(0, 1.45fr)",
          gap: "24px",
          alignItems: "start",
        }}
        className="admin-split-grid"
      >
        {/* Left: Events List */}
        <div style={{ display: "grid", gap: "12px" }}>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "4px" }}>
            Banquet Events ({events.length})
          </h2>

          {loading ? (
            <div className="card" style={{ padding: "20px", color: "var(--ink-muted)" }}>
              Loading events...
            </div>
          ) : (
            events.map((ev) => {
              const selected = ev.id === selectedEventId;
              const pct = Math.min(100, Math.round((ev.booked_count / ev.slots_needed) * 100));
              return (
                <motion.div
                  key={ev.id}
                  whileHover={{ borderColor: "#C69320" }}
                  onClick={() => setSelectedEventId(ev.id)}
                  className="card admin-event-card"
                  style={{
                    padding: "16px",
                    cursor: "pointer",
                    borderColor: selected ? "var(--gold-kasavu)" : "var(--border-hairline)",
                    background: selected ? "#FFFDF7" : "var(--surface-card)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "8px",
                      marginBottom: "6px",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.98rem" }}>
                        {ev.title}{" "}
                        {ev.event_date === todayStr && (
                          <span className="pill pill-terracotta" style={{ fontSize: "0.66rem", marginLeft: "4px" }}>
                            TODAY
                          </span>
                        )}
                        {ev.audience === "members" && (
                          <span className="pill pill-leaf" style={{ fontSize: "0.68rem", marginLeft: "4px" }}>
                            Members Only
                          </span>
                        )}
                        {ev.status === "completed" && (
                          <span className="pill pill-muted" style={{ fontSize: "0.68rem", marginLeft: "4px" }}>
                            Completed
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                        {ev.role_type} · ₹{ev.pay_amount}/shift
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => copyText(e, `pin-${ev.id}`, ev.venue_pin, "Venue PIN")}
                      className="pill pill-gold mono"
                      title="Click to copy 4-Digit Venue PIN"
                      style={{ cursor: "pointer" }}
                    >
                      <span>PIN: {ev.venue_pin}</span>
                      {copiedKey === `pin-${ev.id}` ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>

                  <div
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--ink-muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      marginBottom: "10px",
                    }}
                  >
                    <MapPin size={13} color="var(--green-leaf)" />
                    <span>
                      {ev.venue_name}, {ev.city} · <span className="mono">{ev.event_date}</span>
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "0.78rem",
                      marginBottom: "6px",
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {ev.booked_count} / {ev.slots_needed} Filled
                    </span>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={(e) => openEditDrawer(e, ev)}
                        className="btn btn-secondary btn-sm"
                        title="Edit Event"
                        style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleToggleEventStatus(e, ev)}
                        className="btn btn-secondary btn-sm"
                        title={ev.status === "open" ? "Mark Completed" : "Reopen Event"}
                        style={{ padding: "4px 8px", fontSize: "0.74rem" }}
                      >
                        <CheckCircle2 size={12} /> {ev.status === "open" ? "Complete" : "Reopen"}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleExportCsv(e, ev.id)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: "4px 9px", fontSize: "0.74rem" }}
                      >
                        <Download size={12} /> CSV
                      </button>
                      {confirmDeleteId === ev.id ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                        >
                          <button
                            type="button"
                            onClick={(e) => handleDeleteEvent(e, ev.id, ev.title)}
                            className="btn btn-sm"
                            style={{
                              padding: "4px 8px",
                              fontSize: "0.72rem",
                              background: "var(--spice-terracotta)",
                              color: "#FFFFFF",
                            }}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(null);
                            }}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: "4px 7px", fontSize: "0.72rem" }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(ev.id);
                          }}
                          className="btn btn-secondary btn-sm"
                          title="Delete Event"
                          style={{
                            padding: "4px 8px",
                            fontSize: "0.74rem",
                            color: "var(--spice-terracotta)",
                            borderColor: "rgba(200,75,40,0.3)",
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="slot-bar-track">
                    <div className="slot-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Right: Crew Roster & Payout Table */}
        <div className="card" style={{ overflow: "hidden" }}>
          <div
            style={{
              padding: "18px 20px",
              borderBottom: "1px solid var(--border-hairline)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div>
              <div className="mono" style={{ fontSize: "0.72rem", color: "var(--gold-kasavu)", fontWeight: 700 }}>
                CREW ROSTER &amp; SETTLEMENT
              </div>
              <h2 style={{ fontSize: "1.15rem" }}>
                {selectedEvent ? selectedEvent.title : "Select an Event"}
              </h2>
              {selectedEvent && (
                <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: "3px" }}>
                  Dress Code: <strong>{selectedEvent.dress_code}</strong> · {selectedEvent.work_notes}
                </div>
              )}
            </div>

            {selectedEvent && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <Search
                    size={13}
                    style={{
                      position: "absolute",
                      left: "9px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "var(--ink-muted)",
                    }}
                  />
                  <input
                    className="input"
                    placeholder="Search roster..."
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    style={{ padding: "5px 10px 5px 28px", fontSize: "0.8rem", width: "155px" }}
                  />
                </div>
                <span className="pill pill-leaf mono">
                  <Users size={13} /> {roster.length}/{selectedEvent.slots_needed} Claimed
                </span>
                <button
                  type="button"
                  onClick={(e) =>
                    copyText(e, `roster-pin-${selectedEvent.id}`, selectedEvent.venue_pin, "Venue PIN")
                  }
                  className="pill pill-gold mono"
                  title="Click to copy 4-Digit Venue PIN"
                  style={{ cursor: "pointer" }}
                >
                  <span>PIN {selectedEvent.venue_pin}</span>
                  {copiedKey === `roster-pin-${selectedEvent.id}` ? <Check size={12} /> : <Copy size={12} />}
                </button>
                {pendingPayoutTotal > 0 &&
                  (confirmPayAll ? (
                    <div style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        disabled={payingAll}
                        onClick={handlePayAllPending}
                        className="btn btn-sm"
                        style={{ background: "var(--green-leaf)", color: "#FAF7F0" }}
                      >
                        {payingAll ? "Settling..." : `Confirm ₹${pendingPayoutTotal}`}
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => setConfirmPayAll(false)}
                        className="btn btn-secondary btn-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setConfirmPayAll(true)}
                      className="btn btn-gold btn-sm"
                    >
                      Pay All Pending (₹{pendingPayoutTotal})
                    </motion.button>
                  ))}
              </div>
            )}
          </div>

          <div className="editorial-table-wrap">
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Crew Member</th>
                  <th>UPI ID</th>
                  <th>Attendance</th>
                  <th>Payout Settlement</th>
                </tr>
              </thead>
              <tbody>
                {filteredRoster.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", padding: "32px", color: "var(--ink-muted)" }}>
                      {roster.length === 0
                        ? "No crew have claimed slots for this event yet."
                        : "No crew members match your search."}
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map((row) => (
                    <tr key={row.booking_id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{row.crew_name}</div>
                        <div className="mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          {row.crew_phone}
                        </div>
                        <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                          Claimed: <span className="mono">{row.booked_at}</span>
                        </div>
                      </td>
                      <td className="mono" style={{ fontSize: "0.82rem" }}>
                        {row.upi_id ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            <span>{row.upi_id}</span>
                            <button
                              type="button"
                              onClick={(e) => copyText(e, `roster-upi-${row.booking_id}`, row.upi_id, "UPI ID")}
                              title="Copy UPI ID"
                              style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "var(--green-leaf)" }}
                            >
                              {copiedKey === `roster-upi-${row.booking_id}` ? <Check size={13} /> : <Copy size={13} />}
                            </button>
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        {row.verified_by ? (
                          <span className="pill pill-leaf">
                            Verified via {row.verified_by.toUpperCase()}
                          </span>
                        ) : (
                          <span className="pill pill-muted">Awaiting Check-In</span>
                        )}
                      </td>
                      <td>
                        {!row.payout_id ? (
                          confirmRemoveBookingId === row.booking_id ? (
                            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                disabled={removingBookingId === row.booking_id}
                                onClick={() => handleRemoveFromRoster(row.booking_id, row.crew_name)}
                                className="btn btn-sm"
                                style={{ background: "var(--spice-terracotta)", color: "#FFFFFF" }}
                              >
                                {removingBookingId === row.booking_id ? "..." : "Confirm Remove"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveBookingId(null)}
                                className="btn btn-secondary btn-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                              <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
                                Check-in required
                              </span>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveBookingId(row.booking_id)}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  padding: "3px 9px",
                                  fontSize: "0.74rem",
                                  color: "var(--spice-terracotta)",
                                  borderColor: "rgba(200,75,40,0.3)",
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          )
                        ) : row.payout_status === "paid" ? (
                          <div>
                            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                              <span className="pill pill-leaf">Paid ₹{row.payout_amount}</span>
                              {row.bonus_amount > 0 && (
                                <span className="pill pill-gold mono">+₹{row.bonus_amount} bonus</span>
                              )}
                            </div>
                            <div className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)", marginTop: "3px" }}>
                              {row.transaction_ref}
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                            <input
                              type="number"
                              min="0"
                              className="input mono"
                              placeholder="+Bonus ₹"
                              value={bonusAmounts[row.payout_id] || ""}
                              onChange={(e) =>
                                setBonusAmounts((prev) => ({
                                  ...prev,
                                  [row.payout_id]: e.target.value,
                                }))
                              }
                              style={{ padding: "6px 8px", fontSize: "0.78rem", width: "86px" }}
                            />
                            <input
                              type="text"
                              className="input mono"
                              placeholder="UPI Ref ID"
                              value={txRefs[row.payout_id] || ""}
                              onChange={(e) =>
                                setTxRefs((prev) => ({
                                  ...prev,
                                  [row.payout_id]: e.target.value,
                                }))
                              }
                              style={{ padding: "6px 8px", fontSize: "0.78rem", width: "110px" }}
                            />
                            <motion.button
                              whileTap={{ scale: 0.98 }}
                              type="button"
                              disabled={payingId === row.payout_id}
                              onClick={() => handleMarkPaid(row.payout_id, false)}
                              className="btn btn-primary btn-sm"
                            >
                              {payingId === row.payout_id ? "..." : `Mark Paid`}
                            </motion.button>
                            <motion.button
                              whileTap={{ scale: 0.98 }}
                              type="button"
                              disabled={payingId === row.payout_id}
                              onClick={() => handleMarkPaid(row.payout_id, true)}
                              className="btn btn-gold btn-sm"
                              title="Simulate instant UPI payout for demo"
                            >
                              Demo Pay ₹{row.payout_amount + Math.max(0, Number(bonusAmounts[row.payout_id] || 0))}
                            </motion.button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Event Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 60,
              background: "rgba(18,21,19,0.45)",
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "480px",
                height: "100%",
                background: "var(--surface-card)",
                borderLeft: "1px solid var(--border-hairline)",
                padding: "24px",
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                <div>
                  <span className="pill pill-gold" style={{ marginBottom: "4px" }}>
                    {editingEventId ? "Update Banquet Shift" : "New Banquet Shift"}
                  </span>
                  <h2 style={{ fontSize: "1.3rem" }}>
                    {editingEventId ? "Edit Catering Event" : "Post Catering Event"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer" }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateEvent} style={{ display: "grid", gap: "12px" }}>
                <div>
                  <label className="field-label">Event Title</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g., Malabar Wedding Sadhya"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="field-label">Crew Role Type</label>
                  <input
                    className="input"
                    required
                    value={form.role_type}
                    onChange={(e) => setForm({ ...form, role_type: e.target.value })}
                  />
                </div>

                <div className="grid-2" style={{ gap: "10px" }}>
                  <div>
                    <label className="field-label">Venue Name</label>
                    <input
                      className="input"
                      required
                      placeholder="Bolgatty Convention"
                      value={form.venue_name}
                      onChange={(e) => setForm({ ...form, venue_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">City</label>
                    <input
                      className="input"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid-3" style={{ gap: "10px" }}>
                  <div>
                    <label className="field-label">Event Date</label>
                    <input
                      className="input mono"
                      type="date"
                      required
                      value={form.event_date}
                      onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">Shift Start</label>
                    <input
                      className="input mono"
                      type="time"
                      required
                      value={form.shift_start}
                      onChange={(e) => setForm({ ...form, shift_start: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">Shift End</label>
                    <input
                      className="input mono"
                      type="time"
                      required
                      value={form.shift_end}
                      onChange={(e) => setForm({ ...form, shift_end: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: "10px" }}>
                  <div>
                    <label className="field-label">Slots Needed</label>
                    <input
                      className="input mono"
                      type="number"
                      min="1"
                      required
                      value={form.slots_needed}
                      onChange={(e) => setForm({ ...form, slots_needed: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">Pay per Crew (₹)</label>
                    <input
                      className="input mono"
                      type="number"
                      min="100"
                      required
                      value={form.pay_amount}
                      onChange={(e) => setForm({ ...form, pay_amount: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">Dress Code</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g., Kasavu Mundu & White Shirt"
                    value={form.dress_code}
                    onChange={(e) => setForm({ ...form, dress_code: e.target.value })}
                  />
                </div>

                <div>
                  <label className="field-label">Work Info &amp; Reporting Notes</label>
                  <input
                    className="input"
                    required
                    placeholder="e.g., Report 30 mins early · Meals provided"
                    value={form.work_notes}
                    onChange={(e) => setForm({ ...form, work_notes: e.target.value })}
                  />
                </div>

                <div>
                  <label className="field-label">Shift Visibility</label>
                  <select
                    className="input"
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                  >
                    <option value="public">Public (All Kerala Crew)</option>
                    <option value="members">
                      Agency Members Only ({user.agency_code || "KERALA26"})
                    </option>
                  </select>
                </div>

                {formError && (
                  <div className="pill pill-terracotta" style={{ borderRadius: "var(--radius-sm)" }}>
                    {formError}
                  </div>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={creating}
                  className="btn btn-primary"
                  style={{ marginTop: "6px" }}
                >
                  {creating
                    ? "Saving..."
                    : editingEventId
                    ? "Save Event Changes"
                    : "Publish Event & Generate Venue PIN"}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media (max-width: 900px) {
          .admin-split-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
