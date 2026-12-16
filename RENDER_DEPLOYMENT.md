# Render Deployment Guide — Redline Emergency Blood Bank Management System

This guide explains how to deploy your existing **React + Vite** frontend and **Django + DRF + MySQL** backend on **Render** without changing your UI, features, or MySQL database.

---

## STEP 1: Create a Render Account
1. Go to [https://render.com](https://render.com) and sign up with your **GitHub** account.

## STEP 2: Connect Your GitHub Repository
1. Push your latest code (including `render.yaml`, `backend/requirements.txt`, and `backend/redline_backend/settings.py`) to GitHub.
2. In Render, authorize access to `bsbachhav06-creator/redline-emergency-blood-bank`.

## STEP 3: Deploy the Django Backend (Web Service)
1. Click **New + → Web Service** and select your repository.
2. Configure:
   - **Name**: `redline-emergency-api`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
   - **Start Command**: `gunicorn redline_backend.wsgi:application --bind 0.0.0.0:$PORT`
   - **Health Check Path**: `/api/health/`

## STEP 4: Configure Backend Environment Variables
In **Environment** on the `redline-emergency-api` service, add:
- `DJANGO_SECRET_KEY` = *(generate a strong 50+ char random key)*
- `DJANGO_DEBUG` = `False`
- `DJANGO_ALLOWED_HOSTS` = `redline-emergency-api.onrender.com` *(replace with your actual Render backend domain)*
- `DB_ENGINE` = `django.db.backends.mysql`
- `DB_NAME` = `Blood_Bank_Management_System`
- `DB_USER` = `<your-mysql-user>`
- `DB_PASSWORD` = `<your-mysql-password>`
- `DB_HOST` = `<your-external-mysql-host>`
- `DB_PORT` = `3306`
- `GOOGLE_CLIENT_ID` = `<your-google-client-id>`
- `CORS_ALLOWED_ORIGINS` = `https://redline-emergency-web.onrender.com` *(replace with your Render frontend URL)*
- `FRONTEND_URL` = `https://redline-emergency-web.onrender.com`
- `COOKIE_SECURE` = `True`
- `COOKIE_SAMESITE` = `None` *(required for cross-origin HttpOnly refresh cookies)*

## STEP 5: Connect External MySQL Database
Render does not provide managed MySQL, so use an external MySQL host (e.g., Aiven, Railway MySQL, PlanetScale/RDS, or DigitalOcean Managed MySQL):
1. Ensure your external MySQL firewall allows connections from Render.
2. Import your `Blood_Bank_Management_System` SQL schema into the external MySQL database.
3. Run `python manage.py migrate` once from Render's Shell tab (this only creates Django's `auth_*`, `auth_google_account`, and `token_blacklist` tables; your 12 `Blood_Bank_Management_System` tables use `managed = False` and are never altered).

## STEP 6: Deploy the React Frontend (Static Site)
1. Click **New + → Static Site** and select your repository.
2. Configure:
   - **Name**: `redline-emergency-web`
   - **Root Directory**: *(leave blank / `/`)*
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`

## STEP 7: Configure Frontend Environment Variables
In **Environment** on `redline-emergency-web`, add:
- `VITE_ENABLE_SEED_DATA` = `false`
- `VITE_API_BASE_URL` = `https://redline-emergency-api.onrender.com/api` *(your Render backend URL + `/api`)*
- `VITE_GOOGLE_CLIENT_ID` = `<your-google-client-id>`

## STEP 8: Configure CORS & Google OAuth
1. In **Google Cloud Console → Credentials → your Web Client ID**, add your Render frontend URL (`https://redline-emergency-web.onrender.com`) under **Authorized JavaScript origins**.
2. Verify `CORS_ALLOWED_ORIGINS` on the backend matches your exact Render frontend URL (no trailing slash).

## STEP 9: Configure React Router SPA Fallback
In `redline-emergency-web` → **Redirects/Rewrites**, add a rewrite rule (already included in `render.yaml`):
- **Source**: `/*`
- **Destination**: `/index.html`
- **Action**: `Rewrite`

This prevents `404` errors when refreshing internal routes like `/app/overview` or `/login`.

## STEP 10: Test the Live Application
1. Visit `https://redline-emergency-api.onrender.com/api/health/` → should return `200 OK`.
2. Visit `https://redline-emergency-web.onrender.com/login` → sign in with Google.
3. Verify all 13 sections (Dashboard, Donors, Recipients, Hospitals, Blood Banks, Blood Inventory, Donations, Blood Requests, Transactions, Doctors, Staff, Blood Tests, Appointments) load from MySQL.
