# API Requirements Specification — Redline Emergency Blood Bank

> **Scope:** Complete feature-to-API requirements specification derived from auditing the React/TypeScript frontend (`src/`) against the MySQL database schema (`Blood_Bank_Management_System`, 12 tables + 4 stored procedures) for a Django REST Framework (DRF) backend target (`/api/v1/`).
> **Note:** No backend code was generated and no frontend UI files were modified during this audit.

---

## 1. Architecture & Runtime Modes

| Mode / Layer | Current Implementation | Target DRF Backend Behavior |
|---|---|---|
| **HTTP Client** (`src/services/apiClient.ts`) | `fetch` wrapper injecting `Authorization: Bearer <token>`, parsing `application/json`, mapping HTTP `400/401/403/404/408/409/422/5xx` and `{ error: { code, message, details } }` | DRF JSON renderer + SimpleJWT `Bearer` authentication + standardized DRF exception handler returning `{ error: { code, message, details } }` |
| **API Base URL** (`src/config/api.ts`) | `VITE_API_BASE_URL` (default `http://localhost:8000/api`) with unversioned routes (e.g., `/donors`, `/auth/login`) | Recommended versioned base `http://localhost:8000/api/v1/` (or `/api/v1/...` paths) with DRF trailing slashes (`/`) |
| **Seed / Mock Fallback** (`src/config/seed.ts`, `src/services/mockBloodBankService.ts`) | When `VITE_ENABLE_SEED_DATA=true`, services run against in-memory/localStorage seed data; when `false`, `bloodBankService` and `authService` require live HTTP endpoints | Production / Live Mode (`VITE_ENABLE_SEED_DATA=false`) requires all public, auth, dashboard, CRUD, and workflow endpoints to be live |
| **Client Payload Expectation** (`src/services/bloodBankService.ts`) | `getSnapshot()` expects raw JSON arrays (`T[]`) from all 12 entity endpoints | DRF pagination (`{ count, next, previous, results }`) requires either `?paginate=false` / unwrapped array opt-in or aligning `apiClient` to unwrap `results` |

---

## 2. Frontend Page-by-Page & Component API Matrix

### 2.1 Authentication & Session Lifecycle (`LoginPage.tsx`, `RegisterPage.tsx`, `AuthContext.tsx`, `ProtectedRoute.tsx`, `AppShell.tsx`)

| UI Feature / Action | Source File | User Trigger | Current API Call (`api.ts`) | Target DRF Endpoint & Method | Auth Requirement |
|---|---|---|---|---|---|
| **Operator / Coordinator Sign In** | `src/pages/LoginPage.tsx`, `src/services/authService.ts` | Submit email & password (min 6 chars on login form; demo presets when seed enabled) | `POST /auth/login` (`{ email, password }`) | `POST /api/v1/auth/login/` | Public (`AllowAny`) |
| **Staff / Coordinator Registration** | `src/pages/RegisterPage.tsx`, `src/services/authService.ts` | Submit `name`, `email`, `password` (min 8), `confirmPassword`, `role` (`Coordinator` \| `Administrator`), `facility` | `POST /auth/register` (`{ name, email, password, role, facility }`) | `POST /api/v1/auth/register/` | Public (`AllowAny`) |
| **Sign Out** | `src/components/layout/AppShell.tsx`, `src/pages/LandingPage.tsx`, `src/pages/ConsoleWorkspace.tsx` | Click `Sign Out` button | `POST /auth/logout` | `POST /api/v1/auth/logout/` (JWT blacklist) | Authenticated (`IsAuthenticated`) |
| **Session Verification / Current User** | `src/services/authService.ts` (`verifyCurrentSession`) | Method exists in `authService.ts`, **not called automatically on app boot** | `GET /auth/me` | `GET /api/v1/auth/me/` | Authenticated (`IsAuthenticated`) |
| **Token Refresh** | `src/config/api.ts` (`API_ENDPOINTS.auth.refresh`) | Endpoint declared in `api.ts`, **unused in `authService.ts` / `AuthContext.tsx`** | `POST /auth/refresh` (unused) | `POST /api/v1/auth/refresh/` | Public (with valid refresh token) |
| **Password Change / Reset** | Not implemented in UI | Missing account recovery & credential rotation flows | *None* | `POST /api/v1/auth/password/change/` & `POST /api/v1/auth/password/reset/` | Authenticated / Public |

---

### 2.2 Public Landing Page (`/`, `LandingPage.tsx`)

> **Critical Audit Finding:** Two data-driven sections on the public Landing Page (`FindBloodInventory.tsx` and `BloodBankNetworkDirectory.tsx`) currently import `createSeedDatabase()` synchronously from `src/data/mockDatabase.ts` instead of calling an API service. In Live Mode (`VITE_ENABLE_SEED_DATA=false`), landing page inventory and blood bank cards will show stale static seed records instead of live database state.

| UI Component / Feature | Source File | User Actions / Controls | Mapped SQL Tables | Required Target DRF Endpoint(s) | Auth Requirement |
|---|---|---|---|---|---|
| **Find the Blood You Need (Inventory Grid)** | `src/components/FindBloodInventory.tsx` | Filter by blood group pills (`All`, `A+`..`O-`), click `Refresh`, click card to open compatibility & center stock modal, click `Get Directions` | `blood_stock`, `blood_bank` | `GET /api/v1/public/inventory-summary/?blood_group=`<br>`GET /api/v1/public/blood-banks/{bank_id}/stock/` | Public (`AllowAny`) |
| **Blood Bank Network Directory** | `src/components/BloodBankNetworkDirectory.tsx` | Filter by city chips (`All Cities`, `Thane`, `Mumbai`, `Pune`, `Kolhapur`, `Nagpur`, `Nashik`), filter by blood group, search text, toggle `View All Blood Banks (10)`, open center modal, live GPS Haversine distance & Google Maps embed/directions | `blood_bank`, `blood_stock` *(plus missing `latitude`, `longitude` currently hardcoded in `src/data/bankLocations.ts`)* | `GET /api/v1/public/blood-banks/?city=&blood_group=&search=`<br>`GET /api/v1/public/blood-banks/{bank_id}/stock/` | Public (`AllowAny`) |
| **Emergency Case Dispatch Modal (Landing / Shell)** | `src/components/EmergencyCaseModal.tsx` | Select required blood group (`A+`..`O-`), view matching `blood_stock` units + matching `donor` count/phone, select `recipient_id` + `hospital_id`, submit High-priority Pending emergency request | `blood_stock`, `blood_bank`, `donor`, `recipient`, `hospital`, `blood_request` | **Currently calls:** `bloodBankService.getSnapshot()` (12 tables) + `POST /blood-requests`<br>**Target:** `GET /api/v1/public/emergency-availability/?blood_group=` (read) + `POST /api/v1/blood-requests/emergency/` (dispatch) | Read: Public/Auth<br>Dispatch: Authenticated (`IsAuthenticated`) |
| **Editorial / Informational Showcases** | `src/components/ClinicalWorkflowJourney.tsx`, `src/components/CircularCarousel.tsx`, `src/components/ClinicalLifecycleDeck.tsx`, `src/components/RedlineTrustShowcase.tsx` | Static narrative workflow steps, 3D carousels, card swap showcase, rotating quotes | *None (static frontend assets)* | *No backend API required* | Public |

---

### 2.3 Protected Console Workspace & Dashboard (`/app/overview`, `ConsoleWorkspace.tsx`, `DashboardOverview.tsx`)

| UI Feature / Widget | Source File | Functional Behavior | Mapped SQL Tables | Current API Usage | Required Target DRF Endpoint(s) | Auth Requirement |
|---|---|---|---|---|---|---|
| **Workspace Initial Load & Refresh** | `src/pages/ConsoleWorkspace.tsx` | Loads all 12 entity arrays to populate sidebar badge counts (`navItems`) and child pages | All 12 tables | `bloodBankService.getSnapshot()` fires **12 parallel `GET` requests** (`/donors` ... `/appointments`) | Dedicated `GET /api/v1/dashboard/overview/` for overview + lazy per-section list calls (`GET /api/v1/{resource}/`) | Authenticated (`IsAuthenticated`) |
| **6 KPI Cards** | `src/pages/DashboardOverview.tsx` | Computes: (1) Registered Donors + city count, (2) Total Inventory Units + batch count, (3) Pending Requests + High-priority count, (4) Scheduled Appointments + total count, (5) Partner Hospitals + Blood Banks count, (6) Positive Test Flags + total screenings | `donor`, `blood_stock`, `blood_request`, `appointment`, `hospital`, `blood_bank`, `blood_test` | Computed client-side from `getSnapshot()` | `GET /api/v1/dashboard/overview/` | Authenticated |
| **Operational Telemetry Strip** | `src/pages/DashboardOverview.tsx` | Live ECG divider displaying total units, bank count, pending requests, donor count, screening count | `blood_stock`, `blood_bank`, `blood_request`, `donor`, `blood_test` | Computed client-side from `getSnapshot()` | Included in `GET /api/v1/dashboard/overview/` | Authenticated |
| **Stock Matrix by Blood Group (8 cards)** | `src/pages/DashboardOverview.tsx` | Aggregates `units_available`, batch counts, and unique `component_type` per blood group; click navigates to `/app/blood-stock` prefiltered | `blood_stock` | Computed client-side from `getSnapshot()` | Included in `GET /api/v1/dashboard/overview/` (`stock_by_group`) | Authenticated |
| **Stock by Blood Bank Selector** | `src/pages/DashboardOverview.tsx` | Dropdown of `blood_bank` records; displays stock batches for selected `bank_id` (mirrors SP `GetAvailableStockByBank`) | `blood_bank`, `blood_stock` | Filtered client-side (`bloodBankService.getAvailableStockByBank` exists but unused!) | `GET /api/v1/blood-banks/{bank_id}/stock/` | Authenticated |
| **Pending Blood Requests Feed** | `src/pages/DashboardOverview.tsx` | Pending requests sorted High-priority first, joined with `recipient.name` and `hospital.city` | `blood_request`, `recipient`, `hospital` | Filtered & joined client-side | `GET /api/v1/dashboard/pending-requests/` or `GET /api/v1/blood-requests/?request_status=Pending&ordering=-priority` | Authenticated |
| **Recent Recorded Activity Feed** | `src/pages/DashboardOverview.tsx` | Merges & sorts by date top items from `blood_donation`, `blood_transaction`, and `appointment` | `blood_donation`, `blood_transaction`, `appointment`, `donor`, `blood_bank` | Merged client-side from `getSnapshot()` | `GET /api/v1/dashboard/recent-activity/?limit=8` | Authenticated |
| **SQL Schema Audit Modal** | `src/components/SchemaAuditModal.tsx` | Displays static findings from `src/data/schemaAudit.ts` | *Metadata documentation only* | *None* | Optional: `GET /api/v1/health/` | Authenticated |

---

### 2.4 All 12 Entity Management Modules (`/app/:section`, `EntitySectionPage.tsx`, `DataTable.tsx`, `EntityFormModal.tsx`, `EntityDetailDrawer.tsx`)

Each of the 12 sections (`donors`, `recipients`, `hospitals`, `blood-banks`, `blood-stock`, `donations`, `requests`, `transactions`, `doctors`, `staff`, `blood-tests`, `appointments`) implements the exact same interaction matrix:

| Feature / UI Action | Component | Current Implementation | Target DRF Endpoint(s) | Notes & Gaps |
|---|---|---|---|---|
| **Paginated List + Search + Filters + Sort** | `EntitySectionPage.tsx`, `DataTable.tsx` | Client-side `.filter()` + `.sort()` on full table array loaded by `getSnapshot()`; **no pagination controls** in `DataTable.tsx` | `GET /api/v1/{resource}/?search=&ordering=&page=&page_size=&<filters>` | Backend DRF should support `SearchFilter`, `OrderingFilter`, `DjangoFilterBackend`, and optional pagination |
| **View Record Details + Related Records** | `EntityDetailDrawer.tsx` | Opens slide-over using already-fetched row and computes `relatedGroups` client-side by scanning `db.*` arrays | `GET /api/v1/{resource}/{id}/` + Nested relationship sub-routes (e.g., `GET /api/v1/donors/{id}/donations/`) | Single-record `GET` is missing in `bloodBankService.ts` despite `.byId(id)` in `api.ts` |
| **Create Record** | `EntityFormModal.tsx`, `EntitySectionPage.tsx` | Client validation (`src/utils/validation.ts`) + auto-suggests next integer ID for `donor_id`, `hospital_id`, `recipient_id`, then `POST /{resource}` + full `getSnapshot()` refresh | `POST /api/v1/{resource}/` | Manual PK requirement on 3 tables without `AUTO_INCREMENT`; `hospital` omits `hospital_name` |
| **Update Record** | `EntityFormModal.tsx`, `EntitySectionPage.tsx` | Always calls `PUT /{resource}/{id}` with entire payload (`readOnlyOnEdit` locks PK on donors/hospitals/recipients) | `PUT /api/v1/{resource}/{id}/` and `PATCH /api/v1/{resource}/{id}/` | **Zero `PATCH` support** used in frontend; inline status transitions require full-record `PUT` |
| **Delete Record + FK Guard** | `EntitySectionPage.tsx`, `ConfirmDialog` | Calls `DELETE /{resource}/{id}`; expects HTTP `409 Conflict` (or `400`) when child FK rows exist | `DELETE /api/v1/{resource}/{id}/` | `mockBloodBankService.ts` checks child FKs manually; Django `PROTECT` FK on_delete + `409` error handler required |

#### Per-Module Search & Filter Controls (`EntitySectionPage.tsx` + `EntityDetailDrawer.tsx`)

| Section Route (`/app/:section`) | SQL Table | Searchable Fields | UI Filter Controls | Form FK Lookups (`EntityFormModal`) | Related Links in Detail Drawer (`EntityDetailDrawer`) |
|---|---|---|---|---|---|
| `donors` | `donor` | `donor_id`, `name`, `blood_group`, `phone`, `city`, `email` | `bloodGroup`, `city` | *(None)* | `donations` (`donorId`), `blood-tests` (`donorId`), `appointments` (`donorId`) |
| `recipients` | `recipient` | `recipient_id`, `name`, `blood_group`, `phone`, `city`, hospital label | `hospitalId`, `bloodGroup` | `hospitals` -> `hospital_id` | `hospitals`, `requests` (`recipientId`) |
| `hospitals` | `hospital` | `hospital_id`, `address`, `city`, `phone`, `register_number`, `contact_person` | `city` | *(None)* | `recipients` (`hospitalId`), `requests` (`hospitalId`), `doctors` (`hospitalId`) |
| `blood-banks` | `blood_bank` | `bank_id`, `bank_name`, `address`, `city`, `state`, `phone`, `email` | `city` | *(None)* | `blood-stock` (`bankId`), `donations` (`bankId`), `appointments` (`bankId`) |
| `blood-stock` | `blood_stock` | `stock_id`, `blood_group`, `component_type`, bank name, dates | `bankId`, `bloodGroup`, `componentType` | `bloodBanks` -> `bank_id` | `blood-banks`, `transactions` (`stockId`) |
| `donations` | `blood_donation` | `donation_id`, donor name, bank name, `blood_group`, `donation_date`, `donation_status` | `donorId`, `bankId`, `status` | `donors` -> `donor_id`, `bloodBanks` -> `bank_id` | `donors`, `blood-banks`, `blood-tests` (`donationId`) |
| `requests` | `blood_request` | `request_id`, recipient name, hospital label, `blood_group`, `request_date`, `priority`, `request_status` | `status`, `priority`, `bloodGroup`, `hospitalId` | `recipients` -> `recipient_id`, `hospitals` -> `hospital_id` | `recipients`, `hospitals`, `transactions` (`requestId`) |
| `transactions` | `blood_transaction` | `transaction_id`, `request_id`, `stock_id`, `transaction_type`, `status`, `transaction_date` | `type`, `status`, `requestId`, `stockId` | `requests` -> `request_id`, `bloodStock` -> `stock_id` | `requests`, `blood-stock` |
| `doctors` | `doctor` | `doctor_id`, `doctor_name`, `specialization`, `licence_number`, `phone`, `email` | `hospitalId`, `specialization` | `hospitals` -> `hospital_id` | `hospitals` |
| `staff` | `staff` | `staff_id`, `staff_name`, `role`, `address`, `phone`, `email` | `role`, `gender` | *(None)* | *(None — standalone table)* |
| `blood-tests` | `blood_test` | `test_id`, `donation_id`, donor name, `blood_group`, `HIV_result`, `Hepatitis_result`, `malaria_result`, `test_date` | `donorId`, `donationId`, `resultFlag` (`positive`/`negative`) | `donations` -> `donation_id`, `donors` -> `donor_id` | `donations`, `donors` |
| `appointments` | `appointment` | `appointment_id`, donor name, bank name, `purpose`, `appointment_status`, `remarks` | `donorId`, `bankId`, `status` | `donors` -> `donor_id`, `bloodBanks` -> `bank_id` | `donors`, `blood-banks` |

---

## 3. Stored Procedures & Clinical Business Rules Mapping

| SQL Stored Procedure / Rule | Original MySQL Definition | Target DRF Endpoint | Required Backend Handling |
|---|---|---|---|
| `GetDonorsByBloodGroup(IN p_bg VARCHAR(10))` | **BUG:** `SELECT * FROM blood_request WHERE blood_group1 = blood_group` | `GET /api/v1/donors/?blood_group=A%2B` or `GET /api/v1/donors/by-blood-group/?blood_group=A%2B` | Fix logic to query `donor` table (never `blood_request`) using Django ORM `.filter(blood_group=...)` |
| `GetDonationsByDonor(IN p_donor_id INT)` | Queries `blood_donation` by `donor_id` | `GET /api/v1/donors/{donor_id}/donations/` (and `GET /api/v1/donations/?donor_id=`) | Filter `BloodDonation.objects.filter(donor_id=donor_id)` with `404` if donor does not exist |
| `GetRecipientsByHospital(IN p_hospital_id INT)` | Queries `recipient` by `hospital_id` | `GET /api/v1/hospitals/{hospital_id}/recipients/` (and `GET /api/v1/recipients/?hospital_id=`) | Filter `Recipient.objects.filter(hospital_id=hospital_id)` with `404` if hospital does not exist |
| `GetAvailableStockByBank(IN p_bank_id INT)` | Queries `blood_stock` by `bank_id` (`units_available > 0`) | `GET /api/v1/blood-banks/{bank_id}/stock/?available_only=true` (and `GET /api/v1/blood-stock/?bank_id=`) | Filter by `bank_id`, optionally filter `units_available > 0` and non-expired batches |
| Emergency Case Dispatch (`EmergencyCaseModal`) | Creates `blood_request` with `priority='High'`, `request_status='Pending'`, `request_date=today` | `POST /api/v1/blood-requests/emergency/` | Atomic validation of recipient + hospital FKs; returns created request + matching available stock summary |
| Clinical Issuance & Stock Deduction *(unautomated in SQL)* | `blood_transaction` does not deduct `blood_stock.units_available` or close `blood_request` in SQL triggers | `POST /api/v1/transactions/issue/` | Execute inside `django.db.transaction.atomic()` using `select_for_update()` on `blood_stock` to prevent negative inventory race conditions |

---

## 4. Non-Functional, Auth & Security Requirements

1. **Role-Based Access Control (RBAC):**
   - `authService.ts` currently assigns `'Administrator'` or `'Coordinator'` purely in client/mock mode without backend permission checks.
   - DRF must enforce object/role permissions server-side (e.g., `AllowAny` only on `health`, `auth/login`, `auth/register`, `auth/refresh`, and sanitized `public/*` read endpoints; `IsAuthenticated` on all `/api/v1/` clinical entities; elevated role checks for `DELETE` operations and `staff` salary visibility/writes).
2. **Data Sanitization for Public Endpoints:**
   - Public endpoints (`/api/v1/public/*`) must **never** expose donor PII (`donor.phone`, `donor.email`, `donor.name`), recipient PII, or staff salaries. Note: `EmergencyCaseModal.tsx` currently shows `matchingDonors[0].phone` only when `canLookup` (authenticated or seed mode) is true — live mode must keep donor phone strictly behind authentication.
3. **Standardized Error Envelope:**
   - All `4xx`/`5xx` responses must conform to `ApiErrorEnvelope` parsed by `src/services/apiClient.ts`:
     ```json
     {
       "error": {
         "code": "VALIDATION_ERROR",
         "message": "Human-readable error summary.",
         "details": {
           "field_name": ["Specific validation error"]
         }
       }
     }
     ```
4. **Pagination & Backward Compatibility:**
   - Default DRF `PageNumberPagination` returns `{ "count": N, "next": "...", "previous": "...", "results": [...] }`.
   - Until `bloodBankService.ts` is updated to unwrap `.results` or adopt server pagination, backend list endpoints should document both standard paginated output and an explicit `paginate=false` (or raw-list toggle) for `getSnapshot()` compatibility.
