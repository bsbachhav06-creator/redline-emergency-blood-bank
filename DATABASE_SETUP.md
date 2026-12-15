# Database Setup (`DATABASE_SETUP.md`)

## MySQL Configuration
1. Ensure MySQL 8.0+ is running and the `Blood_Bank_Management_System` database exists with its 12 tables (`hospital`, `donor`, `recipient`, `blood_bank`, `blood_stock`, `blood_donation`, `blood_request`, `blood_transaction`, `doctor`, `staff`, `blood_test`, `appointment`).
2. Set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` in `backend/.env`.
3. Install Python dependencies: `pip install -r backend/requirements.txt`.

## Schema Mapping & Migrations
- The 12 existing MySQL tables are mapped in `backend/bloodbank/models.py` with `managed = False` and exact `db_table` names, primary keys, and `PROTECT` foreign keys.
- Django's built-in auth tables, `auth_google_account`, and `token_blacklist` tables are managed by Django migrations:
  ```bash
  cd backend
  python manage.py migrate
  ```
- Verify connectivity via `GET /api/health/database/` (requires JWT authentication).
