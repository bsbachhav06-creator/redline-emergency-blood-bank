# API Endpoints Contract Reference — Redline Emergency Blood Bank (DRF Target `/api/v1/`)

> **Conventions:**
> - **Target Base URL:** `/api/v1/` (DRF trailing slashes included; existing frontend `src/config/api.ts` defines unversioned paths without `/v1` or trailing slashes, noted per endpoint).
> - **Status Tags:**
>   - **Existing (Used):** Declared in `src/config/api.ts` and actively called by UI/services.
>   - **Existing (Unused):** Declared in `src/config/api.ts` or `src/services/bloodBankService.ts` / `authService.ts`, not invoked by UI components.
>   - **Missing (Proposed):** Not present in `src/config/api.ts`; required for full DRF compliance, Landing Page Live Mode, Dashboard aggregation, `PATCH`, single-record detail fetches, nested relationships, and clinical workflows.
> - **Error Envelope (Expected by `src/services/apiClient.ts`):**
>   ```json
>   {
>     "error": {
>       "code": "STRING_ERROR_CODE",
>       "message": "Human-readable error description.",
>       "details": { "field": ["Error detail"] }
>     }
>   }
>   ```

---

## Endpoint Inventory Summary

| Module | Endpoint Count (URLs / Operations) | Existing in Frontend | Missing / Proposed |
|---|---|---|---|
| 1. System & Health | 1 | 1 (Unused: `/health`) | Versioning (`/api/v1/health/`) |
| 2. Auth & Session | 7 | 5 (`login`, `register`, `logout`, `me` unused in UI, `refresh` unused) | 2 (`password/change/`, `password/reset/`) |
| 3. Public Landing & Availability | 4 | 0 (Hardcoded `createSeedDatabase()`) | 4 (`inventory-summary`, `blood-banks`, `blood-banks/{id}/stock`, `emergency-availability`) |
| 4. Dashboard & Telemetry | 3 | 0 (Client-side `getSnapshot()` compute) | 3 (`overview`, `recent-activity`, `pending-requests`) |
| 5. Core 12 Entity ViewSets | 24 URLs / 72 CRUD ops | 48 ops (`list`, `create`, `put`, `delete` × 12) | 24 ops (`retrieve` `GET /{id}/` × 12 + `PATCH /{id}/` × 12) |
| 6. Nested Relationship Routes | 13 | 0 (Client scans `db.*`; 4 unused query helpers) | 13 nested FK sub-routes |
| 7. Custom Workflow Actions | 6 | 0 | 6 (`donors/by-blood-group`, `blood-requests/emergency`, `transactions/issue`, `donations/{id}/complete`, `appointments/{id}/status`, `blood-stock/expiring-soon`) |

---

## 1. System & Health

### 1.1 Health Check
- **Endpoint Name:** System Health & DB Readiness
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/health/` *(Existing in `api.ts`: `/health`)*
- **Purpose / Used By:** Infrastructure probe, connectivity diagnostics, optional `SchemaAuditModal` status badge
- **Auth Required:** No (`AllowAny`)
- **Path & Query Parameters:** None
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "status": "ok",
    "database": "connected",
    "engine": "mysql",
    "version": "1.0.0",
    "timestamp": "2026-12-13T09:00:00Z"
  }
  ```
- **Validation / Error Cases:** `503 Service Unavailable` (`DATABASE_UNAVAILABLE`) if MySQL ping fails.
- **Status:** Existing in `API_ENDPOINTS.health` (Unused by UI); Missing `/api/v1/` prefix.

---

## 2. Authentication & Session (`/api/v1/auth/`)

### 2.1 User Login
- **Endpoint Name:** Authenticate User
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/auth/login/` *(Existing: `POST /auth/login`)*
- **Purpose / Used By:** `LoginPage.tsx` -> `authService.login()`
- **Auth Required:** No (`AllowAny`)
- **Path & Query Parameters:** None
- **Request Payload:**
  ```json
  {
    "email": "admin@redlinebloodbank.org",
    "password": "string (min 6 chars)"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2026-12-13T17:00:00Z",
    "user": {
      "id": 1,
      "name": "System Administrator",
      "email": "admin@redlinebloodbank.org",
      "role": "Administrator",
      "facility": "Redline Central Command"
    }
  }
  ```
- **Validation / Error Cases:** `400 VALIDATION_ERROR` (missing email/password), `401 INVALID_CREDENTIALS` (wrong password / inactive account).
- **Status:** Existing (Used). *(Frontend currently expects `{ token, expiresAt, user }` and ignores `refresh`.)*

### 2.2 User Registration
- **Endpoint Name:** Register Coordinator / Administrator
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/auth/register/` *(Existing: `POST /auth/register`)*
- **Purpose / Used By:** `RegisterPage.tsx` -> `authService.register()`
- **Auth Required:** No (`AllowAny` or Admin-gated in restricted deployments)
- **Path & Query Parameters:** None
- **Request Payload:**
  ```json
  {
    "name": "Dr. Priya Nair",
    "email": "priya@hospital.org",
    "password": "StrongPassword123",
    "role": "Coordinator",
    "facility": "City General Hospital"
  }
  ```
- **Success Response (`201 Created`):** Same session object as `/auth/login/` (`{ token, refresh, expiresAt, user }`).
- **Validation / Error Cases:** `400 VALIDATION_ERROR` (`password < 8`, invalid `role` not in `['Administrator', 'Coordinator']`), `409 CONFLICT` (duplicate email).
- **Status:** Existing (Used). *(Gap: self-selecting `'Administrator'` role on open `/register` needs server policy check.)*

### 2.3 User Logout
- **Endpoint Name:** Revoke Current Session / Refresh Token
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/auth/logout/` *(Existing: `POST /auth/logout`)*
- **Purpose / Used By:** `AppShell.tsx`, `LandingPage.tsx`, `ConsoleWorkspace.tsx` -> `authService.logout()`
- **Auth Required:** Yes (`Bearer <token>`)
- **Path & Query Parameters:** None
- **Request Payload:** `{ "refresh": "optional_refresh_token" }`
- **Success Response (`200 OK` or `204 No Content`):** `{ "message": "Signed out successfully." }`
- **Validation / Error Cases:** `401 UNAUTHORIZED` if token missing/expired (client catches and clears local storage gracefully).
- **Status:** Existing (Used).

### 2.4 Current User Profile
- **Endpoint Name:** Get / Verify Current User
- **HTTP Method:** `GET` *(+ proposed `PATCH`)*
- **URL Path:** `/api/v1/auth/me/` *(Existing: `GET /auth/me`)*
- **Purpose / Used By:** `authService.verifyCurrentSession()` (defined, **not invoked on mount by `AuthContext.tsx`**)
- **Auth Required:** Yes (`Bearer <token>`)
- **Path & Query Parameters:** None
- **Request Payload:** None (`GET`); `{ "name"?, "facility"? }` (`PATCH`)
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "name": "System Administrator",
    "email": "admin@redlinebloodbank.org",
    "role": "Administrator",
    "facility": "Redline Central Command"
  }
  ```
- **Validation / Error Cases:** `401 UNAUTHORIZED` if JWT expired/revoked.
- **Status:** Existing in `authService.ts` (Unused in React lifecycle); `PATCH` Missing.

### 2.5 Refresh Access Token
- **Endpoint Name:** Refresh JWT Session
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/auth/refresh/` *(Existing in `api.ts`: `/auth/refresh`)*
- **Purpose / Used By:** Silent token renewal before `expiresAt`
- **Auth Required:** Refresh Token in body
- **Path & Query Parameters:** None
- **Request Payload:** `{ "refresh": "eyJ..." }`
- **Success Response (`200 OK`):** `{ "token": "eyJ...", "expiresAt": "2026-12-13T18:00:00Z" }`
- **Validation / Error Cases:** `401 TOKEN_EXPIRED` / blacklisted refresh token.
- **Status:** Existing in `api.ts` (**Completely Unused** in `authService.ts` & `AuthContext.tsx`).

### 2.6 Change Password
- **Endpoint Name:** Authenticated Password Change
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/auth/password/change/`
- **Purpose / Used By:** Future operator account settings
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** None
- **Request Payload:** `{ "current_password": "...", "new_password": "...", "confirm_password": "..." }`
- **Success Response (`200 OK`):** `{ "message": "Password updated successfully." }`
- **Validation / Error Cases:** `400 VALIDATION_ERROR` (current mismatch, weak password).
- **Status:** **Missing (Proposed)**.

### 2.7 Password Reset Request
- **Endpoint Name:** Request Password Recovery Email
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/auth/password/reset/`
- **Purpose / Used By:** `LoginPage.tsx` recovery link (missing today)
- **Auth Required:** No (`AllowAny`)
- **Path & Query Parameters:** None
- **Request Payload:** `{ "email": "operator@hospital.org" }`
- **Success Response (`202 Accepted`):** `{ "message": "If an account exists, reset instructions were sent." }`
- **Validation / Error Cases:** `400 VALIDATION_ERROR` (invalid email format).
- **Status:** **Missing (Proposed)**.

---

## 3. Public Landing & Live Availability (`/api/v1/public/`)

> **Why Required:** Currently `FindBloodInventory.tsx` and `BloodBankNetworkDirectory.tsx` read static `createSeedDatabase()` because unauthenticated landing visitors have no public read-only API.

### 3.1 Public Blood Group Inventory Summary
- **Endpoint Name:** Public Network Inventory Summary
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/public/inventory-summary/`
- **Purpose / Used By:** `FindBloodInventory.tsx` (8 blood group cards, compatibility modal, `Refresh` button)
- **Auth Required:** No (`AllowAny`)
- **Path & Query Parameters:**
  - `blood_group` (optional query): `'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'`
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "updated_at": "2026-12-13T10:42:11Z",
    "groups": [
      {
        "blood_group": "A+",
        "total_units": 42,
        "center_count": 2,
        "target_units": 50,
        "readiness_percent": 84,
        "status": "Available"
      }
    ]
  }
  ```
- **Validation / Error Cases:** `400 INVALID_QUERY_PARAM` if unknown `blood_group`.
- **Status:** **Missing (Proposed)**.

### 3.2 Public Blood Bank Network Directory
- **Endpoint Name:** Public Blood Banks Directory
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/public/blood-banks/`
- **Purpose / Used By:** `BloodBankNetworkDirectory.tsx` (city chips, blood group filter, search box, distance sorting)
- **Auth Required:** No (`AllowAny`)
- **Path & Query Parameters:**
  - `city` (optional query, e.g. `Mumbai`, `Pune`, `Thane`)
  - `blood_group` (optional query, filters banks holding `units_available > 0` for that group)
  - `search` (optional query, searches `bank_name`, `address`, `city`, `state`)
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "count": 10,
    "results": [
      {
        "bank_id": 1,
        "bank_name": "Life Care Blood Bank",
        "address": "MG Road",
        "city": "Mumbai",
        "state": "Maharashtra",
        "phone": "9876543210",
        "email": "lifecare@gmail.com",
        "latitude": 18.9281,
        "longitude": 72.8318,
        "total_units": 20,
        "available_groups": ["A+"]
      }
    ]
  }
  ```
- **Validation / Error Cases:** `400 VALIDATION_ERROR` on invalid `blood_group`.
- **Status:** **Missing (Proposed)** *(currently uses `createSeedDatabase()` + hardcoded `BANK_COORDINATES` in `src/data/bankLocations.ts`)*.

### 3.3 Public Center Stock Breakdown
- **Endpoint Name:** Public Blood Bank Stock Batches
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/public/blood-banks/{bank_id}/stock/`
- **Purpose / Used By:** `BloodBankNetworkDirectory.tsx` & `FindBloodInventory.tsx` center detail modals
- **Auth Required:** No (`AllowAny`)
- **Path & Query Parameters:** `bank_id` (path, integer)
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "bank_id": 1,
    "bank_name": "Life Care Blood Bank",
    "stocks": [
      {
        "stock_id": 1,
        "blood_group": "A+",
        "component_type": "Whole Blood",
        "units_available": 20,
        "collection_date": "2026-11-01",
        "expiry_date": "2026-12-13"
      }
    ]
  }
  ```
- **Validation / Error Cases:** `404 NOT_FOUND` if `bank_id` does not exist.
- **Status:** **Missing (Proposed)**.

### 3.4 Public Emergency Availability Lookup
- **Endpoint Name:** Emergency Stock & Donor Count Check (Sanitized)
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/public/emergency-availability/`
- **Purpose / Used By:** `EmergencyCaseModal.tsx` when opened by unauthenticated visitors (`!canLookup` currently forces login in live mode)
- **Auth Required:** No (`AllowAny` — returns counts & bank contacts only; omits donor PII)
- **Path & Query Parameters:** `blood_group` (required query: `'A+'`..`'O-'`)
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "blood_group": "O-",
    "total_matching_units": 30,
    "matching_donor_count": 1,
    "batches": [
      {
        "stock_id": 7,
        "bank_id": 7,
        "bank_name": "Unity Blood Bank",
        "bank_phone": "9876543216",
        "component_type": "Whole Blood",
        "units_available": 30,
        "expiry_date": "2026-12-19"
      }
    ]
  }
  ```
- **Validation / Error Cases:** `400 VALIDATION_ERROR` if `blood_group` missing/invalid.
- **Status:** **Missing (Proposed)**.

---

## 4. Dashboard & Telemetry (`/api/v1/dashboard/`)

### 4.1 Dashboard Overview KPIs & Stock Matrix
- **Endpoint Name:** Console Overview Aggregations
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/dashboard/overview/`
- **Purpose / Used By:** `DashboardOverview.tsx` + `ConsoleWorkspace.tsx` sidebar `badgeCount` indicators (replaces fetching all 12 full tables just to count records!)
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** None
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "kpis": {
      "registered_donors": 10,
      "donor_cities_count": 5,
      "inventory_units": 176,
      "stock_batches_count": 10,
      "pending_requests": 5,
      "high_priority_pending": 1,
      "scheduled_appointments": 4,
      "total_appointments": 10,
      "partner_hospitals_count": 10,
      "blood_banks_count": 10,
      "positive_tests_count": 3,
      "total_tests_count": 10
    },
    "entity_counts": {
      "donors": 10, "recipients": 10, "hospitals": 10, "blood-banks": 10,
      "blood-stock": 10, "donations": 10, "requests": 10, "transactions": 11,
      "blood-tests": 10, "doctors": 10, "staff": 10, "appointments": 10
    },
    "stock_by_group": [
      { "blood_group": "A+", "units": 42, "batches": 2, "components": ["Whole Blood", "Platelets"] }
    ]
  }
  ```
- **Validation / Error Cases:** `401 UNAUTHORIZED`.
- **Status:** **Missing (Proposed)**.

### 4.2 Pending Requests Queue (High Priority First)
- **Endpoint Name:** Pending Requests Priority Queue
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/dashboard/pending-requests/`
- **Purpose / Used By:** `DashboardOverview.tsx` ("Pending Blood Requests" panel)
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** `limit` (optional integer, default `10`)
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "count": 5,
    "results": [
      {
        "request_id": 1,
        "recipient_id": 1,
        "recipient_name": "Bhagyesh Bachhav",
        "hospital_id": 1,
        "hospital_city": "Mumbai",
        "blood_group": "A+",
        "request_date": "2026-02-01",
        "priority": "High",
        "request_status": "Pending"
      }
    ]
  }
  ```
- **Validation / Error Cases:** `401 UNAUTHORIZED`.
- **Status:** **Missing (Proposed)**.

### 4.3 Recent Recorded Activity Feed
- **Endpoint Name:** Unified Recent Activity Timeline
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/dashboard/recent-activity/`
- **Purpose / Used By:** `DashboardOverview.tsx` ("Recent Recorded Activity" feed merging donations, transactions, appointments)
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** `limit` (optional integer, default `8`)
- **Request Payload:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "results": [
      {
        "id": "tx-1",
        "section": "transactions",
        "date": "2026-03-31",
        "title": "Transaction #1 • Donation",
        "subtitle": "2 units • Request #1 / Stock #1",
        "status": "Completed"
      }
    ]
  }
  ```
- **Validation / Error Cases:** `401 UNAUTHORIZED`.
- **Status:** **Missing (Proposed)**.

---

## 5. Core 12 Entity DRF ViewSets (`/api/v1/{resource}/`)

Every entity ViewSet must implement **6 standard DRF endpoints**:
1. `GET /api/v1/{resource}/` — List with `DjangoFilterBackend`, `SearchFilter`, `OrderingFilter`, and DRF pagination (`{ count, next, previous, results }` or `?paginate=false` raw array). *(Existing in `bloodBankService.ts` via `getSnapshot()`)*
2. `POST /api/v1/{resource}/` — Create record (`201 Created`). *(Existing in `bloodBankService.ts`)*
3. `GET /api/v1/{resource}/{id}/` — Retrieve single record (`200 OK`). *(Template `.byId(id)` exists in `api.ts`; **Unused / Missing** in `bloodBankService.ts`)*
4. `PUT /api/v1/{resource}/{id}/` — Full replacement update (`200 OK`). *(Existing in `bloodBankService.ts`)*
5. `PATCH /api/v1/{resource}/{id}/` — Partial field update (`200 OK`). *(**Missing** in `bloodBankService.ts`)*
6. `DELETE /api/v1/{resource}/{id}/` — Delete record (`204 No Content`), returning `409 Conflict` if protected child FK rows exist. *(Existing in `bloodBankService.ts`)*

All 12 Entity Endpoints below require `Authorization: Bearer <token>` (`IsAuthenticated`).

---

### 5.1 Donors (`/api/v1/donors/`) — SQL Table: `donor`
- **Existing (`api.ts`):** `GET/POST /donors`, `PUT/DELETE /donors/:id`, plus unused helper `getDonorsByBloodGroup` -> `GET /donors?blood_group=`
- **DRF URLs:** `GET/POST /api/v1/donors/` & `GET/PUT/PATCH/DELETE /api/v1/donors/{donor_id}/`
- **Used By:** `EntitySectionPage.tsx` (`donors`), `DashboardOverview.tsx`, `EmergencyCaseModal.tsx`
- **Query Params (`GET list`):** `blood_group`, `city`, `search` (`name`, `phone`, `email`, `city`, `donor_id`), `ordering` (`donor_id`, `name`, `age`, `blood_group`, `city`), `page`, `page_size`
- **Request Payload (`POST`/`PUT`; `PATCH` subset):**
  ```json
  {
    "donor_id": 11,
    "name": "Rohi Sharma",
    "age": 22,
    "blood_group": "A+",
    "phone": "9876543210",
    "city": "Mumbai",
    "email": "rohi@gmail.com"
  }
  ```
- **Success Response (`200`/`201`):** Identical JSON object (`donor_id` read-only on `PUT`/`PATCH`; `city` defaults to `'Unknown'`).
- **Validation / Error Cases:** `400` (`age < 18`, invalid `blood_group`, `donor_id <= 0` or missing since DDL lacks `AUTO_INCREMENT`), `409 CONFLICT` (duplicate `donor_id`, `phone`, or `email`; or `DELETE` blocked by `blood_donation` / `blood_test` / `appointment` FKs).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.2 Hospitals (`/api/v1/hospitals/`) — SQL Table: `hospital`
- **Existing (`api.ts`):** `GET/POST /hospitals`, `PUT/DELETE /hospitals/:id`
- **DRF URLs:** `GET/POST /api/v1/hospitals/` & `GET/PUT/PATCH/DELETE /api/v1/hospitals/{hospital_id}/`
- **Used By:** `EntitySectionPage.tsx` (`hospitals`), `EmergencyCaseModal.tsx`, FK dropdowns in `recipients`/`requests`/`doctors`
- **Query Params (`GET list`):** `city`, `search` (`address`, `city`, `phone`, `register_number`, `contact_person`, `hospital_id`), `ordering` (`hospital_id`, `address`, `city`, `register_number`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "hospital_id": 11,
    "address": "Kurla West",
    "city": "Mumbai",
    "phone": "9820112233",
    "register_number": 12,
    "contact_person": "Dr. Kulkarni"
  }
  ```
  *(Serializer maps SQL `Address` <-> JSON `address` and SQL `contact_persson` <-> JSON `contact_person`.)*
- **Success Response (`200`/`201`):** Same shape; `hospital_id` integer PK.
- **Validation / Error Cases:** `400` (`phone` length != 10 on write, `city.length > 30`, `contact_person.length > 20`, missing `hospital_id`), `409 CONFLICT` (duplicate `phone` or `hospital_id`; or `DELETE` blocked by `recipient`, `blood_request`, `doctor` FKs).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.3 Recipients (`/api/v1/recipients/`) — SQL Table: `recipient`
- **Existing (`api.ts`):** `GET/POST /recipients`, `PUT/DELETE /recipients/:id`, plus unused helper `getRecipientsByHospital` -> `GET /recipients?hospital_id=`
- **DRF URLs:** `GET/POST /api/v1/recipients/` & `GET/PUT/PATCH/DELETE /api/v1/recipients/{recipient_id}/`
- **Used By:** `EntitySectionPage.tsx` (`recipients`), `EmergencyCaseModal.tsx`, `DashboardOverview.tsx`
- **Query Params (`GET list`):** `hospital_id`, `blood_group`, `city`, `search` (`name`, `city`, `phone`, `blood_group`), `ordering` (`recipient_id`, `name`, `blood_group`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "recipient_id": 11,
    "hospital_id": 1,
    "name": "Bhagyesh Bachhav",
    "age": 19,
    "blood_group": "O+",
    "phone": "8668962961",
    "city": "Ambernath",
    "gender": "Male"
  }
  ```
- **Success Response (`200`/`201`):** Same shape (`city` defaults to `'Unknown'`).
- **Validation / Error Cases:** `400` (`age < 0`, invalid `hospital_id` FK), `409 CONFLICT` (duplicate `recipient_id` or `phone`; `DELETE` blocked by `blood_request`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.4 Blood Banks (`/api/v1/blood-banks/`) — SQL Table: `blood_bank`
- **Existing (`api.ts`):** `GET/POST /blood-banks`, `PUT/DELETE /blood-banks/:id`
- **DRF URLs:** `GET/POST /api/v1/blood-banks/` & `GET/PUT/PATCH/DELETE /api/v1/blood-banks/{bank_id}/`
- **Used By:** `EntitySectionPage.tsx` (`blood-banks`), `DashboardOverview.tsx`
- **Query Params (`GET list`):** `city`, `state`, `search` (`bank_name`, `address`, `city`, `state`, `phone`, `email`), `ordering` (`bank_id`, `bank_name`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "bank_name": "Life Care Blood Bank",
    "address": "MG Road",
    "city": "Mumbai",
    "state": "Maharashtra",
    "phone": "9876543210",
    "email": "lifecare@gmail.com"
  }
  ```
- **Success Response (`200`/`201`):** Includes server-generated `bank_id` (`AUTO_INCREMENT`).
- **Validation / Error Cases:** `400` (`bank_name` required, invalid `email`), `409 CONFLICT` (duplicate `email`; `DELETE` blocked by `blood_stock`, `blood_donation`, `appointment`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.5 Blood Stock (`/api/v1/blood-stock/`) — SQL Table: `blood_stock`
- **Existing (`api.ts`):** `GET/POST /blood-stock`, `PUT/DELETE /blood-stock/:id`, plus unused helper `getAvailableStockByBank` -> `GET /blood-stock?bank_id=`
- **DRF URLs:** `GET/POST /api/v1/blood-stock/` & `GET/PUT/PATCH/DELETE /api/v1/blood-stock/{stock_id}/`
- **Used By:** `EntitySectionPage.tsx` (`blood-stock`), `DashboardOverview.tsx`, `EmergencyCaseModal.tsx`
- **Query Params (`GET list`):** `bank_id`, `blood_group`, `component_type`, `available_only` (`true`), `search`, `ordering` (`stock_id`, `blood_group`, `component_type`, `units_available`, `expiry_date`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "bank_id": 1,
    "blood_group": "A+",
    "component_type": "Whole Blood",
    "units_available": 20,
    "collection_date": "2026-11-01",
    "expiry_date": "2026-12-13"
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `stock_id`.
- **Validation / Error Cases:** `400` (`units_available < 0`, `expiry_date < collection_date`, invalid `bank_id` FK), `409 CONFLICT` (`DELETE` blocked by `blood_transaction`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.6 Blood Donations (`/api/v1/donations/`) — SQL Table: `blood_donation`
- **Existing (`api.ts`):** `GET/POST /donations`, `PUT/DELETE /donations/:id`, plus unused helper `getDonationsByDonor` -> `GET /donations?donor_id=`
- **DRF URLs:** `GET/POST /api/v1/donations/` & `GET/PUT/PATCH/DELETE /api/v1/donations/{donation_id}/`
- **Used By:** `EntitySectionPage.tsx` (`donations`), `DashboardOverview.tsx`
- **Query Params (`GET list`):** `donor_id`, `bank_id`, `donation_status` (`pending` | `done`), `blood_group`, `search`, `ordering` (`donation_id`, `donation_date`, `quantity`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "donor_id": 1,
    "bank_id": 1,
    "donation_date": "2026-01-10",
    "blood_group": "A+",
    "quantity": 250,
    "hemoglobin_level": 14,
    "donation_status": "done"
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `donation_id`.
- **Validation / Error Cases:** `400` (`quantity <= 0` or **`quantity >= 350`** per SQL `CHECK (quantity < 350)`, invalid `donor_id`/`bank_id`, `donation_status` not in `('pending','done')`), `409 CONFLICT` (`DELETE` blocked by `blood_test`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.7 Blood Requests (`/api/v1/blood-requests/`) — SQL Table: `blood_request`
- **Existing (`api.ts`):** `GET/POST /blood-requests`, `PUT/DELETE /blood-requests/:id`, plus unused helper `getBloodRequestsFiltered` -> `GET /blood-requests?status=&priority=&blood_group=`
- **DRF URLs:** `GET/POST /api/v1/blood-requests/` & `GET/PUT/PATCH/DELETE /api/v1/blood-requests/{request_id}/`
- **Used By:** `EntitySectionPage.tsx` (`requests`), `DashboardOverview.tsx`, `EmergencyCaseModal.tsx`
- **Query Params (`GET list`):** `status` (`request_status`: `Pending` | `Done`), `priority` (`High` | `Low`), `blood_group`, `hospital_id`, `recipient_id`, `search`, `ordering` (`request_id`, `request_date`, `priority`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "recipient_id": 1,
    "hospital_id": 1,
    "blood_group": "A+",
    "request_date": "2026-02-01",
    "priority": "High",
    "request_status": "Pending"
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `request_id`.
- **Validation / Error Cases:** `400` (invalid `recipient_id`/`hospital_id`, invalid `ENUM` value), `409 CONFLICT` (`DELETE` blocked by `blood_transaction`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**; alias `status` -> `request_status` query param needed.

### 5.8 Blood Transactions (`/api/v1/transactions/`) — SQL Table: `blood_transaction`
- **Existing (`api.ts`):** `GET/POST /transactions`, `PUT/DELETE /transactions/:id`
- **DRF URLs:** `GET/POST /api/v1/transactions/` & `GET/PUT/PATCH/DELETE /api/v1/transactions/{transaction_id}/`
- **Used By:** `EntitySectionPage.tsx` (`transactions`), `DashboardOverview.tsx`
- **Query Params (`GET list`):** `transaction_type`, `status`, `request_id`, `stock_id`, `search`, `ordering` (`transaction_id`, `units_issued`, `transaction_date`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "request_id": 1,
    "stock_id": 1,
    "transaction_date": "2026-03-31",
    "units_issued": 2,
    "transaction_type": "Issue",
    "status": "Completed"
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `transaction_id`.
- **Validation / Error Cases:** `400` (`units_issued <= 0`, invalid `request_id`/`stock_id` FKs, invalid `ENUM` for `transaction_type` or `status`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.9 Doctors (`/api/v1/doctors/`) — SQL Table: `doctor`
- **Existing (`api.ts`):** `GET/POST /doctors`, `PUT/DELETE /doctors/:id`
- **DRF URLs:** `GET/POST /api/v1/doctors/` & `GET/PUT/PATCH/DELETE /api/v1/doctors/{doctor_id}/`
- **Used By:** `EntitySectionPage.tsx` (`doctors`)
- **Query Params (`GET list`):** `hospital_id`, `specialization`, `search` (`doctor_name`, `specialization`, `licence_number`, `phone`, `email`), `ordering` (`doctor_id`, `doctor_name`, `experience`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "doctor_name": "Dr. Rajesh Mehta",
    "specialization": "Cardiology",
    "hospital_id": 1,
    "phone": "9876501001",
    "email": "rajesh.mehta@example.com",
    "experience": 15,
    "licence_number": "MH-LIC-1001"
  }
  ```
  *(Serializer maps SQL `specilization` <-> JSON `specialization`.)*
- **Success Response (`200`/`201`):** Includes auto-increment `doctor_id`.
- **Validation / Error Cases:** `400` (`phone` length != 10, `experience < 0`, invalid `hospital_id`), `409 CONFLICT` (duplicate `phone`, `email`, or `licence_number`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.10 Staff (`/api/v1/staff/`) — SQL Table: `staff`
- **Existing (`api.ts`):** `GET/POST /staff`, `PUT/DELETE /staff/:id`
- **DRF URLs:** `GET/POST /api/v1/staff/` & `GET/PUT/PATCH/DELETE /api/v1/staff/{staff_id}/`
- **Used By:** `EntitySectionPage.tsx` (`staff`)
- **Query Params (`GET list`):** `role`, `gender`, `search` (`staff_name`, `role`, `address`, `phone`, `email`), `ordering` (`staff_id`, `staff_name`, `role`, `salary`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "staff_name": "Sunita Pawar",
    "gender": "Female",
    "phone": "9123401002",
    "email": "sunita.pawar@example.com",
    "address": "Nerul, Navi Mumbai",
    "role": "Nurse",
    "salary": 28000.00
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `staff_id`. *(Note: `salary` may return string decimal `'28000.00'` in DRF unless `coerce_to_string=False` is set so frontend `Number(salary)` renders cleanly.)*
- **Validation / Error Cases:** `400` (`salary <= 0`, `phone` length != 10, `gender` case-insensitive check against `male`/`female`/`other`), `409 CONFLICT` (duplicate `phone` or `email`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.11 Blood Tests (`/api/v1/blood-tests/`) — SQL Table: `blood_test`
- **Existing (`api.ts`):** `GET/POST /blood-tests`, `PUT/DELETE /blood-tests/:id`
- **DRF URLs:** `GET/POST /api/v1/blood-tests/` & `GET/PUT/PATCH/DELETE /api/v1/blood-tests/{test_id}/`
- **Used By:** `EntitySectionPage.tsx` (`blood-tests`), `DashboardOverview.tsx` (positive test flags)
- **Query Params (`GET list`):** `donor_id`, `donation_id`, `result_flag` (`positive` | `negative` custom filter matching frontend `resultFlag`), `search`, `ordering` (`test_id`, `test_date`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "donation_id": 1,
    "donor_id": 1,
    "blood_group": "A+",
    "HIV_result": "Negative",
    "Hepatitis_result": "Negative",
    "malaria_result": "Negative",
    "test_date": "2026-10-01"
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `test_id` and exact mixed-case fields `HIV_result`, `Hepatitis_result`, `malaria_result`.
- **Validation / Error Cases:** `400` (invalid `donation_id`/`donor_id` FKs, missing test result fields).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

### 5.12 Appointments (`/api/v1/appointments/`) — SQL Table: `appointment`
- **Existing (`api.ts`):** `GET/POST /appointments`, `PUT/DELETE /appointments/:id`
- **DRF URLs:** `GET/POST /api/v1/appointments/` & `GET/PUT/PATCH/DELETE /api/v1/appointments/{appointment_id}/`
- **Used By:** `EntitySectionPage.tsx` (`appointments`), `DashboardOverview.tsx`
- **Query Params (`GET list`):** `donor_id`, `bank_id`, `appointment_status` (`Scheduled` | `Completed` | `Cancelled`), `search`, `ordering` (`appointment_id`, `appointment_date`, `appointment_time`)
- **Request Payload (`POST`/`PUT`):**
  ```json
  {
    "donor_id": 1,
    "bank_id": 1,
    "appointment_date": "2026-04-01",
    "appointment_time": "10:00:00",
    "purpose": "Blood Donation",
    "appointment_status": "Scheduled",
    "remarks": null
  }
  ```
- **Success Response (`200`/`201`):** Includes auto-increment `appointment_id`.
- **Validation / Error Cases:** `400` (invalid `donor_id`/`bank_id` FK, malformed time `HH:MM:SS` or date `YYYY-MM-DD`, invalid `appointment_status`).
- **Status:** `list`/`create`/`put`/`delete` Existing; `retrieve` & `patch` **Missing**.

---

## 6. Nested Relationship Endpoints (DRF Nested Sub-Routes)

> **Purpose:** Replace client-side `EntityDetailDrawer.tsx` array scans and expose RESTful 1:N SQL relationships + stored procedure lookups. All require `IsAuthenticated`.

| # | Endpoint Name | Method & URL Path | Used By / Replaces | Query Params | Success Response (`200 OK`) | Status |
|---|---|---|---|---|---|---|
| 6.1 | Donor Donations | `GET /api/v1/donors/{donor_id}/donations/` | `EntityDetailDrawer` (Donors) + SQL SP `GetDonationsByDonor` | `status`, `ordering` | `BloodDonation[]` (`404` if donor missing) | **Missing** |
| 6.2 | Donor Blood Tests | `GET /api/v1/donors/{donor_id}/blood-tests/` | `EntityDetailDrawer` (Donors) | `ordering` | `BloodTest[]` | **Missing** |
| 6.3 | Donor Appointments | `GET /api/v1/donors/{donor_id}/appointments/` | `EntityDetailDrawer` (Donors) | `status`, `ordering` | `Appointment[]` | **Missing** |
| 6.4 | Hospital Recipients | `GET /api/v1/hospitals/{hospital_id}/recipients/` | `EntityDetailDrawer` (Hospitals) + SQL SP `GetRecipientsByHospital` | `blood_group` | `Recipient[]` (`404` if hospital missing) | **Missing** |
| 6.5 | Hospital Blood Requests | `GET /api/v1/hospitals/{hospital_id}/blood-requests/` | `EntityDetailDrawer` (Hospitals) | `status`, `priority` | `BloodRequest[]` | **Missing** |
| 6.6 | Hospital Doctors | `GET /api/v1/hospitals/{hospital_id}/doctors/` | `EntityDetailDrawer` (Hospitals) | `specialization` | `Doctor[]` | **Missing** |
| 6.7 | Recipient Blood Requests | `GET /api/v1/recipients/{recipient_id}/blood-requests/` | `EntityDetailDrawer` (Recipients) | `status`, `priority` | `BloodRequest[]` | **Missing** |
| 6.8 | Bank Stock Inventory | `GET /api/v1/blood-banks/{bank_id}/stock/` | `DashboardOverview` bank picker, `EntityDetailDrawer` + SQL SP `GetAvailableStockByBank` | `available_only=true`, `blood_group` | `BloodStock[]` (`404` if bank missing) | **Missing** |
| 6.9 | Bank Donations | `GET /api/v1/blood-banks/{bank_id}/donations/` | `EntityDetailDrawer` (Blood Banks) | `status` | `BloodDonation[]` | **Missing** |
| 6.10 | Bank Appointments | `GET /api/v1/blood-banks/{bank_id}/appointments/` | `EntityDetailDrawer` (Blood Banks) | `status` | `Appointment[]` | **Missing** |
| 6.11 | Stock Batch Transactions | `GET /api/v1/blood-stock/{stock_id}/transactions/` | `EntityDetailDrawer` (Blood Stock) | `transaction_type`, `status` | `BloodTransaction[]` | **Missing** |
| 6.12 | Donation Lab Screenings | `GET /api/v1/donations/{donation_id}/blood-tests/` | `EntityDetailDrawer` (Donations) | None | `BloodTest[]` | **Missing** |
| 6.13 | Request Transactions | `GET /api/v1/blood-requests/{request_id}/transactions/` | `EntityDetailDrawer` (Requests) | `status` | `BloodTransaction[]` | **Missing** |

---

## 7. Custom Business & Workflow Endpoints

### 7.1 Donors by Blood Group (Stored Procedure Replacement)
- **Endpoint Name:** Lookup Donors by Blood Group
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/donors/by-blood-group/`
- **Purpose / Used By:** Replaces buggy MySQL stored procedure `GetDonorsByBloodGroup` (which wrongly queried `blood_request` instead of `donor`); also supports `EmergencyCaseModal` donor matching
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** `blood_group` (required query, URL-encoded e.g. `A%2B`)
- **Request Payload:** None
- **Success Response (`200 OK`):** `{ "blood_group": "A+", "count": 2, "results": [ /* Donor[] */ ] }`
- **Validation / Error Cases:** `400 VALIDATION_ERROR` if `blood_group` missing or not in `BLOOD_GROUPS`.
- **Status:** **Missing (Proposed)** *(helper `getDonorsByBloodGroup` calls `/donors?blood_group=` instead)*.

### 7.2 Emergency Case Dispatch
- **Endpoint Name:** Atomic Emergency Blood Request Dispatch
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/blood-requests/emergency/`
- **Purpose / Used By:** `EmergencyCaseModal.tsx` — creates a `High`-priority `Pending` request and returns matching inventory batches & compatible centers in one call
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** None
- **Request Payload:**
  ```json
  {
    "recipient_id": 1,
    "hospital_id": 1,
    "blood_group": "O-",
    "request_date": "2026-12-13"
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "request": {
      "request_id": 11,
      "recipient_id": 1,
      "hospital_id": 1,
      "blood_group": "O-",
      "request_date": "2026-12-13",
      "priority": "High",
      "request_status": "Pending"
    },
    "matching_stock_units": 30,
    "matching_donor_count": 1
  }
  ```
- **Validation / Error Cases:** `400` (invalid `recipient_id` or `hospital_id` FK, invalid `blood_group`).
- **Status:** **Missing (Proposed)** *(modal currently loads `getSnapshot()` + posts to `/blood-requests`)*.

### 7.3 Atomic Blood Issuance Workflow
- **Endpoint Name:** Issue Blood Stock Against Request
- **HTTP Method:** `POST`
- **URL Path:** `/api/v1/transactions/issue/`
- **Purpose / Used By:** Clinical issuance workflow (fixes schema gap where `blood_transaction` never automatically deducts `blood_stock.units_available` or marks `blood_request` `Done`)
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** None
- **Request Payload:**
  ```json
  {
    "request_id": 1,
    "stock_id": 1,
    "units_issued": 2,
    "transaction_date": "2026-12-13",
    "mark_request_done": true
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "transaction": { "transaction_id": 12, "request_id": 1, "stock_id": 1, "units_issued": 2, "transaction_type": "Issue", "status": "Completed", "transaction_date": "2026-12-13" },
    "stock_remaining_units": 18,
    "request_status": "Done"
  }
  ```
- **Validation / Error Cases:** `400` (`units_issued <= 0`), `409 CONFLICT` (`INSUFFICIENT_STOCK` if `units_issued > units_available`, or expired batch `expiry_date < today`).
- **Status:** **Missing (Proposed)**.

### 7.4 Complete Donation Intake
- **Endpoint Name:** Mark Donation Done
- **HTTP Method:** `PATCH`
- **URL Path:** `/api/v1/donations/{donation_id}/complete/`
- **Purpose / Used By:** Lightweight status transition `pending` -> `done` without requiring full `PUT` payload
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** `donation_id` (path, integer)
- **Request Payload:** `{ "hemoglobin_level": 14, "quantity": 250 }` *(optional updates)*
- **Success Response (`200 OK`):** Updated `BloodDonation` record with `donation_status: "done"`.
- **Validation / Error Cases:** `404 NOT_FOUND`, `400` (`quantity >= 350`).
- **Status:** **Missing (Proposed)**.

### 7.5 Update Appointment Status
- **Endpoint Name:** Transition Appointment Status
- **HTTP Method:** `PATCH`
- **URL Path:** `/api/v1/appointments/{appointment_id}/status/`
- **Purpose / Used By:** Lightweight transition (`Scheduled` -> `Completed` | `Cancelled`) + optional `remarks`
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** `appointment_id` (path, integer)
- **Request Payload:** `{ "appointment_status": "Completed", "remarks": "Donated 300 ml" }`
- **Success Response (`200 OK`):** Updated `Appointment` object.
- **Validation / Error Cases:** `400` (invalid `appointment_status`), `404 NOT_FOUND`.
- **Status:** **Missing (Proposed)**.

### 7.6 Expiring / Critical Blood Stock Alerts
- **Endpoint Name:** Expiring or Expired Inventory Batches
- **HTTP Method:** `GET`
- **URL Path:** `/api/v1/blood-stock/expiring-soon/`
- **Purpose / Used By:** Operational safety & wastage prevention alerts for `DashboardOverview` / `blood-stock`
- **Auth Required:** Yes (`IsAuthenticated`)
- **Path & Query Parameters:** `days` (optional integer, default `14`), `include_expired` (optional boolean, default `true`)
- **Request Payload:** None
- **Success Response (`200 OK`):** `{ "as_of": "2026-12-13", "count": 4, "results": [ /* BloodStock[] */ ] }`
- **Validation / Error Cases:** `400` (invalid `days < 0`).
- **Status:** **Missing (Proposed)**.
