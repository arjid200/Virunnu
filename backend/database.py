import os
import sqlite3
from datetime import date, datetime, timedelta
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "virunnu.db")


def get_db_connection():
    conn = sqlite3.connect(DB_PATH, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    conn = get_db_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('admin', 'crew')),
                agency_code TEXT,
                upi_id TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                admin_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                role_type TEXT NOT NULL,
                venue_name TEXT NOT NULL,
                city TEXT NOT NULL,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                event_date TEXT NOT NULL,
                shift_start TEXT NOT NULL,
                shift_end TEXT NOT NULL,
                slots_needed INTEGER NOT NULL CHECK(slots_needed > 0),
                pay_amount INTEGER NOT NULL CHECK(pay_amount > 0),
                dress_code TEXT NOT NULL DEFAULT 'Black Formal & White Shirt',
                work_notes TEXT NOT NULL DEFAULT 'Report 20 mins early · Meals provided',
                audience TEXT NOT NULL DEFAULT 'public' CHECK(audience IN ('public', 'members')),
                venue_pin TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'completed')),
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_id INTEGER NOT NULL,
                crew_id INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed')),
                booked_at TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(event_id, crew_id),
                FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
                FOREIGN KEY (crew_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS attendance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                booking_id INTEGER UNIQUE NOT NULL,
                check_in_time TEXT NOT NULL,
                verified_by TEXT NOT NULL CHECK(verified_by IN ('gps', 'pin')),
                FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS payouts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                booking_id INTEGER UNIQUE NOT NULL,
                amount INTEGER NOT NULL,
                bonus_amount INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'paid')),
                transaction_ref TEXT,
                paid_at TEXT,
                FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS agency_memberships (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                crew_id INTEGER NOT NULL,
                admin_id INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved')),
                joined_at TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(crew_id, admin_id),
                FOREIGN KEY (crew_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )
        conn.commit()
        ensure_event_columns(conn)
        seed_demo_data(conn)
        seed_agency_memberships(conn)
    finally:
        conn.close()


def seed_agency_memberships(conn):
    cnt = conn.execute("SELECT COUNT(*) AS cnt FROM agency_memberships").fetchone()["cnt"]
    if cnt > 0:
        return
    admin = conn.execute("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").fetchone()
    if not admin:
        return
    crew_rows = conn.execute(
        "SELECT id FROM users WHERE role = 'crew' AND phone IN ('9847000003', '9847000004')"
    ).fetchall()
    for c in crew_rows:
        conn.execute(
            "INSERT OR IGNORE INTO agency_memberships (crew_id, admin_id, status) VALUES (?, ?, 'approved')",
            (c["id"], admin["id"]),
        )
    conn.commit()


def ensure_event_columns(conn):
    cols = {
        row["name"]
        for row in conn.execute("PRAGMA table_info(events)").fetchall()
    }
    if "dress_code" not in cols:
        conn.execute(
            "ALTER TABLE events ADD COLUMN dress_code TEXT NOT NULL DEFAULT 'Black Formal & White Shirt'"
        )
    if "work_notes" not in cols:
        conn.execute(
            "ALTER TABLE events ADD COLUMN work_notes TEXT NOT NULL DEFAULT 'Report 20 mins early · Meals provided'"
        )
    if "audience" not in cols:
        conn.execute(
            "ALTER TABLE events ADD COLUMN audience TEXT NOT NULL DEFAULT 'public'"
        )
    mem_cols = {
        row["name"]
        for row in conn.execute("PRAGMA table_info(agency_memberships)").fetchall()
    }
    if "status" not in mem_cols:
        conn.execute(
            "ALTER TABLE agency_memberships ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'"
        )
    pay_cols = {
        row["name"]
        for row in conn.execute("PRAGMA table_info(payouts)").fetchall()
    }
    if "bonus_amount" not in pay_cols:
        conn.execute(
            "ALTER TABLE payouts ADD COLUMN bonus_amount INTEGER NOT NULL DEFAULT 0"
        )
    # Backfill realistic Kerala dress codes/notes on existing seeded events if still default
    defaults = [
        ("Grand Onam & Wedding Sadhya", "Kasavu Mundu & White Shirt", "Traditional Sadhya service on banana leaf · Breakfast & lunch provided"),
        ("Royal Nikah Evening Banquet", "Black Trousers & Crisp White Shirt", "Welcome drink & buffet refill · Dinner provided after service"),
        ("Corporate Tech Summit Gala Dinner", "All-Black Hospitality Formal", "Live counter coordination · Report 30 mins early for briefing"),
        ("Traditional Temple Festival Annadanam", "White Mundu & Clean Tee", "High-volume Sadhya & Annadanam prep · Meals included"),
    ]
    for title, dress, notes in defaults:
        conn.execute(
            """
            UPDATE events
            SET dress_code = ?, work_notes = ?
            WHERE title = ? AND dress_code = 'Black Formal & White Shirt'
            """,
            (dress, notes, title),
        )
    conn.execute(
        "UPDATE users SET name = 'Malabar Royal Caterers' WHERE name = 'Malabar Royal Caterers (Admin)'"
    )
    conn.execute(
        "UPDATE attendance SET verified_by = 'pin' WHERE verified_by = 'gps'"
    )
    conn.commit()


def seed_agency_memberships(conn):
    cnt = conn.execute("SELECT COUNT(*) AS cnt FROM agency_memberships").fetchone()["cnt"]
    if cnt > 0:
        return
    admin = conn.execute("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").fetchone()
    if not admin:
        return
    crew_rows = conn.execute(
        "SELECT id FROM users WHERE role = 'crew' AND phone IN ('9847000003', '9847000004')"
    ).fetchall()
    for c in crew_rows:
        conn.execute(
            "INSERT OR IGNORE INTO agency_memberships (crew_id, admin_id, status) VALUES (?, ?, 'approved')",
            (c["id"], admin["id"]),
        )
    conn.commit()


def seed_demo_data(conn):
    existing = conn.execute("SELECT COUNT(*) AS cnt FROM users").fetchone()["cnt"]
    if existing > 0:
        return

    pw_hash = generate_password_hash("password123")

    # 1. Users
    conn.execute(
        """
        INSERT INTO users (name, phone, password_hash, role, agency_code, upi_id)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        ("Malabar Royal Caterers", "9847000001", pw_hash, "admin", "KERALA26", None),
    )
    admin_id = conn.execute("SELECT last_insert_rowid()").fetchone()[0]

    crew_members = [
        ("Arjun Nair", "9847000002", "arjun.nair@okaxis"),
        ("Meera Menon", "9847000003", "meera@oksbi"),
        ("Fathima Rasheed", "9847000004", "fathima@okicici"),
        ("Basil Varghese", "9847000005", "basil@okhdfc"),
    ]
    crew_ids = []
    for name, phone, upi in crew_members:
        conn.execute(
            """
            INSERT INTO users (name, phone, password_hash, role, agency_code, upi_id)
            VALUES (?, ?, ?, 'crew', NULL, ?)
            """,
            (name, phone, pw_hash, upi),
        )
        crew_ids.append(conn.execute("SELECT last_insert_rowid()").fetchone()[0])

    # 2. Events (Today + Upcoming)
    today = date.today()
    events_data = [
        (
            admin_id,
            "Grand Onam & Wedding Sadhya",
            "Sadhya Leaf Server",
            "Bolgatty Palace Convention Centre",
            "Kochi",
            9.9894,
            76.2683,
            today.isoformat(),
            "08:30",
            "16:00",
            12,
            900,
            "Kasavu Mundu & White Shirt",
            "Traditional Sadhya service on banana leaf · Breakfast & lunch provided",
            "4829",
            "open",
        ),
        (
            admin_id,
            "Royal Nikah Evening Banquet",
            "Buffet & Welcome Drink Steward",
            "Lulu International Convention Centre",
            "Thrissur",
            10.5303,
            76.1950,
            (today + timedelta(days=2)).isoformat(),
            "17:00",
            "23:30",
            10,
            850,
            "Black Trousers & Crisp White Shirt",
            "Welcome drink & buffet refill · Dinner provided after service",
            "7314",
            "open",
        ),
        (
            admin_id,
            "Corporate Tech Summit Gala Dinner",
            "Live Counter & Hospitality Crew",
            "Infopark Phase II Auditorium",
            "Kakkanad",
            10.0088,
            76.3616,
            (today + timedelta(days=4)).isoformat(),
            "18:00",
            "23:00",
            8,
            950,
            "All-Black Hospitality Formal",
            "Live counter coordination · Report 30 mins early for briefing",
            "6190",
            "open",
        ),
        (
            admin_id,
            "Traditional Temple Festival Annadanam",
            "Kitchen & Serving Assistant",
            "Tripunithura Palace Grounds",
            "Ernakulam",
            9.9487,
            76.3464,
            (today + timedelta(days=6)).isoformat(),
            "07:00",
            "14:30",
            15,
            750,
            "White Mundu & Clean Tee",
            "High-volume Sadhya & Annadanam prep · Meals included",
            "2548",
            "open",
        ),
    ]

    event_ids = []
    for ev in events_data:
        conn.execute(
            """
            INSERT INTO events (
                admin_id, title, role_type, venue_name, city, lat, lng,
                event_date, shift_start, shift_end, slots_needed, pay_amount,
                dress_code, work_notes, venue_pin, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            ev,
        )
        event_ids.append(conn.execute("SELECT last_insert_rowid()").fetchone()[0])

    # 3. Seed 2 existing bookings with attendance + payouts (1 pending, 1 paid)
    # Meera Menon checked-in via PIN on Event 1 -> Pending payout
    conn.execute(
        "INSERT INTO bookings (event_id, crew_id, status) VALUES (?, ?, 'confirmed')",
        (event_ids[0], crew_ids[1]),
    )
    b1 = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    now_iso = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        "INSERT INTO attendance (booking_id, check_in_time, verified_by) VALUES (?, ?, 'pin')",
        (b1, now_iso),
    )
    conn.execute(
        "INSERT INTO payouts (booking_id, amount, status) VALUES (?, ?, 'pending')",
        (b1, 900),
    )

    # Fathima Rasheed checked-in via PIN on Event 1 -> Paid with UPI ref
    conn.execute(
        "INSERT INTO bookings (event_id, crew_id, status) VALUES (?, ?, 'confirmed')",
        (event_ids[0], crew_ids[2]),
    )
    b2 = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    conn.execute(
        "INSERT INTO attendance (booking_id, check_in_time, verified_by) VALUES (?, ?, 'pin')",
        (b2, now_iso),
    )
    conn.execute(
        """
        INSERT INTO payouts (booking_id, amount, status, transaction_ref, paid_at)
        VALUES (?, ?, 'paid', ?, ?)
        """,
        (b2, 900, "UPI4098127731", now_iso),
    )

    # Basil Varghese booked Event 2 (awaiting check-in)
    conn.execute(
        "INSERT INTO bookings (event_id, crew_id, status) VALUES (?, ?, 'confirmed')",
        (event_ids[1], crew_ids[3]),
    )

    conn.commit()


def seed_agency_memberships(conn):
    cnt = conn.execute("SELECT COUNT(*) AS cnt FROM agency_memberships").fetchone()["cnt"]
    if cnt > 0:
        return
    admin = conn.execute("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1").fetchone()
    if not admin:
        return
    crew_rows = conn.execute(
        "SELECT id FROM users WHERE role = 'crew' AND phone IN ('9847000003', '9847000004')"
    ).fetchall()
    for c in crew_rows:
        conn.execute(
            "INSERT OR IGNORE INTO agency_memberships (crew_id, admin_id, status) VALUES (?, ?, 'approved')",
            (c["id"], admin["id"]),
        )
    conn.commit()


if __name__ == "__main__":
    init_db()
    print(f"Database initialized and seeded at {DB_PATH}")
