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

# MongoDB Connection String
MONGODB_URI=mongodb://127.0.0.1:27017/lifelink_db

# Authentication
JWT_SECRET=lifelink_secure_jwt_secret_key_minimum_32_characters_2026
JWT_EXPIRES_IN=7d

# Gmail SMTP OTP Configuration (Nodemailer)
# 1. Google Account > Security > 2-Step Verification > App passwords
# 2. Generate 16-character App password and paste into SMTP_PASS:
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_character_gmail_app_password
EMAIL_FROM=LifeLink Emergency <your_email@gmail.com>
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

## 📱 Mobile-First Progressive Web App (PWA)

LifeLink is engineered as a mobile-first, installable Progressive Web App (PWA) that runs directly in modern mobile browsers (especially Google Chrome on Android / Redmi devices) without requiring Android Studio, Capacitor, or a compiled APK:

- **Web App Manifest**: Valid `manifest.webmanifest` with `display: "standalone"`, primary brand colors (`#0284c7`), and high-resolution icons (192x192, 512x512, and maskable 512x512).
- **Service Worker (`sw.js`)**: Network-first strategy for navigation with static asset pre-caching and an offline fallback (`/offline.html`). **Zero medical records or `/api/*` endpoints are ever cached in the service worker.**
- **Browser-Based QR Scanner**: Real-time rear-camera scanning powered by `html5-qrcode`, with support for camera permission handling, QR image file upload, and secure manual code fallback.
- **Lock-Screen Wallpaper Generator**: Generates a high-contrast emergency card wallpaper containing the patient's opaque QR code and LifeLink branding that patients can set directly as their phone's lock-screen background.

### 📲 Testing on Android (Redmi / Chrome)

1. **Local Wi-Fi Testing**:
   - Run the development servers: `npm run dev`
   - Determine your computer's local IP address (`ipconfig` on Windows, e.g. `192.168.1.100`).
   - Open Chrome on your Redmi phone and browse to `http://192.168.1.100:5173`.
   - *Note on Camera*: Browsers restrict `navigator.mediaDevices.getUserMedia` to `localhost` or `https://`. For physical phone camera scanning across LAN, either test via Chrome's insecure origins flag (`chrome://flags/#unsafely-treat-insecure-origin-as-secure` with your LAN IP), use an HTTPS tunnel (e.g., `ngrok http 5173`), or deploy to an HTTPS cloud host.

2. **Installing the PWA**:
   - Tap the **Install App** button in the LifeLink top navigation bar, or open Chrome's three-dot menu (⋮) and tap **"Add to Home screen"** or **"Install app"**.
   - Confirm the prompt. LifeLink will appear on your home screen and launcher.
   - Launch it: it opens in standalone mode with no browser URL bar or navigation chrome.

---

## ☁️ Deployment Guide

### Architecture Overview
- **Frontend**: Static SPA built via Vite (`npm run build --prefix client`), deployable to Vercel, Netlify, or Render Static Site.
- **Backend**: Node.js / Express web service, deployable to Render, Railway, Fly.io, or Heroku.
- **Database**: MongoDB Atlas cloud cluster.

### 1. MongoDB Atlas Setup
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with username and password.
3. In Network Access, add `0.0.0.0/0` (Allow Access from Anywhere) to permit cloud backend connections.
4. Obtain the connection string: `mongodb+srv://<username>:<password>@cluster0.mongodb.net/lifelink_db?retryWrites=true&w=majority`.

### 2. Backend Deployment (e.g. Render / Railway)
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/health` or `/api/health`
- **Environment Variables**:
  ```env
  NODE_ENV=production
  PORT=5000
  MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/lifelink_db?retryWrites=true&w=majority
  JWT_SECRET=<generate_a_secure_random_64_character_hex_string>
  JWT_EXPIRES_IN=7d
  CLIENT_URL=https://your-lifelink-frontend.vercel.app
  ```

### 3. Frontend Deployment (e.g. Vercel / Netlify / Render)
- **Root Directory**: `client`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  ```env
  VITE_API_BASE_URL=https://your-lifelink-backend.onrender.com/api
  VITE_APP_NAME=LifeLink
  VITE_APP_TAGLINE=Instant Access. Better Outcomes.
  ```

---

## 📱 Legacy Android / Capacitor Support (Optional)

The native Capacitor project remains intact in `client/android/` for developers who wish to compile a native Android APK:

* **Application ID:** `com.lifesync.lifelink`
* **Sync command**: `npm run cap:sync --prefix client`
* **Open in Studio**: `npm run cap:open --prefix client`

---

## 🔒 Identity Verification & Compliance Architecture

LifeLink incorporates strict privacy and identity verification safety policies:

1. **Honest Identity Statuses:**
   - `not_started`: Default state for newly registered accounts.
   - `demo_verified`: In-app prototype demonstration state acknowledging test identity usage.
   - `pending_review`: Manual review state for doctor/staff credential verification.
2. **Mandatory UI Disclaimer:**
   - Prominently displays: `"Demo verification only — not verified by UIDAI."` across all user profiles, access views, and demonstration flows.
3. **Zero Sensitive PII Collection:**
   - Real 12-digit Aadhaar numbers, biometric data, Aadhaar OTPs, and government identity document uploads are **never** requested, collected, or stored in this demonstration system.
4. **Orthogonal Role Boundaries:**
   - Completing demo identity verification (`demo_verified`) does **not** grant doctor clinical access (`doctorVerificationStatus: 'approved'`). Doctor medical record access strictly requires hospital administrator manual review.

---

## 🏛️ Requirements for Future Genuine Authorized Verification Integration

To transition from this prototype demonstration to a certified production deployment in India:

1. **UIDAI Authorized User Agency (AUA) / KYC User Agency (KUA) Partnership:**
   - Procure official licensing or integrate via a CERT-In certified ASA/KUA partner (e.g., NSDL, Protean, Karza/Perfios, Signzy, or Digilocker API gateway).
   - Implement Aadhaar Paperless Offline e-KYC (XML/ZIP with Share Code) or Virtual ID (VID) authentication to avoid storing raw Aadhaar numbers.
2. **ABDM (Ayushman Bharat Digital Mission) Compliance:**
   - Integrate with the National Health Authority (NHA) ABDM Sandbox to create and link ABHA (Ayushman Bharat Health Account) IDs (14 digits) using official OTP or biometric consent.
   - Adhere to the ABDM Health Information Provider (HIP) and Health Information User (HIU) consent manager specifications.
3. **Medical Professional Verification:**
   - Integrate with the National Medical Commission (NMC) Indian Medical Register (IMR) API or state medical council registries to digitally verify physician registration numbers and active practicing licenses.
4. **Data Protection & Legal Compliance:**
   - Comply with the Digital Personal Data Protection Act (DPDP Act 2023), ISO 27001, and DISHA (Digital Information Security in Healthcare Act) guidelines, including purpose limitation, consent manager logs, and end-to-end data encryption at rest (AES-256) and in transit (TLS 1.3).

---

## 🔒 Security & Privacy Rules

- **Zero Credentials Exposure:** Sensitive credentials and full connection strings are masked from all diagnostic payloads and client endpoints.
- **Rate Limiting:** General API requests capped at 200 req/15min; sensitive routes capped at 30 req/15min.
- **Request Size Limiting:** Body payload limits enforced at `1mb`.
- **Sensitive Data Safety:** Passwords, tokens, Aadhaar numbers, and patient records are never logged in console outputs.
- **Simulation Disclaimer:** All identity and medical verification flows are demonstrated with mock schemas for safe prototype evaluation.

---

**© 2026 Team LifeSync • LifeLink Emergency System**
