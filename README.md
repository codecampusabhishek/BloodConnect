<<<<<<< HEAD
# BloodConnect
=======
# BloodConnect — Premium Blood Donation Management Platform

BloodConnect is a full-stack humanitarian healthcare web application built on the **MERN stack** (Node.js, Express, MongoDB / Mongoose, React, Leaflet, and Socket.IO). It connects voluntary blood donors, patients in critical clinical need, accredited trauma hospitals, and licensed blood banks into an integrated, real-time emergency care network designed with a nonprofit **White & Burgundy Editorial Aesthetic** inspired by humanitarian organizations.

---

## Design Vision & Brand Identity

BloodConnect is crafted according to an editorial, humanitarian design language:
- **Clean white backgrounds** with generous negative space.
- **Deep burgundy (`#941B27`)** and **dark crimson (`#B51F32`)** accents.
- **Large, sophisticated serif headlines** (`Playfair Display`) paired with clean sans-serif body typography (`Inter`).
- **Circular impact statistics** with a prominent, enlarged central burgundy circle with white typography.
- **Horizontal Burgundy Emergency Countdown Ribbon** communicating urgency without visual alarm.
- **Editorial asymmetrical layouts** with rounded photographic frames and subtle floating blood-drop motifs.
- **Interactive OpenStreetMap Leaflet Radar** mapping available donors while preserving residential privacy.

---

## System Architecture & Technology Stack

```
bloodconnect/
├── backend/
│   ├── src/
│   │   ├── config/             # Dual-engine DB (Mongoose / Persistent In-Memory)
│   │   ├── controllers/        # Modular API controllers (Auth, Donor, SOS, Inventory, Chat, Admin...)
│   │   ├── middleware/         # JWT Auth, Role Guards, Rate Limiter, Error Handler, Audit Logger
│   │   ├── models/             # 13 Mongoose-compatible Data Models
│   │   ├── routes/             # Express API route modules
│   │   ├── services/           # Smart Matching Engine, SOS Dispatch, Inventory, Rewards
│   │   ├── sockets/            # Socket.IO Real-Time Engine (SOS broadcast & Private Chat)
│   │   ├── utils/              # Seed script for realistic demo records
│   │   └── server.js           # Server entry point & static client server
│   ├── .env.example            # Environment variables template
│   └── package.json            # Backend dependencies & npm scripts
├── frontend/
│   ├── public/
│   │   └── index.html          # Interactive single-page client with live API & Leaflet map
│   ├── src/
│   │   ├── components/         # Hero, Stats, Countdown, About, Features, Campaigns, Nav, Footer
│   │   ├── context/            # AuthContext, SocketContext
│   │   ├── pages/              # Home, FindDonors, Emergency, BloodBanks, Campaigns, Dashboards
│   │   ├── services/           # Axios API client
│   │   ├── App.jsx             # React Router structure
│   │   ├── main.jsx            # React root mount
│   │   └── index.css           # Tailwind & typography styling
│   ├── tailwind.config.js      # Custom burgundy & serif design system tokens
│   ├── vite.config.js          # Vite build configuration & API reverse proxy
│   └── package.json            # Frontend dependencies
├── tests/                      # Automated test suite (Auth, Matching, SOS, Guards)
└── README.md                   # Complete architectural and operational documentation
```

---

## Core Data Models

The platform implements 13 modular data models:
1. `User`: Core authentication, hashed credentials, role assignment, verified state, contact phone detail.
2. `DonorProfile`: Blood group, availability toggle, 56-day WHO interval, reward points, badges.
3. `BloodRequest`: Patient intake, units needed, hospital, urgency level, status pipeline.
4. `DonationRecord`: Auditable donation event, certificate number, verification status.
5. `Hospital`: Accredited center license, address, 24/7 emergency contact, coordinates.
6. `BloodInventory`: 8 blood groups stock (A+, A-, B+, B-, AB+, AB-, O+, O-), status, shelf-life.
7. `Campaign`: Mobile blood drives, donor galas, dates, locations, target units.
8. `Conversation`: Private authorized messaging thread between donor and recipient.
9. `Message`: Encrypted text messages with timestamps and read states.
10. `Notification`: In-app push alerts for Emergency SOS, matches, and badge unlocks.
11. `RewardTransaction`: Points credit/debit audit trail.
12. `VerificationRecord`: Institutional license and donor identity review queue.
13. `AuditLog`: Immutable platform governance trail.

---

## Smart Rule-Based Matching Engine

Matching does not replace clinical cross-matching but accelerates candidate discovery using a transparent scoring algorithm:
- **Clinical RBC Compatibility (35 pts)**: Clinically reviewed matrix (e.g. O- universal donor, AB+ universal recipient).
- **Proximity & Distance (30 pts)**: Haversine distance calculations (<5 km = 30 pts; <15 km = 24 pts; <35 km = 16 pts).
- **Current Availability (15 pts)**: Real-time donor availability toggle.
- **Clinical 56-Day Recovery Cycle (10 pts)**: Adheres to WHO recovery guidelines for whole blood donation.
- **Verification Status (5 pts)**: Verified community identity badge.
- **Historical Response Rate (5 pts)**: Verified responsiveness to previous emergency pings.

---

## Real-Time Emergency SOS Broadcast

1. **Sub-second Dispatch**: Dispatches alerts to matching donors via Socket.IO rooms (`emergency_sos_room`, `user_{id}`).
2. **Duplicate Prevention**: Requester-level rate limiting prevents spamming within a 60-second cooldown window.
3. **Live Response Pipeline**: Donors confirm arrival ETA (15m, 20m, 30m, 45m).
4. **Audit Trail**: Every SOS broadcast and allocation is logged in `AuditLog`.

---

## Demo Personas & Credentials

| Role | Name | Email | Password | Details |
| :--- | :--- | :--- | :--- | :--- |
| **Chief Admin** | Rajesh Sharma | `rajeshsharma01@gmail.com` | `Rajeshx1@123` | Full administrative authority & verification queue |
| **Universal Donor** | Ramesh Singh | `rameshsingh090@gmail.com` | `Rameshx1@123` | O- Negative, Govardhan Chauraha, Mathura, 12 donations |
| **Voluntary Donor** | Priya Sharma | `priyasharma21@gmail.com` | `Priyax1@123` | A+ Positive, Vrindavan, Mathura, 5 donations |
| **Voluntary Donor** | Ankit Yadav | `ankityadav45@gmail.com` | `Ankitx1@123` | B+ Positive, Barsana, Mathura, 7 donations |
| **Recipient** | Suresh Verma | `sureshverma09@gmail.com` | `Sureshx1@123` | Mathura, active emergency blood request |
| **Recipient** | Kavita Nair | `kavitanair24@gmail.com` | `Kavitax1@123` | Vrindavan, Mathura |

---

## Quick Start & Running Commands

### 1. Backend Server
```bash
cd backend
npm install
# Copy .env.example to .env and fill in the credentials described below.
# Populate realistic demo records
node src/utils/seed.js

# Launch the production HTTP & WebSocket server
node src/server.js
```
The server will boot on `http://localhost:5000` with the live API and interactive single-page client.

### 2. Automated Tests
```bash
# Run the built-in Node 18 test suite
node --test tests/*.test.js
```
All automated test suites (Authentication, Authorization Guards, Smart Matching Rules, Emergency SOS Rate Limiting, Email OTP Verification & Chatbot) run and pass.

### 3. Frontend Development (Optional for Vite dev server)
```bash
cd frontend
npm install
npm run dev
```

### Authentication, Email OTP, and AI assistant configuration

Copy `backend/.env.example` to `backend/.env`; it is intentionally the only place provider credentials are configured. Never commit that file.

- **Email authentication / email OTP:** Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` with an SMTP provider. New registrations receive a six-digit email OTP and can verify from **Verify** in the navigation. Mobile numbers are stored as standard contact/profile details in E.164 format (for example, `+919876543210`) without requiring SMS or mobile OTP verification.
- **AI assistant:** Configure `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`). Signed-in users can open the burgundy assistant button at the lower right. Requests are made server-side; the key is never sent to the browser. The assistant gives general blood-donation and site guidance and displays an emergency-care disclaimer.

If a provider is not configured, its feature responds with a clear setup message instead of silently pretending that a code or AI response was sent.

---

## Security & Privacy Practices

- **Zero Address Leakage**: Exact residential donor addresses and private phone numbers are never exposed to the public; only approximate regional neighborhoods and distance radii are rendered.
- **Salted Password Hashing**: Cryptographic bcrypt / PBKDF2 key derivation.
- **JWT Cryptographic Verification**: Tamper-proof HS256 authentication tokens with expiration timestamps.
- **Rate Limiting**: Defends against brute-force attacks and broadcast flooding.
- **Audit Logging**: Every administrative action, inventory update, and SOS dispatch is logged with operator ID, IP, and timestamp.

> Storage: set `MONGO_URI` in `backend/.env` to your MongoDB Atlas connection string and all data is stored in Atlas. Leave it empty to use the local JSON file store (`backend/data/bloodconnect_db.json`). On first start with an empty database the demo data is seeded automatically (`AUTO_SEED=false` to disable). Copy existing local data to Atlas with `cd backend && npm run migrate`. `GET /api/health` shows which database is active.
>>>>>>> bc40806 (Prepare BloodConnect for Vercel + Render + Atlas deployment)
