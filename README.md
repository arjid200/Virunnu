<div align="center">

# വിരുന്ന് · Virunnu

**Kerala's On-Demand Catering Workforce Platform — Verified at the Venue.**

[![Python](https://img.shields.io/badge/Backend-Flask%203.1-143D29?style=for-the-badge&logo=flask&logoColor=FAF7F0)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-143D29?style=for-the-badge&logo=react&logoColor=C69320)](https://react.dev/)
[![SQLite](https://img.shields.io/badge/Database-SQLite%20WAL%2FFK-C69320?style=for-the-badge&logo=sqlite&logoColor=121513)](https://www.sqlite.org/)
[![Motion](https://img.shields.io/badge/Motion-Anime.js%20v4%20%2B%20Motion-143D29?style=for-the-badge)](https://motion.dev/)

*From Grand Sadhyas in Kochi to Royal Nikah banquets in Thrissur — agencies post live shifts, crew claim slots with zero overbooking, verify arrival with a **4-digit Venue PIN**, and settle **UPI** wages cleanly.*

</div>

---

## Highlights & Engineering

| Capability | How It Works |
| :--- | :--- |
| **Signed Auth & RBAC** | `itsdangerous` HMAC-signed bearer tokens (`7-day` TTL), strict `@require_auth("admin" \| "crew")` decorators, IDOR ownership checks, and `venue_pin` redaction from crew/public endpoints. |
| **Agency Invite Codes & Team Roster** | Crew join catering agencies with codes like `KERALA26` (`POST /api/crew/join-agency`), view **teammate names & roles only** (no phone/UPI exposure), and unlock **Members Only** shifts. |
| **Concurrency-Safe Shift Claiming & Cancel** | `POST /api/bookings` executes inside SQLite `BEGIN IMMEDIATE` so simultaneous crew requests can never exceed `slots_needed`; workers can cancel unverified shifts (`DELETE /api/bookings/<id>`) to free slots. |
| **4-Digit Venue PIN Gate** | Crew verify arrival at the banquet hall using the event's auto-generated **4-digit Venue PIN** with a 4-box keypad and radar pulse feedback. |
| **Dress Code & Work Notes** | Admins attach **Dress Code** (e.g., *Kasavu Mundu & White Shirt*) and reporting notes to every event, surfaced directly on Crew shift cards. |
| **Auto-Linked UPI Wage Ledger & Batch Pay** | Verified check-in creates a `pending` payout tied to the worker's UPI ID; admins settle individually, via **1-Click Demo Pay**, or **Pay All Pending** (`POST /api/events/<id>/pay-all`) and export **CSV wage sheets**. |
| **Mobile-First Kasavu & Banana Leaf UI** | Editorial `#FAF7F0` Kasavu cotton canvas, `#143D29` Banana Leaf green dispatch console, `#C69320` gold hairline borders, mobile hamburger drawer, animated `<KasavuDivider />`, **Anime.js v4**, and **Motion**. |

---

## System Flow

```mermaid
flowchart LR
    A["Agency Posts Shift<br/>(Auto 4-Digit Venue PIN)"] --> B["Crew Claims Slot<br/>(BEGIN IMMEDIATE Lock)"]
    B --> C["Venue Gate Check-In<br/>(4-Digit PIN Verify)"]
    C --> D["Attendance Verified"]
    D --> E["Pending UPI Payout"]
    E --> F["Agency Marks Paid<br/>& Exports CSV"]
```

---

## Project Structure

```text
Virunnu/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py              # Flask REST API, signed token auth, RBAC, CSV export
│   ├── database.py         # 5-table SQLite schema + Kerala demo seeder
│   ├── requirements.txt
│   └── virunnu.db          # Auto-created & seeded on first run
└── frontend/
    ├── index.html          # Plus Jakarta Sans, Noto Sans Malayalam, JetBrains Mono
    ├── package.json
    ├── vite.config.js      # Proxies /api -> http://127.0.0.1:5000
    └── src/
        ├── styles/tokens.css
        ├── hooks/useAnimeScope.js
        ├── components/     # Navbar (mobile drawer), KasavuDivider, SadhyaLeafExplorer, InteractivePinDemo, AuthModal, AnimatedCounter
        ├── pages/          # LandingPage, AdminDashboard, CrewDashboard
        └── App.jsx
```

---

## Quickstart

### 1. Backend (`http://127.0.0.1:5000`)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python database.py
python app.py
```

### 2. Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

---

## Demo Credentials

Pre-seeded automatically on first run (also available via **1-Click Demo Fill** inside the Login modal):

| Role | Account | Phone | Password | Details |
| :--- | :--- | :--- | :--- | :--- |
| **Catering Admin** | Malabar Royal Caterers | `9847000001` | `password123` | Agency Code: `KERALA26` |
| **Event Crew** | Arjun Nair | `9847000002` | `password123` | UPI: `arjun.nair@okaxis` |

> **Today's Demo Venue PIN:** `4829` (*Grand Onam & Wedding Sadhya*, Bolgatty Palace Convention Centre, Kochi).

---

## REST API Reference

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` · `/api/login` | Public | Account creation & signed token login |
| `GET` / `PATCH` | `/api/me` | Bearer | Verify session or update name, UPI ID & password |
| `GET` | `/api/notifications` | Bearer | Role-aware live alerts (pending requests, check-ins, payouts) |
| `GET` | `/api/public-stats` | Public | Live banquet counts & featured shifts for Landing Page |
| `GET` / `POST` | `/api/events` | Bearer | List shifts (`venue_pin` admin-only; `members` shifts gated) / Publish event + auto PIN |
| `PATCH` / `DELETE` | `/api/events/<id>` | Admin | Edit event / mark completed, or delete an owned event |
| `GET` | `/api/admin/members` | Admin | View joined/pending agency crew members (full details) |
| `POST` | `/api/admin/members/<id>/review` | Admin | Approve, decline, or remove an agency crew member |
| `POST` | `/api/crew/join-agency` | Crew | Request to join a catering agency using its invite code (`KERALA26`) |
| `GET` | `/api/crew/agencies` | Crew | List joined/pending agencies & privacy-safe teammates (names + roles only) |
| `DELETE` | `/api/crew/agencies/<admin_id>` | Crew | Cancel a pending join request or leave an agency |
| `GET` | `/api/events/<id>/roster` | Admin | Crew roster, attendance & payout status |
| `DELETE` | `/api/events/<id>/bookings/<booking_id>` | Admin | Remove unverified crew from an event roster & free slot |
| `POST` | `/api/bookings` | Crew | Atomic shift claim (`BEGIN IMMEDIATE`) |
| `DELETE` | `/api/bookings/<id>` | Crew | Cancel unverified shift & free slot |
| `GET` | `/api/crew/<id>/dashboard` | Crew | Crew wallet summary & shift history (IDOR-protected) |
| `POST` | `/api/checkin` | Crew | Verify arrival via 4-digit Venue PIN |
| `POST` | `/api/payouts/<id>/pay` | Admin | Settle payout with UPI transaction reference & optional `+₹` bonus |
| `POST` | `/api/events/<id>/pay-all` | Admin | Batch-settle all pending payouts for an event |
| `GET` | `/api/events/<id>/export-csv` | Admin | Download event attendance & wage sheet CSV |
