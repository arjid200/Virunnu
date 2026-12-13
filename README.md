# വിരുന്ന് · Virunnu

An on-demand catering workforce platform built for Kerala's hospitality and banquet catering domain — connecting catering agencies with part-time event crew, featuring concurrency-safe shift claiming, GPS & 4-digit Venue PIN gate verification, and UPI payout settlement with CSV wage exports.

---

## Architecture & Tech Stack

- **Backend:** Python (Flask) + SQLite (`PRAGMA foreign_keys = ON`, `BEGIN IMMEDIATE` concurrency-safe booking lock, Haversine 200m GPS verification, CSV wage export)
- **Frontend:** React 18 (Vite) + Custom CSS (`src/styles/tokens.css`) + **Motion (`motion/react`)** + **Anime.js v4 (`animejs`)** + Lucide Icons
- **Design System:** *Kerala Kasavu & Banana Leaf Editorial* (`#FAF7F0` Kasavu cotton, `#143D29` Banana Leaf green, `#C69320` Kasavu gold, `Plus Jakarta Sans`, `Noto Sans Malayalam`, `JetBrains Mono`)

```text
virunnu/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py              # Flask REST API + CORS + CSV export
│   ├── database.py         # SQLite schema + realistic Kerala demo seeder
│   ├── requirements.txt
│   └── virunnu.db          # Auto-created & seeded on first run
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js      # Proxies /api -> http://127.0.0.1:5000
    └── src/
        ├── styles/tokens.css
        ├── hooks/useAnimeScope.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── KasavuDivider.jsx
        │   ├── AuthModal.jsx
        │   └── AnimatedCounter.jsx
        ├── pages/
        │   ├── LandingPage.jsx
        │   ├── AdminDashboard.jsx
        │   └── CrewDashboard.jsx
        ├── App.jsx
        └── main.jsx
```

---

## Local Setup

### 1. Backend (Flask + SQLite)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python database.py
python app.py
```
Backend runs at `http://127.0.0.1:5000`.

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## Demo Credentials

Both accounts are pre-seeded automatically on first run (and available via **1-Click Demo Fill** inside the Login modal):

| Role | Name | Phone | Password | Extra |
| :--- | :--- | :--- | :--- | :--- |
| **Catering Admin** | Malabar Royal Caterers (Admin) | `9847000001` | `password123` | Agency Code: `KERALA26` |
| **Event Crew** | Arjun Nair | `9847000002` | `password123` | UPI: `arjun.nair@okaxis` |

**Today's Demo Venue PIN:** `4829` (*Grand Onam & Wedding Sadhya*, Bolgatty Palace Convention Centre, Kochi).
