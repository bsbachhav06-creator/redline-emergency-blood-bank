# API Documentation (`API_DOCUMENTATION.md`)

Base URL: `http://localhost:8000/api`

## Authentication Endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/google/` | Public | Verify Google ID token (`{"id_token": "..."}`), return `access` JWT + `user`, set `HttpOnly` refresh cookie |
| `POST` | `/api/auth/token/refresh/` | Public (cookie/body) | Rotate refresh token and return new `access` JWT |
| `POST` | `/api/auth/token/verify/` | Public | Verify a JWT (`{"token": "..."}`) |
| `POST` | `/api/auth/logout/` | Bearer JWT | Blacklist refresh token and clear cookie |
| `GET` | `/api/auth/me/` | Bearer JWT | Return authenticated user profile |

## Health & Protected Resource Endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health/` | Public | Application liveness check |
| `GET` | `/api/health/database/` | Bearer JWT | MySQL connectivity check (`SELECT 1`) |
| `GET/POST/PUT/PATCH/DELETE` | `/api/donors/`, `/api/hospitals/`, `/api/blood-banks/`, `/api/blood-requests/` | Bearer JWT | Protected CRUD endpoints |

## JWT Usage
Send `Authorization: Bearer <ACCESS_TOKEN>` on all protected requests.
