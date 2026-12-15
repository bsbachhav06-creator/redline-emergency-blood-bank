# Deployment Guide (`DEPLOYMENT.md`)

## Backend (Django + Gunicorn/WSGI)
1. Set `DJANGO_DEBUG=False`, `COOKIE_SECURE=True`, `DJANGO_ALLOWED_HOSTS=api.your-domain.com`, and `CORS_ALLOWED_ORIGINS=https://your-domain.com`.
2. Provide production `DJANGO_SECRET_KEY`, `GOOGLE_CLIENT_ID`, and MySQL credentials via environment variables.
3. Run `python manage.py migrate` and `python manage.py check --deploy`.

## Frontend (Vite)
1. Set `VITE_ENABLE_SEED_DATA=false`, `VITE_API_BASE_URL=https://api.your-domain.com/api`, and `VITE_GOOGLE_CLIENT_ID`.
2. Build with `npm run build` and deploy `dist/` over HTTPS.
