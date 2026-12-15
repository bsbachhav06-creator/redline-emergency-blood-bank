# Blood Bank Management System — API Contract & Persistence Plan

This document specifies the REST API contract behind `src/services/bloodBankService.ts`, grounded in the supplied MySQL schema (`Blood_Bank_Management_System`), along with schema notes and future MongoDB migration mapping if MongoDB is explicitly requested later.

## 1. Current Architecture Status

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion.
- **Backend:** None exists yet in this repository.
- **Current Data Source:** `src/data/mockDatabase.ts` (clearly labeled in the UI as **Mock Data (MySQL Schema Seed)**), persisted locally in `localStorage` (`bbms_mock_mysql_seed_v1`) for interactive review, with a one-click reset.
- **Live API Switching:** Set `VITE_API_BASE_URL` (e.g., `http://localhost:4000/api`) in `.env` to switch `bloodBankService` from mock mode to HTTP `fetch` mode without changing UI components.

---

## 2. Schema Inconsistencies & Assumptions

| Table / Routine | Issue in Supplied SQL | Frontend / API Handling |
| :--- | :--- | :--- |
| `GetDonorsByBloodGroup` | Stored procedure queries `blood_request` instead of `donor`. | `GET /api/donors?blood_group=B+` queries `donor`. Fix the SQL procedure to `SELECT * FROM donor WHERE blood_group = blood_group1;`. |
| `hospital` | Missing `hospital_name` column; `Address` is PascalCase; `contact_persson` has double `s` (`varchar(20)`); sample phones have 7–9 digits in `char(10)`. | API JSON uses `address` and `contact_person`; SQL adapter maps `Address` / `contact_persson`. UI labels hospitals as `Hospital #<id> — <address>, <city>`. |
| `donor`, `hospital`, `recipient` | Primary keys omit `AUTO_INCREMENT` (unlike the other 9 tables). | Forms allow reviewing/editing the numeric ID on create (auto-suggesting `max + 1`). Recommend adding `AUTO_INCREMENT` in MySQL or generating IDs server-side. |
| `doctor` | Column spelled `specilization` and `licence_number`. | API JSON exposes `specialization` and `licence_number`, mapped to exact SQL column names in the backend repository layer. |
| `blood_donation` | `quantity` has `CHECK (quantity < 350)` (rejects 350 ml); `blood_group` is `varchar(3)`; `hemoglobin_level` is `int`; `donation_status` is `SET('pending','done')`. | Form enforces integer `1..349` and integer hemoglobin. Appointment #4 remark `"Donated 350 ml"` is preserved as-is. |
| `blood_request` | Missing `units_requested` and `component_type` columns. | Form and API strictly reflect supplied columns (`recipient_id`, `hospital_id`, `blood_group`, `request_date`, `priority`, `request_status`). |
| Seed data cross-checks | Sample donor/recipient blood groups do not always match linked donation/request rows (e.g., Donor #6 is `B-`, Donation #6 is `O-`; Recipient #1 is `O+`, Request #1 is `A+`). | Seed rows are preserved verbatim. Create forms default `blood_group` from the selected donor/recipient as an editable convenience. |
| Medical & inventory rules | No automated eligibility rules or stock-decrement triggers exist in SQL. | **Assumption:** UI never infers medical eligibility or auto-deducts `blood_stock` on transaction creation; all status transitions remain explicit. |

---

## 3. REST Endpoints & Query Filters

Base URL: `/api` (configurable via `VITE_API_BASE_URL`).

### Standard Error Envelope

All `4xx`/`5xx` responses should return JSON:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | CONFLICT | NOT_FOUND | FOREIGN_KEY_CONSTRAINT | INTERNAL_ERROR",
    "message": "Human-readable explanation",
    "details": { "field": "Specific constraint failure" }
  }
}
```

- `400 Bad Request`: Check constraint, enum, date/time format, or required-field failure.
- `404 Not Found`: Missing primary key or referenced foreign key.
- `409 Conflict`: `UNIQUE` violation (`phone`, `email`, `licence_number`) or `FOREIGN KEY` delete restriction.

### Entity Endpoints

#### 1. Donors (`/api/donors`)
- `GET /api/donors` — Filters: `?blood_group=B%2B&city=Mumbai&search=rohi` (implements intended `GetDonorsByBloodGroup`).
- `GET /api/donors/:donor_id`
- `POST /api/donors` — Body: `{ donor_id, name, age, blood_group, phone, city?, email }` (`age >= 18`).
- `PUT /api/donors/:donor_id`
- `DELETE /api/donors/:donor_id` — Returns `409` if referenced by `blood_donation`, `blood_test`, or `appointment`.

#### 2. Hospitals (`/api/hospitals`)
- `GET /api/hospitals` — Filters: `?city=Mumbai&search=...`
- `GET /api/hospitals/:hospital_id`
- `POST /api/hospitals` — Body: `{ hospital_id, address, city, phone, register_number, contact_person }`
- `PUT /api/hospitals/:hospital_id`
- `DELETE /api/hospitals/:hospital_id` — Returns `409` if referenced by `recipient`, `doctor`, or `blood_request`.

#### 3. Recipients (`/api/recipients`)
- `GET /api/recipients` — Filters: `?hospital_id=1&blood_group=O%2B&search=...` (implements `GetRecipientsByHospital`).
- `GET /api/recipients/:recipient_id`
- `POST /api/recipients` — Body: `{ recipient_id, hospital_id, name, age, blood_group, phone, city?, gender }` (`age >= 0`).
- `PUT /api/recipients/:recipient_id`
- `DELETE /api/recipients/:recipient_id` — Returns `409` if referenced by `blood_request`.

#### 4. Blood Banks (`/api/blood-banks`)
- `GET /api/blood-banks` — Filters: `?city=Mumbai&state=Maharashtra&search=...`
- `GET /api/blood-banks/:bank_id`
- `POST /api/blood-banks` — Body: `{ bank_name, address, city, state, phone, email }`
- `PUT /api/blood-banks/:bank_id`
- `DELETE /api/blood-banks/:bank_id` — Returns `409` if referenced by `blood_stock`, `blood_donation`, or `appointment`.

#### 5. Blood Stock (`/api/blood-stock`)
- `GET /api/blood-stock` — Filters: `?bank_id=1&blood_group=A%2B&component_type=Whole%20Blood` (implements `GetAvailableStockByBank`).
- `GET /api/blood-stock/:stock_id`
- `POST /api/blood-stock` — Body: `{ bank_id, blood_group, component_type, units_available, collection_date, expiry_date }`
- `PUT /api/blood-stock/:stock_id`
- `DELETE /api/blood-stock/:stock_id` — Returns `409` if referenced by `blood_transaction`.

#### 6. Blood Donations (`/api/donations`)
- `GET /api/donations` — Filters: `?donor_id=1&bank_id=1&status=done` (implements `GetDonationsByDonor`).
- `GET /api/donations/:donation_id`
- `POST /api/donations` — Body: `{ donor_id, bank_id, donation_date, blood_group, quantity, hemoglobin_level, donation_status }` (`quantity < 350`, `donation_status in ('pending','done')`).
- `PUT /api/donations/:donation_id`
- `DELETE /api/donations/:donation_id` — Returns `409` if referenced by `blood_test`.

#### 7. Blood Requests (`/api/blood-requests`)
- `GET /api/blood-requests` — Filters: `?status=Pending&priority=High&blood_group=A%2B&hospital_id=1`
- `GET /api/blood-requests/:request_id`
- `POST /api/blood-requests` — Body: `{ recipient_id, hospital_id, blood_group, request_date, priority, request_status }`
- `PUT /api/blood-requests/:request_id`
- `DELETE /api/blood-requests/:request_id` — Returns `409` if referenced by `blood_transaction`.

#### 8. Blood Transactions (`/api/transactions`)
- `GET /api/transactions` — Filters: `?request_id=1&stock_id=1&transaction_type=Issue&status=Completed`
- `GET /api/transactions/:transaction_id`
- `POST /api/transactions` — Body: `{ request_id, stock_id, transaction_date, units_issued, transaction_type, status }`
- `PUT /api/transactions/:transaction_id`
- `DELETE /api/transactions/:transaction_id`

#### 9. Doctors (`/api/doctors`)
- `GET /api/doctors` — Filters: `?hospital_id=1&specialization=Cardiology&search=...`
- `GET /api/doctors/:doctor_id`
- `POST /api/doctors` — Body: `{ doctor_name, specialization, hospital_id, phone, email, experience, licence_number }` (`length(phone) = 10`, `experience >= 0`).
- `PUT /api/doctors/:doctor_id`
- `DELETE /api/doctors/:doctor_id`

#### 10. Staff (`/api/staff`)
- `GET /api/staff` — Filters: `?role=Nurse&gender=Female&search=...`
- `GET /api/staff/:staff_id`
- `POST /api/staff` — Body: `{ staff_name, gender, phone, email, address, role, salary }` (`length(phone) = 10`, `salary > 0`).
- `PUT /api/staff/:staff_id`
- `DELETE /api/staff/:staff_id`

#### 11. Blood Tests (`/api/blood-tests`)
- `GET /api/blood-tests` — Filters: `?donor_id=1&donation_id=1&result=Positive`
- `GET /api/blood-tests/:test_id`
- `POST /api/blood-tests` — Body: `{ donation_id, donor_id, blood_group, HIV_result, Hepatitis_result, malaria_result, test_date }`
- `PUT /api/blood-tests/:test_id`
- `DELETE /api/blood-tests/:test_id`

#### 12. Appointments (`/api/appointments`)
- `GET /api/appointments` — Filters: `?donor_id=1&bank_id=1&status=Scheduled`
- `GET /api/appointments/:appointment_id`
- `POST /api/appointments` — Body: `{ donor_id, bank_id, appointment_date, appointment_time, purpose, appointment_status, remarks? }`
- `PUT /api/appointments/:appointment_id`
- `DELETE /api/appointments/:appointment_id`

---

## 4. Future MongoDB Migration Guide (Only If Explicitly Requested)

Currently, **MySQL is the authoritative schema**. If a MongoDB backend (e.g., Mongoose / MongoDB Node driver) is chosen later, preserve the same REST contract and map tables to normalized collections with explicit ObjectId references (plus optional numeric `legacy_id` indexes if preserving SQL IDs):

- `donors`, `hospitals`, `blood_banks`, `staff` -> top-level collections with unique indexes on `phone`, `email`, and `licence_number` (on `doctors`).
- `recipients` -> `hospital_ref` (`ObjectId` ref `hospitals`).
- `doctors` -> `hospital_ref` (`ObjectId` ref `hospitals`).
- `blood_stock` -> `bank_ref` (`ObjectId` ref `blood_banks`).
- `blood_donations` -> `donor_ref` (`ObjectId` ref `donors`), `bank_ref` (`ObjectId` ref `blood_banks`).
- `blood_requests` -> `recipient_ref` (`ObjectId` ref `recipients`), `hospital_ref` (`ObjectId` ref `hospitals`).
- `blood_transactions` -> `request_ref` (`ObjectId` ref `blood_requests`), `stock_ref` (`ObjectId` ref `blood_stock`).
- `blood_tests` -> `donation_ref` (`ObjectId` ref `blood_donations`), `donor_ref` (`ObjectId` ref `donors`).
- `appointments` -> `donor_ref` (`ObjectId` ref `donors`), `bank_ref` (`ObjectId` ref `blood_banks`).
- **Application-level referential integrity:** Because MongoDB does not enforce SQL `FOREIGN KEY` constraints automatically, delete handlers in the backend must run dependency checks (mirroring the mock adapter's `409 Conflict` checks) before deleting parent documents.
