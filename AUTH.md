# AUTH.md — Google Authentication Credentials Setup Guide

This guide explains step by step how to obtain and configure the credentials required to activate **Google Sign-In (Google Identity Services)**, **MySQL**, and **JWT authentication** in Redline Emergency Blood Bank.

---

## A. Google Cloud Console Setup

1. Open [https://console.cloud.google.com/](https://console.cloud.google.com/).
2. Sign in using your Google account.
3. Click the project selector at the top and **Create a new Google Cloud project** (or select an existing one).
4. In the left navigation menu, go to **APIs & Services → Google Auth Platform** (or **OAuth consent screen**).
5. Configure the **OAuth consent screen** and application branding (App name: `Redline Emergency`, User support email, Developer contact email).
6. Configure the **Audience** (External for general users, or Internal for Google Workspace) and add **Test users** if the app is in Testing mode.
7. Navigate to **Clients** (or **Credentials → Create Credentials → OAuth client ID**).
8. Select **Web application** as the application type.
9. Under **Authorized JavaScript origins**, add your frontend URLs:
   - Development: `http://localhost:5173` and `http://127.0.0.1:5173`
   - Production: `https://your-domain.com`
10. Under **Authorized redirect URIs**, leave empty if using the Google Identity Services (GIS) ID-token popup/button flow implemented in this project (or add your frontend origin if prompted by Google).
11. Click **Save** and copy your **Client ID**.

---

## B. Credentials Required

| Credential | Purpose | Where to obtain | Mandatory? |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Identifies the app to Google (backend & frontend) | Google Cloud OAuth Client | **Mandatory** |
| `GOOGLE_CLIENT_SECRET` | Server-side OAuth secret (not needed for GIS ID-token verification) | Google Cloud OAuth Client | Optional |
| `DJANGO_SECRET_KEY` | Django cryptographic signing key | Generate securely (e.g. `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"`) | **Mandatory** |
| `DB_NAME` | MySQL database name (`Blood_Bank_Management_System`) | MySQL server / provider | **Mandatory** |
| `DB_USER` | MySQL username | MySQL server / provider | **Mandatory** |
| `DB_PASSWORD` | MySQL password | MySQL server / provider | **Mandatory** |
| `DB_HOST` | MySQL hostname (`localhost` or remote host) | MySQL server / provider | **Mandatory** |
| `DB_PORT` | MySQL port (`3306`) | MySQL server / provider | **Mandatory** |

---

## C. Google OAuth Configuration

- **Authorized JavaScript origins**: The exact scheme + domain + port where your React frontend runs.
  - Development frontend: `http://localhost:5173`
  - Production frontend: `https://your-domain.com`
- **Backend API origin**:
  - Development backend: `http://localhost:8000`
  - Production backend: `https://api.your-domain.com`
- **How this flow works**: The React frontend loads Google Identity Services, obtains a signed Google ID token, and sends it to `POST /api/auth/google/`. The Django backend verifies the token signature, issuer, audience (`GOOGLE_CLIENT_ID`), expiration, and `email_verified` status server-side, then issues application JWTs.
- **Fixing `origin_mismatch`**: Ensure the exact URL in your browser address bar (including `http://` vs `https://` and port `:5173`) is listed under **Authorized JavaScript origins** in Google Cloud Console.

---

## D. Configure the `.env` File

1. **Backend**: Edit `backend/.env` (never commit this file; it is ignored by `.gitignore`).
2. **Frontend**: Copy `.env.example` to `.env` in the project root and set `VITE_GOOGLE_CLIENT_ID` to the same Google Client ID, and `VITE_ENABLE_SEED_DATA=false`.
3. Do not wrap values in extra quotes unless they contain spaces.
4. Restart the Django server after any `.env` change.

---

## E. Google Login Activation Checklist

- [ ] Google Cloud project created.
- [ ] Google Auth Platform / OAuth consent screen configured.
- [ ] Test users added (if app is in Testing mode).
- [ ] OAuth Client ID generated (Web application).
- [ ] Authorized JavaScript origins configured (`http://localhost:5173` / production domain).
- [ ] `GOOGLE_CLIENT_ID` added to `backend/.env` and `VITE_GOOGLE_CLIENT_ID` added to root `.env`.
- [ ] MySQL credentials configured in `backend/.env`.
- [ ] Django database connectivity verified (`GET /api/health/database/`).
- [ ] Google Login tested on localhost.
- [ ] Google Login tested on production domain.
- [ ] Application JWT authentication verified.

---

## F. Troubleshooting

- **Error 400: `origin_mismatch` / `redirect_uri_mismatch`**: Add your exact frontend URL (e.g. `http://localhost:5173`) to Authorized JavaScript origins in Google Cloud Console.
- **Error 403: `access_denied` / App in testing mode**: Add your Google email to **Test users** on the OAuth consent screen.
- **Invalid Google Client ID**: Verify `GOOGLE_CLIENT_ID` in `backend/.env` matches `VITE_GOOGLE_CLIENT_ID` in `.env`.
- **Invalid or expired Google ID token**: Check server clock sync and ensure the token is sent immediately after sign-in.
- **CORS errors**: Ensure `CORS_ALLOWED_ORIGINS` in `backend/.env` includes your frontend origin.
- **Django database connection errors**: Verify MySQL is running and `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` are correct.

---

## G. Credentials I Need to Configure Manually

1. `DJANGO_SECRET_KEY` (`backend/.env`) — Generate a random secret key — **Mandatory**
2. `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` (`backend/.env`) — From your MySQL server — **Mandatory**
3. `GOOGLE_CLIENT_ID` (`backend/.env`) & `VITE_GOOGLE_CLIENT_ID` (`.env`) — From Google Cloud Console → Clients — **Mandatory**
4. `GOOGLE_CLIENT_SECRET` (`backend/.env`) — From Google Cloud Console → Clients — **Optional** (not required for GIS ID-token verification)
