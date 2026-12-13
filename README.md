<div align="center">

# വിരുന്ന് · VIRUNNU

**Kerala's On-Demand Catering Workforce Platform — Verified at the Venue.**

[![Python](https://img.shields.io/badge/Backend-Flask%203.1-143D29?style=for-the-badge&logo=flask&logoColor=FAF7F0)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-143D29?style=for-the-badge&logo=react&logoColor=C69320)](https://react.dev/)
[![SQLite](https://img.shields.io/badge/Database-SQLite%20WAL%2FFK-C69320?style=for-the-badge&logo=sqlite&logoColor=121513)](https://www.sqlite.org/)
[![Motion](https://img.shields.io/badge/Motion-Anime.js%20v4%20%2B%20Motion-143D29?style=for-the-badge)](https://motion.dev/)

*From Grand Sadhyas in Kochi to Royal Nikah banquets in Thrissur — agencies post live shifts, crew claim slots with zero overbooking, verify arrival via **200m GPS** or **4-digit Venue PIN**, and settle **UPI** wages cleanly.*

</div>

---

## Highlights & Engineering

| Capability | How It Works |
| :--- | :--- |
| **Concurrency-Safe Shift Claiming** | `POST /api/bookings` executes inside SQLite `BEGIN IMMEDIATE` so simultaneous crew requests can never exceed `slots_needed`. |
| **Dual Venue Gate Verification** | Crew verify arrival at the banquet hall using **Haversine GPS (`<= 200m`)** or an event-specific **4-digit Venue PIN**. |
| **Auto-Linked UPI Wage Ledger** | Verified check-in automatically creates a `pending` payout tied to the worker's UPI ID; agencies settle with a UPI Ref ID and export **CSV wage sheets**. |
| **Kerala Kasavu & Banana Leaf UI** | Editorial `#FAF7F0` Kasavu cotton canvas, `#143D29` Banana Leaf green dispatch cards, `#C69320` gold hairline borders, custom animated SVG `<KasavuDivider />`, **Anime.js v4**, and **Motion (`layoutId`)** tabs. |

---

## System Flow

```mermaid
flowchart LR
    A["Agency Posts Shift<br/>(GPS + 4-Digit PIN)"] --> B["Crew Claims Slot<br/>(BEGIN IMMEDIATE Lock)"]
    B --> C{"Venue Gate Check-In"}
    C -->|"GPS <= 200m"| D["Attendance Verified"]
    C -->|"4-Digit Venue PIN"| D
    D --> E["Pending UPI Payout"]
    E --> F["Agency Marks Paid<br/>& Exports CSV"]
```

---

## Project Structure

```text
virunnu/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py              # Flask REST API, Haversine GPS, CSV export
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
        ├── components/     # Navbar, KasavuDivider, AuthModal, AnimatedCounter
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
| **Catering Admin** | Malabar Royal Caterers (Admin) | `9847000001` | `password123` | Agency Code: `KERALA26` |
| **Event Crew** | Arjun Nair | `9847000002` | `password123` | UPI: `arjun.nair@okaxis` |

> **Today's Demo Venue PIN:** `4829` (*Grand Onam & Wedding Sadhya*, Bolgatty Palace Convention Centre, Kochi).

---

## REST API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/register` · `/api/login` | Account creation & authentication |
| `GET` | `/api/public-stats` | Live banquet counts & featured shifts for Landing Page |
| `GET` / `POST` | `/api/events` | List shifts with remaining slots / Publish event + auto PIN |
| `GET` | `/api/events/<id>/roster` | Admin crew roster, attendance method & payout status |
| `POST` | `/api/bookings` | Atomic shift claim (`BEGIN IMMEDIATE`) |
| `GET` | `/api/crew/<id>/dashboard` | Crew wallet summary & shift history |
| `POST` | `/api/checkin` | Verify via Haversine GPS (`<= 200m`) or 4-digit Venue PIN |
| `POST` | `/api/payouts/<id>/pay` | Settle payout with UPI transaction reference |
| `GET` | `/api/events/<id>/export-csv` | Download event attendance & wage sheet CSV |
