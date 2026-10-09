# LifeLink 🩺⚡

> **Instant Access. Better Outcomes.**  
> A QR-based emergency health information access system designed for mobile-first emergency responders and patients.

**Product:** LifeLink  
**Team:** LifeSync  
**Platform Target:** Mobile / Android Phone Demonstration (MERN Stack + Capacitor)

---

## 📋 Overview & Architecture

LifeLink provides an emergency healthcare infrastructure with a two-sided ecosystem:
1. **Patient Journey:** Registration, demographic profiles, emergency medical card configuration, and one-tap lock-screen QR generation.
2. **First Responder / Doctor Journey:** Emergency scanning interface, credential verification, instant access to critical life-saving information, and full immutable audit trail logging.

```text
LifeLink/
├── client/                     # React 18 + Vite Frontend
│   ├── public/                 # Static assets & favicons
│   ├── src/
│   │   ├── components/         # Reusable UI (Buttons, Badges, Cards, Navbar, BottomNav)
│   │   ├── context/            # AuthContext & persona state
│   │   ├── data/               # Simulated clinical mock records
│   │   ├── pages/              # 9 routed screens matching designs
│   │   ├── routes/             # AppRoutes router definitions
│   │   ├── services/           # API helper client with /health and /health/db probes
│   │   └── App.jsx             # Main application wrapper
│   └── package.json
│
├── server/                     # Node.js + Express + Mongoose Backend
│   ├── src/
│   │   ├── config/             # env.js (Environment variables), db.js (MongoDB Atlas)
│   │   ├── controllers/        # healthController.js (System & DB health checks)
│   │   ├── middleware/         # errorHandler, notFoundHandler, rateLimiter, validateRequest
│   │   ├── models/             # User.js, EmergencyProfile.js
│   │   ├── routes/             # healthRoutes.js, index.js
│   │   ├── utils/              # response.js (Standardized JSON responses)
│   │   └── server.js           # Express app, CORS, rate limits, body limits
│   ├── test/                   # health.test.js (Automated integration test)
│   └── package.json
│
├── .env.example                # Root environment template
├── .gitignore                  # Git rules
├── package.json                # Monorepo scripts
└── README.md                   # Documentation & Windows setup guide
```

---

## 🚀 Quick Setup Instructions (Windows Users)

### 1. Prerequisites
- **Node.js**: v18+ or v20+ (`node -v`)
- **MongoDB Atlas Account**: Connection URI string

### 2. Install All Dependencies

```powershell
npm run install:all
```

---

### 3. Environment Configuration

#### Server Setup (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
BODY_LIMIT=1mb

# MongoDB Atlas Connection String (Replace <username> and <password>)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/lifelink_db?retryWrites=true&w=majority

# Authentication
JWT_SECRET=your_jwt_secret_key_change_in_production_min_32_chars
JWT_EXPIRES_IN=7d
```

#### Client Setup (`client/.env`)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=LifeLink
VITE_APP_TAGLINE=Instant Access. Better Outcomes.
```

---

## 🩺 Backend Diagnostics & Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | System health check (uptime, memory, service status, environment) |
| `/api/health/db` | `GET` | Sanitized database connection status, cluster info, and ping probe latency |
| `/` | `GET` | Root API metadata and documentation overview |

---

## 🧪 Running Integration Tests

To run the automated backend health and database connection test:
```powershell
npm test --prefix server
```

---

## 💻 Running the Application

Run both frontend and backend concurrently:
```powershell
npm run dev
```

Or run separately:
- **Backend**: `npm run dev:server` (Available at `http://localhost:5000`)
- **Frontend**: `npm run dev:client` (Available at `http://localhost:5173`)

---

## 🔒 Security & Privacy Rules

- **Zero Credentials Exposure:** Sensitive credentials and full connection strings are masked from all diagnostic payloads and client endpoints.
- **Rate Limiting:** General API requests capped at 200 req/15min; sensitive routes capped at 30 req/15min.
- **Request Size Limiting:** Body payload limits enforced at `1mb`.
- **Sensitive Data Safety:** Passwords, tokens, Aadhaar numbers, and patient records are never logged in console outputs.
- **Simulation Disclaimer:** All identity and medical verification flows are demonstrated with mock schemas for safe prototype evaluation.

---

**© 2026 Team LifeSync • LifeLink Emergency System**
