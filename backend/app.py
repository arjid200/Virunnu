import csv
import io
import math
import random
import sqlite3
from datetime import datetime
from flask import Flask, Response, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

from database import get_db_connection, init_db

app = Flask(__name__)
CORS(app)

# Ensure database is initialized & seeded on startup
init_db()


def haversine_meters(lat1, lng1, lat2, lng2):
    """Calculate distance in meters between two WGS84 coordinates."""
    earth_radius_m = 6371000.0
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    d_phi = math.radians(float(lat2) - float(lat1))
    d_lambda = math.radians(float(lng2) - float(lng1))

    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return earth_radius_m * c


def serialize_user(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "phone": row["phone"],
        "role": row["role"],
        "agency_code": row["agency_code"],
        "upi_id": row["upi_id"],
    }


@app.route("/", methods=["GET"])
def index():
    return jsonify(
        {
            "service": "Virunnu (വിരുന്ന്) Catering Workforce API",
            "status": "running",
            "frontend_url": "http://localhost:5173",
            "endpoints": [
                "/api/health",
                "/api/public-stats",
                "/api/events",
                "/api/login",
                "/api/register",
            ],
        }
    )


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "virunnu-api"})


@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    password = data.get("password") or ""
    role = (data.get("role") or "crew").strip().lower()
    agency_code = (data.get("agency_code") or "").strip() or None
    upi_id = (data.get("upi_id") or "").strip() or None

    if not name or not phone or not password:
        return jsonify({"error": "Name, phone, and password are required."}), 400
    if role not in ("admin", "crew"):
        return jsonify({"error": "Role must be 'admin' or 'crew'."}), 400
    if role == "admin" and not agency_code:
        agency_code = f"KL{random.randint(1000, 9999)}"
    if role == "crew" and not upi_id:
        return jsonify({"error": "UPI ID is required for crew registration."}), 400

    pw_hash = generate_password_hash(password)
    conn = get_db_connection()
    try:
        conn.execute(
            """
            INSERT INTO users (name, phone, password_hash, role, agency_code, upi_id)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (name, phone, pw_hash, role, agency_code, upi_id),
        )
        conn.commit()
        user_row = conn.execute(
            "SELECT * FROM users WHERE phone = ?", (phone,)
        ).fetchone()
        return jsonify({"user": serialize_user(user_row)}), 201
    except sqlite3.IntegrityError:
        return jsonify({"error": "An account with this phone number already exists."}), 409
    finally:
        conn.close()


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    phone = (data.get("phone") or "").strip()
    password = data.get("password") or ""

    if not phone or not password:
        return jsonify({"error": "Phone and password are required."}), 400

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT * FROM users WHERE phone = ?", (phone,)
        ).fetchone()
        if not user_row or not check_password_hash(user_row["password_hash"], password):
            return jsonify({"error": "Invalid phone number or password."}), 401
        return jsonify({"user": serialize_user(user_row)}), 200
    finally:
        conn.close()


@app.route("/api/public-stats", methods=["GET"])
def public_stats():
    conn = get_db_connection()
    try:
        total_events = conn.execute(
            "SELECT COUNT(*) AS cnt FROM events WHERE status = 'open'"
        ).fetchone()["cnt"]
        total_slots = conn.execute(
            "SELECT COALESCE(SUM(slots_needed), 0) AS total FROM events WHERE status = 'open'"
        ).fetchone()["total"]
        booked_slots = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM bookings b
            JOIN events e ON e.id = b.event_id
            WHERE e.status = 'open'
            """
        ).fetchone()["cnt"]
        crew_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM users WHERE role = 'crew'"
        ).fetchone()["cnt"]

        featured_rows = conn.execute(
            """
            SELECT
                e.id, e.title, e.role_type, e.venue_name, e.city,
                e.event_date, e.shift_start, e.shift_end,
                e.slots_needed, e.pay_amount, e.status,
                COUNT(b.id) AS booked_count
            FROM events e
            LEFT JOIN bookings b ON b.event_id = e.id
            WHERE e.status = 'open'
            GROUP BY e.id
            ORDER BY e.event_date ASC, e.id ASC
            LIMIT 3
            """
        ).fetchall()

        featured_shifts = []
        for r in featured_rows:
            d = dict(r)
            d["remaining_slots"] = max(0, d["slots_needed"] - d["booked_count"])
            featured_shifts.append(d)

        return jsonify(
            {
                "total_events": total_events,
                "active_slots": total_slots,
                "booked_slots": booked_slots,
                "registered_crew": crew_count,
                "featured_shifts": featured_shifts,
            }
        )
    finally:
        conn.close()


@app.route("/api/events", methods=["GET"])
def list_events():
    crew_id = request.args.get("crew_id", type=int)
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                e.*,
                u.name AS agency_name,
                COUNT(b.id) AS booked_count
            FROM events e
            JOIN users u ON u.id = e.admin_id
            LEFT JOIN bookings b ON b.event_id = e.id
            GROUP BY e.id
            ORDER BY e.event_date ASC, e.shift_start ASC
            """
        ).fetchall()

        booked_event_ids = set()
        if crew_id is not None:
            crew_bookings = conn.execute(
                "SELECT event_id FROM bookings WHERE crew_id = ?", (crew_id,)
            ).fetchall()
            booked_event_ids = {row["event_id"] for row in crew_bookings}

        events = []
        for r in rows:
            item = dict(r)
            item["remaining_slots"] = max(0, item["slots_needed"] - item["booked_count"])
            item["already_booked"] = item["id"] in booked_event_ids
            events.append(item)

        return jsonify({"events": events})
    finally:
        conn.close()


@app.route("/api/events", methods=["POST"])
def create_event():
    data = request.get_json(silent=True) or {}
    required = [
        "admin_id",
        "title",
        "role_type",
        "venue_name",
        "city",
        "event_date",
        "shift_start",
        "shift_end",
        "slots_needed",
        "pay_amount",
    ]
    missing = [f for f in required if data.get(f) in (None, "")]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    try:
        admin_id = int(data["admin_id"])
        slots_needed = int(data["slots_needed"])
        pay_amount = int(data["pay_amount"])
        lat = float(data.get("lat") if data.get("lat") not in (None, "") else 9.9894)
        lng = float(data.get("lng") if data.get("lng") not in (None, "") else 76.2683)
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid numeric value in event payload."}), 400

    if slots_needed <= 0 or pay_amount <= 0:
        return jsonify({"error": "Slots and pay amount must be positive."}), 400

    venue_pin = f"{random.randint(1000, 9999)}"
    conn = get_db_connection()
    try:
        admin_row = conn.execute(
            "SELECT id, role FROM users WHERE id = ?", (admin_id,)
        ).fetchone()
        if not admin_row or admin_row["role"] != "admin":
            return jsonify({"error": "Valid admin_id is required."}), 403

        cursor = conn.execute(
            """
            INSERT INTO events (
                admin_id, title, role_type, venue_name, city, lat, lng,
                event_date, shift_start, shift_end, slots_needed, pay_amount,
                venue_pin, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
            """,
            (
                admin_id,
                data["title"].strip(),
                data["role_type"].strip(),
                data["venue_name"].strip(),
                data["city"].strip(),
                lat,
                lng,
                data["event_date"].strip(),
                data["shift_start"].strip(),
                data["shift_end"].strip(),
                slots_needed,
                pay_amount,
                venue_pin,
            ),
        )
        conn.commit()
        new_id = cursor.lastrowid
        created = conn.execute("SELECT * FROM events WHERE id = ?", (new_id,)).fetchone()
        ev_dict = dict(created)
        ev_dict["booked_count"] = 0
        ev_dict["remaining_slots"] = ev_dict["slots_needed"]
        return jsonify({"event": ev_dict}), 201
    finally:
        conn.close()


@app.route("/api/events/<int:event_id>/roster", methods=["GET"])
def event_roster(event_id):
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404

        rows = conn.execute(
            """
            SELECT
                b.id AS booking_id,
                b.booked_at,
                u.id AS crew_id,
                u.name AS crew_name,
                u.phone AS crew_phone,
                u.upi_id,
                a.check_in_time,
                a.verified_by,
                p.id AS payout_id,
                p.amount AS payout_amount,
                p.status AS payout_status,
                p.transaction_ref,
                p.paid_at
            FROM bookings b
            JOIN users u ON u.id = b.crew_id
            LEFT JOIN attendance a ON a.booking_id = b.id
            LEFT JOIN payouts p ON p.booking_id = b.id
            WHERE b.event_id = ?
            ORDER BY b.booked_at ASC
            """,
            (event_id,),
        ).fetchall()

        return jsonify({"event": dict(event), "roster": [dict(r) for r in rows]})
    finally:
        conn.close()


@app.route("/api/bookings", methods=["POST"])
def create_booking():
    data = request.get_json(silent=True) or {}
    event_id = data.get("event_id")
    crew_id = data.get("crew_id")

    if not event_id or not crew_id:
        return jsonify({"error": "event_id and crew_id are required."}), 400

    conn = get_db_connection()
    try:
        # BEGIN IMMEDIATE acquires a write lock up-front to prevent race conditions
        conn.execute("BEGIN IMMEDIATE")

        event = conn.execute(
            "SELECT id, slots_needed, status FROM events WHERE id = ?", (event_id,)
        ).fetchone()
        if not event:
            conn.rollback()
            return jsonify({"error": "Event not found."}), 404
        if event["status"] != "open":
            conn.rollback()
            return jsonify({"error": "Event is no longer open for booking."}), 400

        crew = conn.execute(
            "SELECT id, role FROM users WHERE id = ?", (crew_id,)
        ).fetchone()
        if not crew or crew["role"] != "crew":
            conn.rollback()
            return jsonify({"error": "Valid crew account required."}), 403

        existing = conn.execute(
            "SELECT id FROM bookings WHERE event_id = ? AND crew_id = ?",
            (event_id, crew_id),
        ).fetchone()
        if existing:
            conn.rollback()
            return jsonify({"error": "You have already claimed this shift."}), 409

        booked_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM bookings WHERE event_id = ?", (event_id,)
        ).fetchone()["cnt"]
        if booked_count >= event["slots_needed"]:
            conn.rollback()
            return jsonify({"error": "All slots for this shift are already filled."}), 409

        cursor = conn.execute(
            "INSERT INTO bookings (event_id, crew_id, status) VALUES (?, ?, 'confirmed')",
            (event_id, crew_id),
        )
        booking_id = cursor.lastrowid
        conn.commit()

        booking = conn.execute(
            "SELECT * FROM bookings WHERE id = ?", (booking_id,)
        ).fetchone()
        return jsonify({"booking": dict(booking)}), 201
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


@app.route("/api/crew/<int:crew_id>/dashboard", methods=["GET"])
def crew_dashboard(crew_id):
    conn = get_db_connection()
    try:
        crew = conn.execute(
            "SELECT id, name, phone, role, upi_id FROM users WHERE id = ?", (crew_id,)
        ).fetchone()
        if not crew:
            return jsonify({"error": "Crew member not found."}), 404

        shifts = conn.execute(
            """
            SELECT
                b.id AS booking_id,
                b.booked_at,
                e.id AS event_id,
                e.title,
                e.role_type,
                e.venue_name,
                e.city,
                e.lat,
                e.lng,
                e.event_date,
                e.shift_start,
                e.shift_end,
                e.pay_amount,
                e.status AS event_status,
                a.check_in_time,
                a.verified_by,
                p.id AS payout_id,
                p.amount AS payout_amount,
                p.status AS payout_status,
                p.transaction_ref,
                p.paid_at
            FROM bookings b
            JOIN events e ON e.id = b.event_id
            LEFT JOIN attendance a ON a.booking_id = b.id
            LEFT JOIN payouts p ON p.booking_id = b.id
            WHERE b.crew_id = ?
            ORDER BY e.event_date ASC, e.shift_start ASC
            """,
            (crew_id,),
        ).fetchall()

        shift_list = [dict(r) for r in shifts]
        total_paid = sum(
            s["payout_amount"] or 0 for s in shift_list if s["payout_status"] == "paid"
        )
        pending_clearance = sum(
            s["payout_amount"] or 0
            for s in shift_list
            if s["payout_status"] == "pending"
        )
        shifts_completed = sum(1 for s in shift_list if s["check_in_time"] is not None)

        return jsonify(
            {
                "crew": dict(crew),
                "summary": {
                    "total_paid": total_paid,
                    "pending_clearance": pending_clearance,
                    "shifts_completed": shifts_completed,
                    "upcoming_shifts": sum(
                        1 for s in shift_list if s["check_in_time"] is None
                    ),
                },
                "shifts": shift_list,
            }
        )
    finally:
        conn.close()


@app.route("/api/checkin", methods=["POST"])
def venue_checkin():
    data = request.get_json(silent=True) or {}
    booking_id = data.get("booking_id")
    pin = (data.get("pin") or "").strip()
    lat = data.get("lat")
    lng = data.get("lng")

    if not booking_id:
        return jsonify({"error": "booking_id is required."}), 400

    conn = get_db_connection()
    try:
        row = conn.execute(
            """
            SELECT
                b.id AS booking_id,
                e.lat AS venue_lat,
                e.lng AS venue_lng,
                e.venue_pin,
                e.pay_amount,
                a.id AS attendance_id
            FROM bookings b
            JOIN events e ON e.id = b.event_id
            LEFT JOIN attendance a ON a.booking_id = b.id
            WHERE b.id = ?
            """,
            (booking_id,),
        ).fetchone()

        if not row:
            return jsonify({"error": "Booking not found."}), 404
        if row["attendance_id"] is not None:
            return jsonify({"error": "Attendance is already verified for this shift."}), 409

        verified_by = None
        distance_m = None

        if pin:
            if pin != row["venue_pin"]:
                return jsonify({"error": "Incorrect 4-digit Venue PIN."}), 400
            verified_by = "pin"
        elif lat is not None and lng is not None:
            try:
                distance_m = haversine_meters(
                    lat, lng, row["venue_lat"], row["venue_lng"]
                )
            except (ValueError, TypeError):
                return jsonify({"error": "Invalid GPS coordinates."}), 400

            if distance_m > 200.0:
                return (
                    jsonify(
                        {
                            "error": f"You are {round(distance_m)}m away from the venue (must be within 200m). Use the 4-digit Venue PIN instead.",
                            "distance_meters": round(distance_m, 1),
                        }
                    ),
                    400,
                )
            verified_by = "gps"
        else:
            return jsonify({"error": "Provide either GPS coordinates or 4-digit Venue PIN."}), 400

        now_iso = datetime.now().isoformat(timespec="seconds")
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            """
            INSERT INTO attendance (booking_id, check_in_time, verified_by)
            VALUES (?, ?, ?)
            """,
            (booking_id, now_iso, verified_by),
        )
        conn.execute(
            """
            INSERT INTO payouts (booking_id, amount, status)
            VALUES (?, ?, 'pending')
            """,
            (booking_id, row["pay_amount"]),
        )
        conn.commit()

        return (
            jsonify(
                {
                    "message": "Venue check-in verified.",
                    "verified_by": verified_by,
                    "check_in_time": now_iso,
                    "distance_meters": round(distance_m, 1) if distance_m is not None else None,
                }
            ),
            201,
        )
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


@app.route("/api/payouts/<int:payout_id>/pay", methods=["POST"])
def mark_payout_paid(payout_id):
    data = request.get_json(silent=True) or {}
    transaction_ref = (data.get("transaction_ref") or "").strip()
    if not transaction_ref:
        return jsonify({"error": "UPI transaction reference is required."}), 400

    conn = get_db_connection()
    try:
        payout = conn.execute(
            "SELECT * FROM payouts WHERE id = ?", (payout_id,)
        ).fetchone()
        if not payout:
            return jsonify({"error": "Payout record not found."}), 404
        if payout["status"] == "paid":
            return jsonify({"error": "Payout has already been settled."}), 409

        paid_at = datetime.now().isoformat(timespec="seconds")
        conn.execute(
            """
            UPDATE payouts
            SET status = 'paid', transaction_ref = ?, paid_at = ?
            WHERE id = ?
            """,
            (transaction_ref, paid_at, payout_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM payouts WHERE id = ?", (payout_id,)
        ).fetchone()
        return jsonify({"payout": dict(updated)})
    finally:
        conn.close()


@app.route("/api/events/<int:event_id>/export-csv", methods=["GET"])
def export_event_csv(event_id):
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404

        rows = conn.execute(
            """
            SELECT
                u.name AS crew_name,
                u.phone AS crew_phone,
                u.upi_id,
                b.booked_at,
                COALESCE(a.check_in_time, 'Awaiting Check-In') AS check_in_time,
                COALESCE(UPPER(a.verified_by), '-') AS verified_by,
                COALESCE(p.amount, ?) AS wage_inr,
                COALESCE(UPPER(p.status), 'UNVERIFIED') AS payout_status,
                COALESCE(p.transaction_ref, '-') AS transaction_ref,
                COALESCE(p.paid_at, '-') AS paid_at
            FROM bookings b
            JOIN users u ON u.id = b.crew_id
            LEFT JOIN attendance a ON a.booking_id = b.id
            LEFT JOIN payouts p ON p.booking_id = b.id
            WHERE b.event_id = ?
            ORDER BY b.booked_at ASC
            """,
            (event["pay_amount"], event_id),
        ).fetchall()

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            [
                "Event",
                "Venue",
                "Date",
                "Crew Name",
                "Phone",
                "UPI ID",
                "Booked At",
                "Check-In Time",
                "Verified By",
                "Wage (INR)",
                "Payout Status",
                "UPI Transaction Ref",
                "Paid At",
            ]
        )
        for r in rows:
            writer.writerow(
                [
                    event["title"],
                    f"{event['venue_name']}, {event['city']}",
                    event["event_date"],
                    r["crew_name"],
                    r["crew_phone"],
                    r["upi_id"],
                    r["booked_at"],
                    r["check_in_time"],
                    r["verified_by"],
                    r["wage_inr"],
                    r["payout_status"],
                    r["transaction_ref"],
                    r["paid_at"],
                ]
            )

        filename = f"virunnu_event_{event_id}_wages.csv"
        return Response(
            output.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )
    finally:
        conn.close()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
