# API Gap & Architecture Audit Report — Redline Emergency Blood Bank

> **Audit Scope:** Comparison of existing React/TypeScript frontend (`src/config/api.ts`, `src/services/*`, `src/pages/*`, `src/components/*`) against the `Blood_Bank_Management_System` MySQL schema (12 tables + 4 stored procedures) and standard Django REST Framework (DRF `/api/v1/`) architecture.

---

## 1. Executive Coverage Metrics

| Metric | Observed Count | Notes |
|---|---:|---|
| **Frontend Page Files Analyzed (`src/pages/`)** | **7** | `LandingPage`, `LoginPage`, `RegisterPage`, `ConsoleWorkspace`, `DashboardOverview`, `EntitySectionPage`, `NotFoundPage` (serving 19 routed paths) |
| **Database Tables Analyzed** | **12** | `donor`, `hospital`, `recipient`, `blood_bank`, `blood_stock`, `blood_donation`, `blood_request`, `blood_transaction`, `doctor`, `staff`, `blood_test`, `appointment` |
| **SQL Stored Procedures Analyzed** | **4** | `GetDonorsByBloodGroup`, `GetDonationsByDonor`, `GetRecipientsByHospital`, `GetAvailableStockByBank` |
| **Existing API URL Templates (`src/config/api.ts`)** | **30** | `1` health + `5` auth + `12` collection + `12` detail (`.byId(id)`) routes, all unversioned (no `/api/v1/` or trailing `/`) |
| **Standard 6-Op CRUD Coverage (`bloodBankService.ts`)** | **48 / 72 (66.7%)** | `GET list`, `POST`, `PUT`, `DELETE` wired across 12 entities; **0/12 `GET /{id}/` retrieve** & **0/12 `PATCH /{id}/` partial update** |
| **Missing Target Endpoints (DRF `/api/v1/`)** | **52** | `2` auth + `4` public landing + `3` dashboard + `24` CRUD ops (`12 GET /{id}/` + `12 PATCH /{id}/`) + `13` nested FK routes + `6` custom workflow actions |
| **Unused Existing Helpers / Endpoints** | **8** | `API_ENDPOINTS.health`, `API_ENDPOINTS.auth.refresh`, `authService.verifyCurrentSession` (`/auth/me` not called on boot), plus all **5** query-filter methods in `bloodBankService.ts` |

---

## 2. Critical & High-Severity Gaps

### Gap 1: Public Landing Page Hardcodes Seed Data (Breaks Live API Mode)
- **Where:** `src/components/FindBloodInventory.tsx` (line 16) and `src/components/BloodBankNetworkDirectory.tsx` (line 28) both import and call `createSeedDatabase()` synchronously inside `useMemo` / state initialization.
- **Impact:** When `VITE_ENABLE_SEED_DATA=false` (Live Backend Mode), creating/updating blood stock or blood banks in the console will **never update** the Landing Page "Find the Blood You Need" grid or "Blood Bank Network Directory" cards. Furthermore, unauthenticated users cannot call `/blood-stock` or `/blood-banks` if those are protected.
- **Resolution:** Expose sanitized `AllowAny` read endpoints:
  - `GET /api/v1/public/inventory-summary/`
  - `GET /api/v1/public/blood-banks/`
  - `GET /api/v1/public/blood-banks/{bank_id}/stock/`

### Gap 2: Console & Emergency Modal Over-Fetch All 12 Tables (`getSnapshot()`)
- **Where:** `src/pages/ConsoleWorkspace.tsx` (line 94, 106), `src/components/EmergencyCaseModal.tsx` (line 95), `src/services/bloodBankService.ts` (`getSnapshot()`).
- **Impact:** Every console page load, save refresh, delete refresh, and Emergency modal open fires **12 simultaneous unfiltered `GET` requests** across all 12 database tables just to compute sidebar counts, KPIs, or matching stock. On real datasets with thousands of records, this causes severe bandwidth waste, latency spikes, and client memory pressure.
- **Resolution:**
  - Replace Dashboard aggregation with `GET /api/v1/dashboard/overview/`, `GET /api/v1/dashboard/pending-requests/`, and `GET /api/v1/dashboard/recent-activity/`.
  - Replace Emergency Modal lookup + creation with `GET /api/v1/public/emergency-availability/?blood_group=` and `POST /api/v1/blood-requests/emergency/`.

### Gap 3: DRF Pagination Envelope Mismatch (`results` vs Raw Array `T[]`)
- **Where:** `src/services/bloodBankService.ts` lines 88–160 (`apiClient.get<Donor[]>(...)`, `.map()`, `donors ?? []`), `src/components/ui/DataTable.tsx` (client-side sorting only, zero pagination UI).
- **Impact:** Standard DRF `PageNumberPagination` returns `{ count, next, previous, results: [...] }`, whereas `bloodBankService.ts` strictly expects top-level JSON arrays (`Donor[]`). Connecting a default paginated DRF API will immediately throw runtime errors (`.reduce is not a function` / `.filter is not a function`).
- **Resolution:** Support paginated responses in DRF **plus** an explicit `paginate=false` query flag (or unwrap `response.results ?? response` inside `bloodBankService.ts` when integrating live backend), and adopt server-side `page`, `page_size`, `search`, and `ordering`.

### Gap 4: Incomplete CRUD — Zero `PATCH` Support & Unused Single-Record `GET /{id}/`
- **Where:** `src/services/bloodBankService.ts` (`saveEntity()` only switches between `PUT` and `POST`), `src/config/api.ts` (`.byId(id)` exists for all 12 resources, never called with `GET` or `PATCH`), `src/components/EntityDetailDrawer.tsx` (reads in-memory list row).
- **Impact:**
  - `12 / 12` `PATCH` endpoints are missing from service usage even though `apiClient.patch` exists in `src/services/apiClient.ts`. Status-only updates (such as closing a `blood_request`, marking `blood_donation` `'done'`, or cancelling an `appointment`) require full-object `PUT`.
  - `12 / 12` single-resource `GET /{resource}/{id}/` detail endpoints are unused; deep-linking to or refreshing a single stale record is unsupported.

### Gap 5: Stored Procedure Bug (`GetDonorsByBloodGroup`) & Missing Nested Relationships
- **Where:** SQL stored procedure `GetDonorsByBloodGroup` runs `SELECT * FROM blood_request WHERE blood_group1 = blood_group` instead of querying `donor`. Meanwhile, `EntityDetailDrawer.tsx` computes 13 parent-to-child relationship lists in memory, and all 4 stored procedure equivalents in `bloodBankService.ts` (`getDonorsByBloodGroup`, `getDonationsByDonor`, `getRecipientsByHospital`, `getAvailableStockByBank`) plus `getBloodRequestsFiltered` are **dead/unused methods** in the UI.
- **Resolution:** Implement DRF ORM action `GET /api/v1/donors/by-blood-group/?blood_group=` querying `Donor`, and all 13 nested FK endpoints (`GET /api/v1/donors/{id}/donations/`, `GET /api/v1/blood-banks/{id}/stock/`, `GET /api/v1/hospitals/{id}/recipients/`, etc.).

### Gap 6: Authentication & Authorization Deficiencies
- **Unverified Boot Sessions:** `authService.verifyCurrentSession()` (`GET /auth/me`) is defined in `src/services/authService.ts` (line 255) but **never called** by `AuthContext.tsx` on initialization; expired/revoked tokens remain trusted client-side until a write triggers `401`.
- **Unused Refresh Endpoint:** `API_ENDPOINTS.auth.refresh` (`/auth/refresh`) is declared in `src/config/api.ts` but **never called** anywhere; sessions simply expire when `expiresAt` passes.
- **Self-Assigned Privilege Escalation Risk:** `RegisterPage.tsx` (line 36, 103) allows unauthenticated users to submit `role: "Administrator"` or `"Coordinator"` in `POST /auth/register`. In production DRF, public signup must not freely grant `Administrator` privileges without admin approval or restricted invite codes.
- **Missing Account Flows:** No `POST /api/v1/auth/password/change/` or `POST /api/v1/auth/password/reset/` endpoints exist.
- **No RBAC Enforcement:** Frontend treats all authenticated users identically (`ProtectedRoute.tsx` checks `isAuthenticated` only). Backend DRF permission classes must restrict destructive actions (`DELETE`), `staff` salary endpoints, and administrative mutations by role.

### Gap 7: Missing Clinical Workflow Automation (`blood_transaction` vs `blood_stock`)
- **Where:** `src/data/schemaAudit.ts` (`medical-eligibility-disclaimer`, `request-missing-units`), `EmergencyCaseModal.tsx`.
- **Impact:**
  1. Logging an `'Issue'` row in `blood_transaction` **does not decrement** `blood_stock.units_available` or transition `blood_request.request_status` to `'Done'`.
  2. `blood_request` lacks `units_requested` and `component_type`, so emergency requests cannot specify quantity or Whole Blood vs Platelets/Plasma.
- **Resolution:** Expose atomic DRF endpoint `POST /api/v1/transactions/issue/` using `transaction.atomic()` + row locking (`select_for_update()`), and consider an additive SQL migration for `units_requested` and `component_type` on `blood_request`.

---

## 3. URL Structure, Naming & Schema Alignment Gaps

| Category | Current State | DRF / Production Requirement | Action Required |
|---|---|---|---|
| **API Versioning & Slashes** | `/donors`, `/blood-requests/:id` (`src/config/api.ts`) | `/api/v1/donors/`, `/api/v1/blood-requests/{id}/` | Update `VITE_API_BASE_URL` or prefix paths with `/v1/` and trailing `/` (`APPEND_SLASH` safety on `POST`/`PUT`/`PATCH`) |
| **SQL Column Typos** | `hospital.Address`, `hospital.contact_persson`, `doctor.specilization` | Clean JSON keys (`address`, `contact_person`, `specialization`) | Map explicitly in DRF Serializers using `source='<sql_col>'` |
| **Hospital Display Name** | `hospital` table has no `hospital_name` | Users identify hospitals by name, not only street `Address` | Add nullable `hospital_name VARCHAR(120)` column or keep `#ID — address, city` serializer display label |
| **Blood Bank Geo-Coordinates** | `src/data/bankLocations.ts` hardcodes `BANK_COORDINATES` for `bank_id` 1–10 | Live distance & map pins for newly created blood banks | Add nullable `latitude DECIMAL(9,6)` and `longitude DECIMAL(9,6)` to `blood_bank` table |
| **Manual Primary Keys** | `donor_id`, `hospital_id`, `recipient_id` lack `AUTO_INCREMENT` | Server-assigned PKs on `POST` prevent race-condition PK collisions | Add `AUTO_INCREMENT` via SQL migration or support optional server-assigned next ID |
| **`staff.gender` Case Mismatch** | SQL `CHECK (gender in ('male','female','other'))` vs UI `'Male' \| 'Female' \| 'Other'` | Strict DRF `ChoiceField` validation | Accept case-insensitive input (`to_internal_value`) and normalize consistently |
| **Narrow Column Length** | `blood_donation.blood_group` is `VARCHAR(3)` | Standard group codes (`AB+` is 3 chars, zero margin) | Widen `VARCHAR(3)` -> `VARCHAR(5)` (matching `blood_stock` and `blood_test`) |
| **Filter Parameter Naming** | `bloodBankService.getBloodRequestsFiltered` sends `?status=Pending`; SQL column is `request_status` | DRF `FilterSet` defaults to model field name (`request_status`) | Define `status = filters.CharFilter(field_name='request_status')` in `BloodRequestFilter` |
| **Unused Health Endpoint** | `API_ENDPOINTS.health` (`/health`) is never called | Useful for startup readiness banner / monitoring | Implement `GET /api/v1/health/` verifying MySQL `SELECT 1` |

---

## 4. Unused Frontend API Definitions Inventory

Every symbol below already exists in the codebase (`src/config/api.ts`, `src/services/authService.ts`, or `src/services/bloodBankService.ts`) with **zero callers** in `src/pages/` or `src/components/`:

1. `API_ENDPOINTS.health` (`/health`) — zero callers.
2. `API_ENDPOINTS.auth.refresh` (`/auth/refresh`) — zero callers.
3. `authService.verifyCurrentSession()` (`GET /auth/me`) — zero callers in `AuthContext.tsx` or pages.
4. `bloodBankService.getDonorsByBloodGroup()` (`GET /donors?blood_group=...`) — zero component callers.
5. `bloodBankService.getDonationsByDonor()` (`GET /donations?donor_id=...`) — zero component callers.
6. `bloodBankService.getRecipientsByHospital()` (`GET /recipients?hospital_id=...`) — zero component callers.
7. `bloodBankService.getAvailableStockByBank()` (`GET /blood-stock?bank_id=...`) — zero component callers (`DashboardOverview` filters `db.bloodStock` locally instead).
8. `bloodBankService.getBloodRequestsFiltered()` (`GET /blood-requests?status=&priority=&blood_group=`) — zero component callers (`EntitySectionPage` filters `db.requests` locally instead).

---

## 5. Prioritized Implementation Roadmap for Backend Team

1. **Phase 1 — Foundation & Schema Normalization:**
   - Configure Django MySQL models mapping `Address`, `contact_persson`, `specilization`, `HIV_result`, `Hepatitis_result`, plus `PROTECT` foreign keys and `409 Conflict` exception envelope formatting (`{ error: { code, message, details } }`).
   - Stand up `GET /api/v1/health/` and SimpleJWT `/api/v1/auth/{login,register,logout,me,refresh}/` with role safeguards (`Administrator` vs `Coordinator`).
2. **Phase 2 — Core 12 ViewSets & Nested Relationships:**
   - Expose `/api/v1/{resource}/` & `/api/v1/{resource}/{id}/` with `GET`/`POST`/`PUT`/`PATCH`/`DELETE`, `DjangoFilterBackend`, `SearchFilter`, `OrderingFilter`, `status -> request_status` filter alias, and all 13 nested FK sub-routes.
3. **Phase 3 — Public Landing & Dashboard Performance:**
   - Build unauthenticated read-only `/api/v1/public/{inventory-summary,blood-banks,blood-banks/{id}/stock,emergency-availability}/` so Landing Page stops relying on `createSeedDatabase()`.
   - Build `/api/v1/dashboard/{overview,pending-requests,recent-activity}/` to eliminate `getSnapshot()` 12-request waterfalls.
4. **Phase 4 — Clinical Safety & Atomic Workflows:**
   - Build `GET /api/v1/donors/by-blood-group/` (fixing `GetDonorsByBloodGroup`), `POST /api/v1/blood-requests/emergency/`, `POST /api/v1/transactions/issue/` (`transaction.atomic()` stock deduction), `PATCH /api/v1/donations/{id}/complete/`, `PATCH /api/v1/appointments/{id}/status/`, and `GET /api/v1/blood-stock/expiring-soon/`.
