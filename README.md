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

## 📱 Android Packaging & Deployment Guide (Capacitor)

The LifeLink web client is configured for native Android packaging using **Capacitor 8**:

* **Application Name:** `LifeLink`
* **Application ID / Package:** `com.lifesync.lifelink`
* **Web Output Directory:** `dist`
* **Hardware Permissions:** Camera enabled (`android.permission.CAMERA`) in `client/android/app/src/main/AndroidManifest.xml` for real-time QR scanning.

### 🌐 Network & API Configuration for Android

> [!IMPORTANT]
> **Understanding API Endpoints Across Devices:**
> * **Browser on PC:** `http://localhost:5000/api` works because the frontend and backend are on the same machine.
> * **Android Emulator:** Use `http://10.0.2.2:5000/api` (Android loopback address pointing to host PC).
> * **Physical Android Phone (Local Wi-Fi):** Use `http://<YOUR_PC_LAN_IP>:5000/api` (e.g. `http://192.168.1.50:5000/api`). Ensure your PC and phone are on the same Wi-Fi and PC firewall allows port 5000.
> * **Production Phone Deployment:** Set `VITE_API_BASE_URL` in `client/.env` to your public secure backend domain (e.g. `https://api.lifelink.app/api`).
> * **Never** ship `localhost` in production, and never bundle database credentials or secrets in the mobile app.

### 🛠️ Step-by-Step Android Build Commands

```powershell
# 1. Build the React web distribution assets
npm run build --prefix client

# 2. Sync web assets and plugins to the native Android project
npx cap sync android --prefix client

# 3. Open the project in Android Studio
npx cap open android --prefix client
```

### 📦 Building & Installing the Debug APK in Android Studio

1. In Android Studio, wait for Gradle sync to complete.
2. Select **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
3. Once the build completes, locate the APK at:
   `client/android/app/build/outputs/apk/debug/app-debug.apk`
4. Connect your Android phone with **USB Debugging** enabled, and click **Run 'app'** (Green Play button) or install directly via ADB:
   ```powershell
   adb install client/android/app/build/outputs/apk/debug/app-debug.apk
   ```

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
