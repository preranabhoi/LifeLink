# LifeLink 🩺⚡

> **Instant Access. Better Outcomes.**  
> A QR-based emergency health information access system designed for mobile-first emergency responders and patients.

**Product:** LifeLink  
**Team:** LifeSync  
**Platform Target:** Mobile / Android Phone Demonstration (MERN Stack + Capacitor)

---

## 📋 Overview & Problem Solved

In critical medical emergencies, unconscious or traumatized patients often cannot communicate vital medical history (allergies, chronic conditions, blood group, current medications, emergency contacts).

**LifeLink** solves this with a two-sided secure emergency ecosystem:
1. **Patient Journey:** Easy registration, verified demographic profiles, emergency medical card configuration, and one-tap lock-screen QR generation.
2. **First Responder / Doctor Journey:** Emergency scanning interface, credential verification, instant access to critical life-saving information, and full audit trail logging.

---

## 🏗️ Project Architecture (Monorepo)

```text
LifeLink/
├── client/                     # React + Vite Frontend
│   ├── public/                 # Static assets & favicons
│   ├── src/
│   │   ├── assets/             # Brand logos & icons
│   │   ├── components/         # Reusable UI components
│   │   │   ├── common/         # Buttons, Badges, Cards, Navbar, Footer
│   │   │   └── layout/         # AppLayout, MobileFrame (Android Mockup)
│   │   ├── context/            # AuthContext & state providers
│   │   ├── hooks/              # Custom React hooks
│   │   ├── pages/              # Routed pages (Home, NotFound)
│   │   ├── routes/             # AppRoutes configuration
│   │   ├── services/           # API services & health checks
│   │   ├── utils/              # Client helpers & constants
│   │   ├── App.jsx             # Root React application
│   │   ├── index.css           # Tailwind CSS directives & theme
│   │   └── main.jsx            # Application entry point
│   ├── .env.example            # Client environment variable template
│   ├── index.html              # HTML entry point
│   ├── package.json            # Client dependencies & scripts
│   ├── postcss.config.js       # PostCSS config
│   ├── tailwind.config.js      # Tailwind CSS brand color config
│   └── vite.config.js          # Vite config with /api proxy
│
├── server/                     # Node.js + Express Backend
│   ├── src/
│   │   ├── config/             # DB & Environment configs (db.js, env.js)
│   │   ├── controllers/        # Request handlers (healthController.js)
│   │   ├── middleware/         # Auth, Error & 404 middlewares
│   │   ├── models/             # Mongoose schemas (User.js, EmergencyProfile.js)
│   │   ├── routes/             # Modular API routes (healthRoutes.js, index.js)
│   │   ├── utils/              # Standardized API response helpers
│   │   └── server.js           # Express app & listener
│   ├── .env.example            # Server environment variable template
│   └── package.json            # Server dependencies & scripts
│
├── .env.example                # Root master environment variable template
├── .gitignore                  # Git ignore rules for node_modules & secrets
├── package.json                # Root package with monorepo scripts
└── README.md                   # Project documentation & Windows setup guide
```

---

## 🚀 Quick Setup Instructions (Windows Users)

### 1. Prerequisites
- **Node.js**: v18+ or v20+ recommended (Test via `node -v` in PowerShell)
- **Git**: Installed (Test via `git --version`)
- **MongoDB**: MongoDB Atlas free cluster connection URI or local MongoDB

### 2. Clone & Install Dependencies

Open **PowerShell** or **Command Prompt** in your project directory:

```powershell
# 1. Install all dependencies across Root, Server, and Client in one step:
npm run install:all
```

*(Alternatively, install manually in each folder):*
```powershell
npm install
cd server; npm install; cd ..
cd client; npm install; cd ..
```

---

### 3. Configure Environment Variables

Create `.env` files from the provided templates:

#### Option A: Server Environment Setup
Create `server/.env` with:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/lifelink_db?retryWrites=true&w=majority
JWT_SECRET=lifelink_dev_secret_key_change_in_production
JWT_EXPIRES_IN=7d
```
> *Note: If MongoDB URI is not configured yet, the server will start in decoupled mode for development and health probes.*

#### Option B: Client Environment Setup
Create `client/.env` with:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=LifeLink
VITE_APP_TAGLINE=Instant Access. Better Outcomes.
```

---

### 4. Running the Application

You have multiple convenient ways to run the project on Windows:

#### Method 1: Run Both Client & Server Concurrently (Recommended)
```powershell
npm run dev
```

#### Method 2: Run Client and Server in Separate Terminals

**Terminal 1 (Backend Server):**
```powershell
npm run dev:server
# Server will run on: http://localhost:5000
# Health Check Endpoint: http://localhost:5000/api/health
```

**Terminal 2 (Frontend Client):**
```powershell
npm run dev:client
# Frontend will run on: http://localhost:5173
```

---

## 🩺 Verifying the Foundation Stage

1. Open your browser and navigate to: **`http://localhost:5173`**
2. You will see the **LifeLink Foundation Dashboard** with:
   - Live backend health-check monitor
   - Server uptime, API port, and database connectivity status
   - Interactive Android phone preview frame
   - Team LifeSync identity branding
3. Check the direct API health endpoint at: **`http://localhost:5000/api/health`**

---

## 🔒 Security & Verification Notice

In compliance with project safety guidelines and data privacy principles:
- **No secrets or credentials** are committed to the codebase.
- **Identity Verification Notice:** This prototype utilizes simulated/mock verification flows. Real UIDAI/Aadhaar production verification is neither implemented nor claimed as verified.

---

## 🗺️ Project Roadmap (Subsequent Stages)

- [x] **Stage 1 (Current):** Monorepo foundation, React 18 / Vite setup, Express backend, modular architecture, health monitoring, Android preview container.
- [ ] **Stage 2:** Patient registration, authentication (JWT + bcrypt), profile management, and mock identity verification.
- [ ] **Stage 3:** QR Code generation engine (`qrcode`), dynamic lock-screen QR card view, doctor registration and medical credential verification.
- [ ] **Stage 4:** Emergency QR scanner integration (`html5-qrcode`), role-based access control (Doctor Full Access vs Paramedic Emergency Summary), and immutable audit trail logging.
- [ ] **Stage 5:** Capacitor Android wrapping, local offline caching, and final deployment optimization.

---

**© 2026 Team LifeSync • LifeLink Emergency System**
