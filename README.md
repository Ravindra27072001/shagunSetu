# ShagunSetu

Production-oriented MERN stack app for digital wedding gifting (Indian weddings). Guests scan a QR, enter details, pay via UPI, and confirm; planners log in with OTP, create events, and track gifts.

## Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

## Quick start

### 1. MongoDB

Local example:

```bash
docker run -d -p 27017:27017 --name shagunsetu-mongo mongo:7
```

### 2. Backend

```bash
cd shagunsetu-backend
cp .env.example .env
# Edit .env: set MONGODB_URI, JWT_SECRET, and FIREBASE_PROJECT_ID (same as Firebase console)
npm run dev
```

API runs at `http://localhost:5000`. Health check: `GET /api/health`.

**Auth:** Planner login uses **Firebase Phone Authentication** (SMS is sent from the browser; no service account needed for SMS). Configure the web app (`VITE_FIREBASE_*`) and set **`FIREBASE_PROJECT_ID`** on the backend (same project ID as in the console) so the API can verify Firebase ID tokens with public keys—no `FIREBASE_SERVICE_ACCOUNT_JSON` required. Enable **Phone** sign-in in Firebase Authentication.

### 3. Frontend

```bash
cd shagunsetu-frontend
cp .env.example .env
# Set VITE_FIREBASE_* from Firebase console; optional VITE_API_URL
npm run dev
```

App runs at `http://localhost:5173`. By default the Vite dev server proxies `/api` to `http://localhost:5000`.

### Phone auth troubleshooting (`CONFIGURATION_NOT_FOUND` / `recaptchaConfig` 404)

Firebase Phone Auth on the web calls Identity Toolkit’s **reCAPTCHA Enterprise** config. If the Network tab shows `404` with `CONFIGURATION_NOT_FOUND` on `recaptchaConfig`:

1. **Google Cloud Console** (pick the **same** project as Firebase): enable **reCAPTCHA Enterprise API** — [API Library link](https://console.cloud.google.com/apis/library/recaptchaenterprise.googleapis.com).
2. **Firebase Console** → **Authentication** → **Sign-in method** → enable **Phone**.
3. **Authentication** → **Settings** → **Authorized domains** → include `localhost`.
4. If the **Web API key** has **Application restrictions**, either loosen them for development or allow the **Identity Toolkit API** (and related) so `identitytoolkit.googleapis.com` requests succeed.
5. SMS often requires a **Blaze** plan and correct test numbers / quotas—check Firebase usage and billing for your region.

## Project layout

- `shagunsetu-frontend` — Vite + React (React Router, Axios, QR codes)
- `shagunsetu-backend` — Express + Mongoose + JWT (`server/routes`, `controllers`, `models`, `middleware`)

## Product rules

- Guests never log in; money moves only via UPI to the host’s VPA.
- ShagunSetu records gift details after the guest taps **I paid** on the confirmation step.
