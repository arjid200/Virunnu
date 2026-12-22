import csv
import io
import os
import random
import re
import secrets
import sqlite3
from datetime import datetime
from functools import wraps
from flask import Flask, Response, g, jsonify, request
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

from database import get_db_connection, init_db

app = Flask(__name__)
CORS(app)

# Ensure database is initialized & seeded on startup
init_db()

SECRET_KEY_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), ".secret_key"
)


def load_or_create_secret_key():
    env_key = os.environ.get("VIRUNNU_SECRET_KEY")
    if env_key:
        return env_key
    if os.path.exists(SECRET_KEY_PATH):
        with open(SECRET_KEY_PATH, "r", encoding="utf-8") as f:
            key = f.read().strip()
            if key:
                return key
    key = secrets.token_hex(32)
    with open(SECRET_KEY_PATH, "w", encoding="utf-8") as f:
        f.write(key)
    return key


TOKEN_SERIALIZER = URLSafeTimedSerializer(load_or_create_secret_key())
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days


def issue_token(user_row):
    return TOKEN_SERIALIZER.dumps(
        {"uid": user_row["id"], "role": user_row["role"]},
        salt="virunnu-auth-v1",
    )


def verify_token(token):
    if not token:
        return None
    try:
        data = TOKEN_SERIALIZER.loads(
            token, salt="virunnu-auth-v1", max_age=TOKEN_MAX_AGE_SECONDS
        )
        return data
    except (BadSignature, SignatureExpired):
        return None


def get_bearer_user():
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header[7:].strip()
    payload = verify_token(token)
    if not payload:
        return None

    conn = get_db_connection()
    try:
        user_row = conn.execute(
            "SELECT id, name, phone, role, agency_code, upi_id FROM users WHERE id = ?",
            (payload["uid"],),
        ).fetchone()
        if not user_row or user_row["role"] != payload.get("role"):
            return None
        return dict(user_row)
    finally:
        conn.close()


def require_auth(required_role=None):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = get_bearer_user()
            if not user:
                return jsonify({"error": "Authentication required."}), 401
            if required_role and user["role"] != required_role:
                return jsonify({"error": f"Forbidden: {required_role} access required."}), 403
            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator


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


@app.route("/api/me", methods=["GET", "PATCH"])
@require_auth()
def current_user():
    if request.method == "GET":
        return jsonify({"user": g.current_user})

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or g.current_user["name"]).strip()
    upi_id = (data.get("upi_id") if "upi_id" in data else g.current_user["upi_id"])
    if upi_id is not None:
        upi_id = upi_id.strip() or None
    new_password = data.get("new_password") or ""
    current_password = data.get("current_password") or ""

    if not name:
        return jsonify({"error": "Name cannot be empty."}), 400
    if g.current_user["role"] == "crew" and (not upi_id or "@" not in upi_id):
        return jsonify({"error": "A valid UPI ID (e.g. name@okaxis) is required."}), 400

    conn = get_db_connection()
    try:
        if new_password:
            if len(new_password) < 6:
                return jsonify({"error": "New password must be at least 6 characters."}), 400
            row = conn.execute(
                "SELECT password_hash FROM users WHERE id = ?", (g.current_user["id"],)
            ).fetchone()
            if not current_password or not check_password_hash(row["password_hash"], current_password):
                return jsonify({"error": "Current password is incorrect."}), 400
            conn.execute(
                "UPDATE users SET name = ?, upi_id = ?, password_hash = ? WHERE id = ?",
                (name, upi_id, generate_password_hash(new_password), g.current_user["id"]),
            )
        else:
            conn.execute(
                "UPDATE users SET name = ?, upi_id = ? WHERE id = ?",
                (name, upi_id, g.current_user["id"]),
            )
        conn.commit()
        updated = conn.execute(
            "SELECT id, name, phone, role, agency_code, upi_id FROM users WHERE id = ?",
            (g.current_user["id"],),
        ).fetchone()
        return jsonify({"user": dict(updated), "message": "Profile updated."}), 200
    finally:
        conn.close()


@app.route("/api/notifications", methods=["GET"])
@require_auth()
def get_notifications():
    user = g.current_user
    conn = get_db_connection()
    items = []
    try:
        if user["role"] == "admin":
            pending_mems = conn.execute(
                "SELECT COUNT(*) AS cnt FROM agency_memberships WHERE admin_id = ? AND status = 'pending'",
                (user["id"],),
            ).fetchone()["cnt"]
            if pending_mems > 0:
                items.append(
                    {
                        "id": "adm-pending-mems",
                        "kind": "warning",
                        "title": f"{pending_mems} pending team request(s)",
                        "detail": "Review crew requests in Agency Team.",
                        "target": "/admin",
                    }
                )

            pending_pay = conn.execute(
                """
                SELECT COUNT(*) AS cnt, COALESCE(SUM(p.amount), 0) AS total
                FROM payouts p
                JOIN bookings b ON b.id = p.booking_id
                JOIN events e ON e.id = b.event_id
                WHERE e.admin_id = ? AND p.status = 'pending'
                """,
                (user["id"],),
            ).fetchone()
            if pending_pay["cnt"] > 0:
                items.append(
                    {
                        "id": "adm-pending-pay",
                        "kind": "gold",
                        "title": f"{pending_pay['cnt']} pending payout(s) · ₹{pending_pay['total']}",
                        "detail": "Settle checked-in crew wages from the roster.",
                        "target": "/admin",
                    }
                )

            open_ev = conn.execute(
                "SELECT COUNT(*) AS cnt FROM events WHERE admin_id = ? AND status = 'open'",
                (user["id"],),
            ).fetchone()["cnt"]
            items.append(
                {
                    "id": "adm-open-ev",
                    "kind": "info",
                    "title": f"{open_ev} active banquet event(s)",
                    "detail": "Tap an event card to manage roster & PIN.",
                    "target": "/admin",
                }
            )
        else:
            unverified = conn.execute(
                """
                SELECT COUNT(*) AS cnt
                FROM bookings b
                LEFT JOIN attendance a ON a.booking_id = b.id
                WHERE b.crew_id = ? AND a.id IS NULL
                """,
                (user["id"],),
            ).fetchone()["cnt"]
            if unverified > 0:
                items.append(
                    {
                        "id": "crew-checkin",
                        "kind": "warning",
                        "title": f"{unverified} shift(s) awaiting Venue PIN check-in",
                        "detail": "Open My Shifts & Check-In at the banquet gate.",
                        "target": "/crew",
                    }
                )

            pending_wages = conn.execute(
                """
                SELECT COALESCE(SUM(p.amount), 0) AS total
                FROM payouts p
                JOIN bookings b ON b.id = p.booking_id
                WHERE b.crew_id = ? AND p.status = 'pending'
                """,
                (user["id"],),
            ).fetchone()["total"]
            if pending_wages > 0:
                items.append(
                    {
                        "id": "crew-pending-pay",
                        "kind": "gold",
                        "title": f"₹{pending_wages} pending clearance",
                        "detail": "Verified check-in wages awaiting agency UPI settlement.",
                        "target": "/crew",
                    }
                )

            approved_ag = conn.execute(
                "SELECT COUNT(*) AS cnt FROM agency_memberships WHERE crew_id = ? AND status = 'approved'",
                (user["id"],),
            ).fetchone()["cnt"]
            if approved_ag > 0:
                items.append(
                    {
                        "id": "crew-ag-approved",
                        "kind": "info",
                        "title": f"Member of {approved_ag} catering agency team(s)",
                        "detail": "Check My Agency & Team to view teammates.",
                        "target": "/crew",
                    }
                )

        return jsonify({"notifications": items})
    finally:
        conn.close()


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
    if not re.fullmatch(r"\d{10,15}", phone):
        return jsonify({"error": "Phone number must be 10–15 digits."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if role not in ("admin", "crew"):
        return jsonify({"error": "Role must be 'admin' or 'crew'."}), 400
    if role == "admin" and not agency_code:
        agency_code = f"KL{random.randint(1000, 9999)}"
    if role == "crew" and (not upi_id or "@" not in upi_id):
        return jsonify({"error": "A valid UPI ID (e.g. name@okaxis) is required."}), 400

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
        return (
            jsonify(
                {
                    "user": serialize_user(user_row),
                    "token": issue_token(user_row),
                }
            ),
            201,
        )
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
        return (
            jsonify(
                {
                    "user": serialize_user(user_row),
                    "token": issue_token(user_row),
                }
            ),
            200,
        )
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
            WHERE e.status = 'open' AND e.audience = 'public'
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
@require_auth()
def list_events():
    user = g.current_user
    conn = get_db_connection()
    try:
        if user["role"] == "admin":
            rows = conn.execute(
                """
                SELECT
                    e.id, e.admin_id, e.title, e.role_type, e.venue_name, e.city,
                    e.lat, e.lng, e.event_date, e.shift_start, e.shift_end,
                    e.slots_needed, e.pay_amount, e.dress_code, e.work_notes,
                    e.audience, e.venue_pin, e.status,
                    u.name AS agency_name,
                    COUNT(b.id) AS booked_count
                FROM events e
                JOIN users u ON u.id = e.admin_id
                LEFT JOIN bookings b ON b.event_id = e.id
                WHERE e.admin_id = ?
                GROUP BY e.id
                ORDER BY e.event_date ASC, e.shift_start ASC
                """,
                (user["id"],),
            ).fetchall()
        else:
            # Never leak venue_pin to crew accounts; restrict 'members' events to joined crew
            rows = conn.execute(
                """
                SELECT
                    e.id, e.admin_id, e.title, e.role_type, e.venue_name, e.city,
                    e.lat, e.lng, e.event_date, e.shift_start, e.shift_end,
                    e.slots_needed, e.pay_amount, e.dress_code, e.work_notes,
                    e.audience, e.status,
                    u.name AS agency_name,
                    COUNT(b.id) AS booked_count
                FROM events e
                JOIN users u ON u.id = e.admin_id
                LEFT JOIN bookings b ON b.event_id = e.id
                WHERE e.audience = 'public'
                   OR EXISTS (
                       SELECT 1 FROM agency_memberships am
                       WHERE am.admin_id = e.admin_id
                         AND am.crew_id = ?
                         AND am.status = 'approved'
                   )
                GROUP BY e.id
                ORDER BY e.event_date ASC, e.shift_start ASC
                """,
                (user["id"],),
            ).fetchall()

        booked_event_ids = set()
        if user["role"] == "crew":
            crew_bookings = conn.execute(
                "SELECT event_id FROM bookings WHERE crew_id = ?", (user["id"],)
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
@require_auth("admin")
def create_event():
    data = request.get_json(silent=True) or {}
    required = [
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
        admin_id = g.current_user["id"]
        slots_needed = int(data["slots_needed"])
        pay_amount = int(data["pay_amount"])
        lat = float(data.get("lat") if data.get("lat") not in (None, "") else 9.9894)
        lng = float(data.get("lng") if data.get("lng") not in (None, "") else 76.2683)
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid numeric value in event payload."}), 400

    if slots_needed <= 0 or pay_amount <= 0:
        return jsonify({"error": "Slots and pay amount must be positive."}), 400

    dress_code = (data.get("dress_code") or "").strip() or "Black Formal & White Shirt"
    work_notes = (data.get("work_notes") or "").strip() or "Report 20 mins early · Meals provided"
    audience = (data.get("audience") or "public").strip().lower()
    if audience not in ("public", "members"):
        return jsonify({"error": "Audience must be 'public' or 'members'."}), 400

    venue_pin = f"{random.randint(1000, 9999)}"
    conn = get_db_connection()
    try:
        cursor = conn.execute(
            """
            INSERT INTO events (
                admin_id, title, role_type, venue_name, city, lat, lng,
                event_date, shift_start, shift_end, slots_needed, pay_amount,
                dress_code, work_notes, audience, venue_pin, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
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
                dress_code,
                work_notes,
                audience,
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


@app.route("/api/events/<int:event_id>", methods=["PATCH"])
@require_auth("admin")
def update_event(event_id):
    data = request.get_json(silent=True) or {}
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404
        if event["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403

        booked_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM bookings WHERE event_id = ?", (event_id,)
        ).fetchone()["cnt"]

        title = (data.get("title") or event["title"]).strip()
        role_type = (data.get("role_type") or event["role_type"]).strip()
        venue_name = (data.get("venue_name") or event["venue_name"]).strip()
        city = (data.get("city") or event["city"]).strip()
        event_date = (data.get("event_date") or event["event_date"]).strip()
        shift_start = (data.get("shift_start") or event["shift_start"]).strip()
        shift_end = (data.get("shift_end") or event["shift_end"]).strip()
        dress_code = (data.get("dress_code") or event["dress_code"]).strip()
        work_notes = (data.get("work_notes") or event["work_notes"]).strip()
        audience = (data.get("audience") or event["audience"]).strip().lower()
        status = (data.get("status") or event["status"]).strip().lower()

        if audience not in ("public", "members"):
            return jsonify({"error": "Audience must be 'public' or 'members'."}), 400
        if status not in ("open", "completed"):
            return jsonify({"error": "Status must be 'open' or 'completed'."}), 400

        try:
            slots_needed = int(data.get("slots_needed", event["slots_needed"]))
            pay_amount = int(data.get("pay_amount", event["pay_amount"]))
        except (ValueError, TypeError):
            return jsonify({"error": "Invalid slots or pay amount."}), 400

        if slots_needed < booked_count:
            return jsonify({"error": f"Slots cannot be less than currently booked crew ({booked_count})."}), 400
        if slots_needed <= 0 or pay_amount <= 0:
            return jsonify({"error": "Slots and pay amount must be positive."}), 400

        conn.execute(
            """
            UPDATE events
            SET title = ?, role_type = ?, venue_name = ?, city = ?,
                event_date = ?, shift_start = ?, shift_end = ?,
                slots_needed = ?, pay_amount = ?, dress_code = ?,
                work_notes = ?, audience = ?, status = ?
            WHERE id = ?
            """,
            (
                title,
                role_type,
                venue_name,
                city,
                event_date,
                shift_start,
                shift_end,
                slots_needed,
                pay_amount,
                dress_code,
                work_notes,
                audience,
                status,
                event_id,
            ),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        ev_dict = dict(updated)
        ev_dict["booked_count"] = booked_count
        ev_dict["remaining_slots"] = max(0, ev_dict["slots_needed"] - booked_count)
        return jsonify({"event": ev_dict}), 200
    finally:
        conn.close()


@app.route("/api/events/<int:event_id>", methods=["DELETE"])
@require_auth("admin")
def delete_event(event_id):
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404
        if event["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403

        conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
        conn.commit()
        return jsonify({"message": "Event deleted."}), 200
    finally:
        conn.close()


@app.route("/api/admin/members", methods=["GET"])
@require_auth("admin")
def admin_team_members():
    conn = get_db_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                am.id AS membership_id,
                am.status,
                u.id,
                u.name,
                u.phone,
                u.upi_id,
                am.joined_at,
                (
                    SELECT COUNT(*)
                    FROM bookings b
                    JOIN attendance a ON a.booking_id = b.id
                    JOIN events e ON e.id = b.event_id
                    WHERE b.crew_id = u.id AND e.admin_id = am.admin_id
                ) AS shifts_completed,
                (
                    SELECT e.role_type
                    FROM bookings b
                    JOIN events e ON e.id = b.event_id
                    WHERE b.crew_id = u.id AND e.admin_id = am.admin_id
                    ORDER BY b.booked_at DESC
                    LIMIT 1
                ) AS latest_role
            FROM agency_memberships am
            JOIN users u ON u.id = am.crew_id
            WHERE am.admin_id = ?
            ORDER BY CASE WHEN am.status = 'pending' THEN 0 ELSE 1 END, am.joined_at DESC
            """,
            (g.current_user["id"],),
        ).fetchall()
        return jsonify({"members": [dict(r) for r in rows]})
    finally:
        conn.close()


@app.route("/api/admin/members/<int:membership_id>/review", methods=["POST"])
@require_auth("admin")
def review_team_member(membership_id):
    data = request.get_json(silent=True) or {}
    action = (data.get("action") or "").strip().lower()
    if action not in ("approve", "decline", "remove"):
        return jsonify({"error": "Action must be 'approve', 'decline', or 'remove'."}), 400

    conn = get_db_connection()
    try:
        row = conn.execute(
            "SELECT * FROM agency_memberships WHERE id = ?", (membership_id,)
        ).fetchone()
        if not row:
            return jsonify({"error": "Membership record not found."}), 404
        if row["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this agency."}), 403

        if action == "approve":
            conn.execute(
                "UPDATE agency_memberships SET status = 'approved' WHERE id = ?",
                (membership_id,),
            )
            conn.commit()
            return jsonify({"message": "Crew member approved."}), 200

        conn.execute("DELETE FROM agency_memberships WHERE id = ?", (membership_id,))
        conn.commit()
        msg = "Crew member removed from agency team." if action == "remove" else "Membership request declined."
        return jsonify({"message": msg}), 200
    finally:
        conn.close()


@app.route("/api/crew/join-agency", methods=["POST"])
@require_auth("crew")
def crew_join_agency():
    data = request.get_json(silent=True) or {}
    code = (data.get("agency_code") or "").strip().upper()
    if not code:
        return jsonify({"error": "Agency Invite Code is required."}), 400

    conn = get_db_connection()
    try:
        admin = conn.execute(
            "SELECT id, name, agency_code FROM users WHERE role = 'admin' AND UPPER(agency_code) = ?",
            (code,),
        ).fetchone()
        if not admin:
            return jsonify({"error": f"No catering agency found with code '{code}'."}), 404

        existing = conn.execute(
            "SELECT id, status FROM agency_memberships WHERE crew_id = ? AND admin_id = ?",
            (g.current_user["id"], admin["id"]),
        ).fetchone()
        if existing:
            msg = (
                f"Your request to join {admin['name']} is already pending approval."
                if existing["status"] == "pending"
                else f"You are already an approved member of {admin['name']}."
            )
            return jsonify({"error": msg}), 409

        conn.execute(
            "INSERT INTO agency_memberships (crew_id, admin_id, status) VALUES (?, ?, 'pending')",
            (g.current_user["id"], admin["id"]),
        )
        conn.commit()
        return (
            jsonify(
                {
                    "agency": dict(admin),
                    "status": "pending",
                    "message": f"Join request sent to {admin['name']} — awaiting admin approval.",
                }
            ),
            201,
        )
    finally:
        conn.close()


@app.route("/api/crew/agencies", methods=["GET"])
@require_auth("crew")
def crew_agencies():
    conn = get_db_connection()
    try:
        agencies = conn.execute(
            """
            SELECT u.id AS admin_id, u.name AS agency_name, u.agency_code, am.status AS membership_status, am.joined_at
            FROM agency_memberships am
            JOIN users u ON u.id = am.admin_id
            WHERE am.crew_id = ?
            ORDER BY am.joined_at DESC
            """,
            (g.current_user["id"],),
        ).fetchall()

        result = []
        for ag in agencies:
            item = dict(ag)
            if ag["membership_status"] == "approved":
                # Privacy-safe: expose ONLY approved teammate name and role (never phone or UPI ID)
                teammates = conn.execute(
                    """
                    SELECT
                        u.name,
                        COALESCE(
                            (
                                SELECT e.role_type
                                FROM bookings b
                                JOIN events e ON e.id = b.event_id
                                WHERE b.crew_id = u.id AND e.admin_id = am.admin_id
                                ORDER BY b.booked_at DESC
                                LIMIT 1
                            ),
                            'Event Crew'
                        ) AS role_label
                    FROM agency_memberships am
                    JOIN users u ON u.id = am.crew_id
                    WHERE am.admin_id = ? AND am.status = 'approved'
                    ORDER BY u.name ASC
                    """,
                    (ag["admin_id"],),
                ).fetchall()
                item["teammates"] = [dict(t) for t in teammates]
            else:
                item["teammates"] = []
            result.append(item)

        return jsonify({"agencies": result})
    finally:
        conn.close()


@app.route("/api/crew/agencies/<int:admin_id>", methods=["DELETE"])
@require_auth("crew")
def crew_leave_agency(admin_id):
    conn = get_db_connection()
    try:
        row = conn.execute(
            "SELECT id, status FROM agency_memberships WHERE crew_id = ? AND admin_id = ?",
            (g.current_user["id"], admin_id),
        ).fetchone()
        if not row:
            return jsonify({"error": "Agency membership not found."}), 404

        conn.execute("DELETE FROM agency_memberships WHERE id = ?", (row["id"],))
        conn.commit()
        msg = (
            "Join request cancelled."
            if row["status"] == "pending"
            else "You have left the catering agency."
        )
        return jsonify({"message": msg}), 200
    finally:
        conn.close()


@app.route("/api/events/<int:event_id>/roster", methods=["GET"])
@require_auth("admin")
def event_roster(event_id):
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404
        if event["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403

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
                COALESCE(p.bonus_amount, 0) AS bonus_amount,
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


@app.route("/api/events/<int:event_id>/bookings/<int:booking_id>", methods=["DELETE"])
@require_auth("admin")
def admin_remove_roster_booking(event_id, booking_id):
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404
        if event["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403

        row = conn.execute(
            """
            SELECT b.id, a.id AS attendance_id
            FROM bookings b
            LEFT JOIN attendance a ON a.booking_id = b.id
            WHERE b.id = ? AND b.event_id = ?
            """,
            (booking_id, event_id),
        ).fetchone()
        if not row:
            return jsonify({"error": "Booking not found for this event."}), 404
        if row["attendance_id"] is not None:
            return jsonify({"error": "Cannot remove crew member after venue check-in is verified."}), 409

        conn.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
        conn.commit()
        return jsonify({"message": "Crew member removed from event roster and slot freed."}), 200
    finally:
        conn.close()


@app.route("/api/bookings", methods=["POST"])
@require_auth("crew")
def create_booking():
    data = request.get_json(silent=True) or {}
    event_id = data.get("event_id")
    crew_id = g.current_user["id"]

    if not event_id:
        return jsonify({"error": "event_id is required."}), 400

    conn = get_db_connection()
    try:
        conn.execute("BEGIN IMMEDIATE")

        event = conn.execute(
            "SELECT id, admin_id, audience, event_date, shift_start, shift_end, slots_needed, status FROM events WHERE id = ?",
            (event_id,),
        ).fetchone()
        if not event:
            conn.rollback()
            return jsonify({"error": "Event not found."}), 404
        if event["status"] != "open":
            conn.rollback()
            return jsonify({"error": "Event is no longer open for booking."}), 400
        if event["audience"] == "members":
            member = conn.execute(
                "SELECT id FROM agency_memberships WHERE admin_id = ? AND crew_id = ? AND status = 'approved'",
                (event["admin_id"], crew_id),
            ).fetchone()
            if not member:
                conn.rollback()
                return jsonify({"error": "This shift is for approved agency members only."}), 403

        existing = conn.execute(
            "SELECT id FROM bookings WHERE event_id = ? AND crew_id = ?",
            (event_id, crew_id),
        ).fetchone()
        if existing:
            conn.rollback()
            return jsonify({"error": "You have already claimed this shift."}), 409

        # Prevent overlapping shift claims on the same date
        same_day = conn.execute(
            """
            SELECT e.title, e.event_date, e.shift_start, e.shift_end
            FROM bookings b
            JOIN events e ON e.id = b.event_id
            WHERE b.crew_id = ? AND e.event_date = ?
            """,
            (crew_id, event["event_date"]),
        ).fetchall()
        for other in same_day:
            if other["shift_start"] < event["shift_end"] and event["shift_start"] < other["shift_end"]:
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": f"Schedule conflict: overlaps with '{other['title']}' ({other['shift_start']}–{other['shift_end']}) on {other['event_date']}."
                        }
                    ),
                    409,
                )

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


@app.route("/api/bookings/<int:booking_id>", methods=["DELETE"])
@require_auth("crew")
def cancel_booking(booking_id):
    conn = get_db_connection()
    try:
        row = conn.execute(
            """
            SELECT b.id, b.crew_id, a.id AS attendance_id
            FROM bookings b
            LEFT JOIN attendance a ON a.booking_id = b.id
            WHERE b.id = ?
            """,
            (booking_id,),
        ).fetchone()
        if not row:
            return jsonify({"error": "Booking not found."}), 404
        if row["crew_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: cannot cancel another crew member's shift."}), 403
        if row["attendance_id"] is not None:
            return jsonify({"error": "Cannot cancel after venue check-in is verified."}), 409

        conn.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
        conn.commit()
        return jsonify({"message": "Shift booking cancelled and slot freed."}), 200
    finally:
        conn.close()


@app.route("/api/crew/<int:crew_id>/dashboard", methods=["GET"])
@require_auth("crew")
def crew_dashboard(crew_id):
    if crew_id != g.current_user["id"]:
        return jsonify({"error": "Forbidden: cannot view another crew member's dashboard."}), 403

    conn = get_db_connection()
    try:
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
                e.dress_code,
                e.work_notes,
                e.status AS event_status,
                a.check_in_time,
                a.verified_by,
                p.id AS payout_id,
                p.amount AS payout_amount,
                COALESCE(p.bonus_amount, 0) AS bonus_amount,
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
                "crew": g.current_user,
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
@require_auth("crew")
def venue_checkin():
    data = request.get_json(silent=True) or {}
    booking_id = data.get("booking_id")
    pin = (data.get("pin") or "").strip()

    if not booking_id or not pin:
        return jsonify({"error": "booking_id and 4-digit Venue PIN are required."}), 400

    conn = get_db_connection()
    try:
        row = conn.execute(
            """
            SELECT
                b.id AS booking_id,
                b.crew_id,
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
        if row["crew_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: booking belongs to another crew member."}), 403
        if row["attendance_id"] is not None:
            return jsonify({"error": "Attendance is already verified for this shift."}), 409

        if pin != row["venue_pin"]:
            return jsonify({"error": "Incorrect 4-digit Venue PIN."}), 400

        now_iso = datetime.now().isoformat(timespec="seconds")
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            """
            INSERT INTO attendance (booking_id, check_in_time, verified_by)
            VALUES (?, ?, 'pin')
            """,
            (booking_id, now_iso),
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
                    "message": "Venue check-in verified via 4-digit PIN.",
                    "verified_by": "pin",
                    "check_in_time": now_iso,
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
@require_auth("admin")
def mark_payout_paid(payout_id):
    data = request.get_json(silent=True) or {}
    transaction_ref = (data.get("transaction_ref") or "").strip()
    if not transaction_ref:
        return jsonify({"error": "UPI transaction reference is required."}), 400

    try:
        bonus_amount = int(data.get("bonus_amount") or 0)
    except (ValueError, TypeError):
        return jsonify({"error": "Bonus amount must be a valid integer."}), 400
    if bonus_amount < 0:
        return jsonify({"error": "Bonus amount cannot be negative."}), 400

    conn = get_db_connection()
    try:
        payout = conn.execute(
            """
            SELECT p.*, e.admin_id
            FROM payouts p
            JOIN bookings b ON b.id = p.booking_id
            JOIN events e ON e.id = b.event_id
            WHERE p.id = ?
            """,
            (payout_id,),
        ).fetchone()
        if not payout:
            return jsonify({"error": "Payout record not found."}), 404
        if payout["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403
        if payout["status"] == "paid":
            return jsonify({"error": "Payout has already been settled."}), 409

        paid_at = datetime.now().isoformat(timespec="seconds")
        new_total = payout["amount"] + bonus_amount
        conn.execute(
            """
            UPDATE payouts
            SET status = 'paid', amount = ?, bonus_amount = ?, transaction_ref = ?, paid_at = ?
            WHERE id = ?
            """,
            (new_total, bonus_amount, transaction_ref, paid_at, payout_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM payouts WHERE id = ?", (payout_id,)
        ).fetchone()
        return jsonify({"payout": dict(updated)})
    finally:
        conn.close()


@app.route("/api/events/<int:event_id>/pay-all", methods=["POST"])
@require_auth("admin")
def pay_all_pending_for_event(event_id):
    data = request.get_json(silent=True) or {}
    batch_ref = (data.get("transaction_ref") or "").strip() or f"UPIBATCH{random.randint(100000, 999999)}"

    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404
        if event["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403

        pending_rows = conn.execute(
            """
            SELECT p.id, p.amount
            FROM payouts p
            JOIN bookings b ON b.id = p.booking_id
            WHERE b.event_id = ? AND p.status = 'pending'
            """,
            (event_id,),
        ).fetchall()

        if not pending_rows:
            return jsonify({"error": "No pending payouts to settle for this event."}), 400

        paid_at = datetime.now().isoformat(timespec="seconds")
        total_settled = sum(r["amount"] for r in pending_rows)
        conn.execute("BEGIN IMMEDIATE")
        for idx, r in enumerate(pending_rows, start=1):
            conn.execute(
                """
                UPDATE payouts
                SET status = 'paid', transaction_ref = ?, paid_at = ?
                WHERE id = ?
                """,
                (f"{batch_ref}-{idx}", paid_at, r["id"]),
            )
        conn.commit()
        return jsonify(
            {
                "paid_count": len(pending_rows),
                "total_settled": total_settled,
                "transaction_ref": batch_ref,
            }
        )
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


@app.route("/api/events/<int:event_id>/export-csv", methods=["GET"])
@require_auth("admin")
def export_event_csv(event_id):
    conn = get_db_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            return jsonify({"error": "Event not found."}), 404
        if event["admin_id"] != g.current_user["id"]:
            return jsonify({"error": "Forbidden: you do not own this event."}), 403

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
                COALESCE(p.bonus_amount, 0) AS bonus_inr,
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
                "Bonus (INR)",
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
                    r["bonus_inr"],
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
