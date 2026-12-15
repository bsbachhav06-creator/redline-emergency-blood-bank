# Authentication Setup (`AUTHENTICATION_SETUP.md`)

## Architecture
- **Frontend**: React + Google Identity Services (`src/components/GoogleSignInButton.tsx`) sends the Google ID token to `POST /api/auth/google/`.
- **Backend**: Django + DRF + `google-auth` verifies the ID token server-side against `GOOGLE_CLIENT_ID`, creates/authenticates the `GoogleAccount` linked to `auth_user`, and issues SimpleJWT access tokens + `HttpOnly` refresh cookies.

## Localhost Testing
1. Configure `backend/.env` with `DJANGO_SECRET_KEY`, MySQL credentials, and `GOOGLE_CLIENT_ID`.
2. Configure root `.env` with `VITE_ENABLE_SEED_DATA=false`, `VITE_API_BASE_URL=http://localhost:8000/api`, and `VITE_GOOGLE_CLIENT_ID`.
3. Run `python manage.py migrate` and `python manage.py runserver` in `backend/`.
4. Run `npm run dev` in the root directory and sign in at `http://localhost:5173/login`.

## Production Domain Configuration
- Set `DJANGO_DEBUG=False`, `COOKIE_SECURE=True`, and `CORS_ALLOWED_ORIGINS=https://your-domain.com`.
- Add `https://your-domain.com` to Google Cloud Console **Authorized JavaScript origins**.
