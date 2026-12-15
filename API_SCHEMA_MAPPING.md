# Database-to-API Schema Mapping — `Blood_Bank_Management_System`

> **Source SQL Database:** `Blood_Bank_Management_System` (MySQL — 12 tables + 4 stored procedures)  
> **Frontend Type Contract:** `src/types/schema.ts` & `src/utils/validation.ts`  
> **Scope:** Schema mapping, relational cardinality, constraint translation, column naming fixes, and stored procedure migration guide for Django REST Framework (DRF). No Django code or migrations are created by this document.

---

## 1. Entity-Relationship Overview

```
hospital (1) ──────< (N) recipient (1) ──────< (N) blood_request
   │                                                    │
   └──< (N) doctor                                      │ (N)
                                                        ▼
donor (1) ──────< (N) blood_donation (1) ──< (N) blood_test    blood_transaction
  │                    │                                ▲
  │                    │ (N)                            │ (N)
  └──< (N) appointment └──> (1) blood_bank (1) ──< (N) blood_stock

staff (standalone administrative table — zero SQL foreign keys)
```

### Relationship Breakdown

| Parent Table | Child Table | Relationship | Foreign Key Column | Delete Guard (`mockBloodBankService.ts` / DRF `on_delete`) |
|---|---|---|---|---|
| `hospital` | `recipient` | `1 : N` | `recipient.hospital_id -> hospital.hospital_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `hospital` | `blood_request` | `1 : N` | `blood_request.hospital_id -> hospital.hospital_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `hospital` | `doctor` | `1 : N` | `doctor.hospital_id -> hospital.hospital_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `recipient` | `blood_request` | `1 : N` | `blood_request.recipient_id -> recipient.recipient_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `donor` | `blood_donation` | `1 : N` | `blood_donation.donor_id -> donor.donor_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `donor` | `blood_test` | `1 : N` | `blood_test.donor_id -> donor.donor_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `donor` | `appointment` | `1 : N` | `appointment.donor_id -> donor.donor_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `blood_bank` | `blood_stock` | `1 : N` | `blood_stock.bank_id -> blood_bank.bank_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `blood_bank` | `blood_donation` | `1 : N` | `blood_donation.bank_id -> blood_bank.bank_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `blood_bank` | `appointment` | `1 : N` | `appointment.bank_id -> blood_bank.bank_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `blood_donation` | `blood_test` | `1 : N` | `blood_test.donation_id -> blood_donation.donation_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `blood_request` | `blood_transaction` | `1 : N` | `blood_transaction.request_id -> blood_request.request_id` | Block delete (`PROTECT` -> `409 Conflict`) |
| `blood_stock` | `blood_transaction` | `1 : N` | `blood_transaction.stock_id -> blood_stock.stock_id` | Block delete (`PROTECT` -> `409 Conflict`) |

**Logical M:N Bridges (via Associative Clinical Tables):**
- `donor` ↔ `blood_bank` via **`blood_donation`** and **`appointment`**
- `blood_request` ↔ `blood_stock` via **`blood_transaction`**
- `donor` ↔ `blood_donation` ↔ **`blood_test`** (denormalized dual FK: `blood_test` holds both `donation_id` and `donor_id`)

---

## 2. Table-by-Table Column, Constraint & API Field Mapping

### 2.1 `donor` → `/api/v1/donors/` (TS: `Donor`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation (`validation.ts`) | DRF Serializer Notes |
|---|---|---|---|---|---|
| `donor_id` | `INT PRIMARY KEY` (**NO `AUTO_INCREMENT`**) | Required | `donor_id` | Positive integer > 0, unique | Must be writable on `POST` if DDL stays manual; `read_only=True` on `PUT`/`PATCH` |
| `name` | `VARCHAR(100) NOT NULL` | Required | `name` | Non-empty string | `CharField(max_length=100)` |
| `age` | `INT CHECK (age >= 18)` | Required in UI | `age` | Integer `>= 18` | `IntegerField(min_value=18)` |
| `blood_group` | `VARCHAR(10) NOT NULL` | Required | `blood_group` | One of `BLOOD_GROUPS` | `ChoiceField` (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) |
| `phone` | `VARCHAR(15) UNIQUE` | Required in UI | `phone` | 7–15 chars, unique | `UniqueValidator`; map integrity error to `409 Conflict` |
| `city` | `VARCHAR(50) DEFAULT 'Unknown'` | Optional (`'Unknown'`) | `city` | Falls back to `'Unknown'` | `default='Unknown'` |
| `email` | `VARCHAR(100) UNIQUE` | Required in UI | `email` | Email regex, unique | `EmailField` + `UniqueValidator` |

---

### 2.2 `hospital` → `/api/v1/hospitals/` (TS: `Hospital`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `hospital_id` | `INT PRIMARY KEY` (**NO `AUTO_INCREMENT`**) | Required | `hospital_id` | Positive integer > 0, unique | Writable on `POST` unless `AUTO_INCREMENT` migration added |
| **`Address`** | `TEXT` | Required in UI | **`address`** | Renamed lowercase in API/TS | Serializer field `address = CharField(source='Address')` (or `db_column='Address'`) |
| `city` | `VARCHAR(30)` | Required in UI | `city` | Max length 30 | `CharField(max_length=30)` |
| `phone` | `CHAR(10) UNIQUE` | Required in UI | `phone` | Exact length 10 on write (`validation.ts`) | **Warning:** Seed rows 1–10 contain 7–8 digit legacy phones (`111222233`); read serializer must allow legacy lengths while write serializer enforces `len == 10` |
| `register_number` | `INT` | Required in UI | `register_number` | Positive integer > 0 | `IntegerField(min_value=1)` |
| **`contact_persson`** | `VARCHAR(20)` | Required in UI | **`contact_person`** | Typo mapped cleanly to `contact_person`; max length 20 | Serializer field `contact_person = CharField(source='contact_persson', max_length=20)` |

*Missing Schema Column:* `hospital` omits `hospital_name`; UI renders `#hospital_id — address (city)` labels.

---

### 2.3 `recipient` → `/api/v1/recipients/` (TS: `Recipient`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `recipient_id` | `INT PRIMARY KEY` (**NO `AUTO_INCREMENT`**) | Required | `recipient_id` | Positive integer > 0, unique | Writable on `POST` until `AUTO_INCREMENT` added |
| `hospital_id` | `INT` FK -> `hospital(hospital_id)` | Required | `hospital_id` | Must exist in `hospital` | `PrimaryKeyRelatedField` (`400` if invalid FK) |
| `name` | `VARCHAR(100) NOT NULL` | Required | `name` | Non-empty string | `CharField(max_length=100)` |
| `age` | `INT CHECK (age >= 0)` | Required in UI | `age` | Integer `>= 0` | `IntegerField(min_value=0)` |
| `blood_group` | `VARCHAR(10) NOT NULL` | Required | `blood_group` | One of `BLOOD_GROUPS` | `ChoiceField` |
| `phone` | `VARCHAR(15) UNIQUE` | Required in UI | `phone` | 7–15 chars, unique | `UniqueValidator` -> `409 Conflict` |
| `city` | `VARCHAR(50) DEFAULT 'Unknown'` | Optional (`'Unknown'`) | `city` | Falls back to `'Unknown'` | `default='Unknown'` |
| `gender` | `VARCHAR(20) NOT NULL` | Required | `gender` | Non-empty (`Male`/`Female`/free string in `validation.ts`) | `CharField(max_length=20)` |

---

### 2.4 `blood_bank` → `/api/v1/blood-banks/` (TS: `BloodBank`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `bank_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `bank_id` | Optional on create; `readOnlyOnEdit` | `AutoField(primary_key=True)` (`read_only=True`) |
| `bank_name` | `VARCHAR(100) NOT NULL` | Required | `bank_name` | Non-empty string | `CharField(max_length=100)` |
| `address` | `VARCHAR(200)` | Required in UI | `address` | Non-empty string | `CharField(max_length=200)` |
| `city` | `VARCHAR(50)` | Required in UI | `city` | Non-empty string | `CharField(max_length=50)` |
| `state` | `VARCHAR(50)` | Required in UI | `state` | Non-empty string | `CharField(max_length=50)` |
| `phone` | `VARCHAR(15)` | Required in UI | `phone` | 7–15 chars | `CharField(max_length=15)` |
| `email` | `VARCHAR(100) UNIQUE` | Required in UI | `email` | Email regex, unique | `EmailField` + `UniqueValidator` |

*Frontend Extension Note (`src/data/bankLocations.ts`):* Live GPS distance & Google Maps embeds rely on `BANK_COORDINATES` keyed by `bank_id` (1–10) because `blood_bank` lacks `latitude` and `longitude` columns. Adding nullable `latitude DECIMAL(9,6)` and `longitude DECIMAL(9,6)` is recommended for newly created blood banks.

---

### 2.5 `blood_stock` → `/api/v1/blood-stock/` (TS: `BloodStock`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `stock_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `stock_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `bank_id` | `INT` FK -> `blood_bank(bank_id)` | Required | `bank_id` | Must exist in `blood_bank` | `PrimaryKeyRelatedField` |
| `blood_group` | `VARCHAR(5) NOT NULL` | Required | `blood_group` | One of `BLOOD_GROUPS` | `ChoiceField` |
| `component_type` | `VARCHAR(50)` | Required in UI | `component_type` | `'Whole Blood' \| 'Plasma' \| 'Platelets'` (UI select) | `CharField(max_length=50)` |
| `units_available` | `INT DEFAULT 0` | Default `0` | `units_available` | Integer `>= 0` | `IntegerField(min_value=0, default=0)` |
| `collection_date` | `DATE` | Required in UI | `collection_date` | `YYYY-MM-DD` | `DateField` |
| `expiry_date` | `DATE` | Required in UI | `expiry_date` | `YYYY-MM-DD`, must be `>= collection_date` | Object-level `validate()` check `expiry_date >= collection_date` |

---

### 2.6 `blood_donation` → `/api/v1/donations/` (TS: `BloodDonation`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `donation_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `donation_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `donor_id` | `INT` FK -> `donor(donor_id)` | Required | `donor_id` | Must exist in `donor` | `PrimaryKeyRelatedField` |
| `bank_id` | `INT` FK -> `blood_bank(bank_id)` | Required | `bank_id` | Must exist in `blood_bank` | `PrimaryKeyRelatedField` |
| `donation_date` | `DATE NOT NULL` | Required | `donation_date` | `YYYY-MM-DD` | `DateField` |
| `blood_group` | **`VARCHAR(3) NOT NULL`** | Required | `blood_group` | One of `BLOOD_GROUPS` (`'AB+'`, `'AB-'` are exact 3 chars) | **Risk:** No headroom for 4-char descriptors; validate strictly against `BLOOD_GROUPS` |
| `quantity` | `INT CHECK (quantity < 350)` | Required | `quantity` | `> 0 && < 350` (ml) | `IntegerField(min_value=1, max_value=349)` |
| `hemoglobin_level` | `INT NOT NULL` | Required | `hemoglobin_level` | `> 0` | `IntegerField(min_value=1)` |
| `donation_status` | `SET('pending','done')` | Required | `donation_status` | `'pending' \| 'done'` (single string in UI) | `ChoiceField(choices=['pending', 'done'])` |

---

### 2.7 `blood_request` → `/api/v1/blood-requests/` (TS: `BloodRequest`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `request_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `request_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `recipient_id` | `INT` FK -> `recipient(recipient_id)` | Required | `recipient_id` | Must exist in `recipient` | `PrimaryKeyRelatedField` |
| `hospital_id` | `INT` FK -> `hospital(hospital_id)` | Required | `hospital_id` | Must exist in `hospital` | `PrimaryKeyRelatedField` |
| `blood_group` | `ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-')` | Required | `blood_group` | One of `BLOOD_GROUPS` | `ChoiceField` |
| `request_date` | `DATE NOT NULL` | Required | `request_date` | `YYYY-MM-DD` | `DateField` |
| `priority` | `ENUM('High','Low')` | Required | `priority` | `'High' \| 'Low'` | `ChoiceField` |
| `request_status` | `ENUM('Pending','Done')` | Required | `request_status` | `'Pending' \| 'Done'` | `ChoiceField` |

*Missing Columns Noted in `schemaAudit.ts`:* `blood_request` omits `units_requested` and `component_type`, so `EmergencyCaseModal.tsx` creates requests without unit counts or component type.

---

### 2.8 `blood_transaction` → `/api/v1/transactions/` (TS: `BloodTransaction`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `transaction_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `transaction_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `request_id` | `INT` FK -> `blood_request(request_id)` | Required | `request_id` | Must exist in `blood_request` | `PrimaryKeyRelatedField` |
| `stock_id` | `INT` FK -> `blood_stock(stock_id)` | Required | `stock_id` | Must exist in `blood_stock` | `PrimaryKeyRelatedField` |
| `transaction_date` | `DATE NOT NULL` | Required | `transaction_date` | `YYYY-MM-DD` | `DateField` |
| `units_issued` | `INT NOT NULL` | Required | `units_issued` | Integer `> 0` | `IntegerField(min_value=1)` |
| `transaction_type` | `ENUM('Donation','Issue','Transfer','Return','Discard')` | Required | `transaction_type` | Exact 5 enum options | `ChoiceField` |
| `status` | `ENUM('Pending','Completed')` | Required | `status` | `'Pending' \| 'Completed'` | `ChoiceField` |

---

### 2.9 `doctor` → `/api/v1/doctors/` (TS: `Doctor`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `doctor_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `doctor_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `doctor_name` | `VARCHAR(100) NOT NULL` | Required | `doctor_name` | Non-empty string | `CharField(max_length=100)` |
| **`specilization`** | `VARCHAR(100) NOT NULL DEFAULT 'general'` | Default `'general'` | **`specialization`** | Typo mapped cleanly to `specialization` | `specialization = CharField(source='specilization', max_length=100, default='general')` |
| `hospital_id` | `INT` FK -> `hospital(hospital_id)` | Required | `hospital_id` | Must exist in `hospital` | `PrimaryKeyRelatedField` |
| `phone` | `VARCHAR(10) NOT NULL UNIQUE`, `CHECK (length(phone) = 10)` | Required | `phone` | Exact 10 digits, unique | `RegexValidator(r'^\d{10}$')` + `UniqueValidator` |
| `email` | `VARCHAR(100) NOT NULL UNIQUE` | Required | `email` | Email regex, unique | `EmailField` + `UniqueValidator` |
| `experience` | `INT NOT NULL DEFAULT 0`, `CHECK (experience >= 0)` | Default `0` | `experience` | Integer `>= 0` | `IntegerField(min_value=0, default=0)` |
| `licence_number` | `VARCHAR(50) NOT NULL UNIQUE` | Required | `licence_number` | Non-empty, unique | `CharField(max_length=50)` + `UniqueValidator` |

---

### 2.10 `staff` → `/api/v1/staff/` (TS: `Staff`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `staff_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `staff_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `staff_name` | `VARCHAR(100) NOT NULL` | Required | `staff_name` | Non-empty string | `CharField(max_length=100)` |
| `gender` | `VARCHAR(10) NOT NULL`, `CHECK (gender in ('male','female','other'))` | Required | `gender` | UI uses `'Male' \| 'Female' \| 'Other'` | **Case Sensitivity Alert:** MySQL default collation is case-insensitive (`'Male'` passes `IN ('male',...)`), whereas Python/DRF `ChoiceField` is case-sensitive. Normalize or accept case-insensitively and serialize consistently (`'Male'`/`'Female'`/`'Other'`). |
| `phone` | `VARCHAR(10) NOT NULL UNIQUE`, `CHECK (length(phone) = 10)` | Required | `phone` | Exact 10 chars, unique | `RegexValidator(r'^\d{10}$')` + `UniqueValidator` |
| `email` | `VARCHAR(100) NOT NULL UNIQUE` | Required | `email` | Email regex, unique | `EmailField` + `UniqueValidator` |
| `address` | `VARCHAR(255) NOT NULL` | Required | `address` | Non-empty string | `CharField(max_length=255)` |
| `role` | `VARCHAR(50) NOT NULL DEFAULT 'helper'` | Default `'helper'` | `role` | Non-empty string | `CharField(max_length=50, default='helper')` |
| `salary` | `DECIMAL(10, 2) NOT NULL DEFAULT 15000.00`, `CHECK (salary > 0)` | Default `15000.00` | `salary` | Number `> 0` | `DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0.01'), coerce_to_string=False)` |

---

### 2.11 `blood_test` → `/api/v1/blood-tests/` (TS: `BloodTest`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `test_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `test_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `donation_id` | `INT` FK -> `blood_donation(donation_id)` | Required | `donation_id` | Must exist in `blood_donation` | `PrimaryKeyRelatedField` |
| `donor_id` | `INT` FK -> `donor(donor_id)` | Required | `donor_id` | Must exist in `donor` | `PrimaryKeyRelatedField` *(verify `donation.donor_id == donor_id` warning/rule)* |
| `blood_group` | `VARCHAR(5) NOT NULL` | Required | `blood_group` | One of `BLOOD_GROUPS` | `ChoiceField` |
| **`HIV_result`** | `VARCHAR(20) NOT NULL` | Required | `HIV_result` | `'Negative' \| 'Positive' \| 'Pending'` | Preserve exact mixed-case key `HIV_result` |
| **`Hepatitis_result`** | `VARCHAR(20) NOT NULL` | Required | `Hepatitis_result` | `'Negative' \| 'Positive' \| 'Pending'` | Preserve exact mixed-case key `Hepatitis_result` |
| `malaria_result` | `VARCHAR(20) NOT NULL` | Required | `malaria_result` | `'Negative' \| 'Positive' \| 'Pending'` | `CharField(max_length=20)` |
| `test_date` | `DATE NOT NULL` | Required | `test_date` | `YYYY-MM-DD` | `DateField` |

---

### 2.12 `appointment` → `/api/v1/appointments/` (TS: `Appointment`)

| SQL Column | SQL Type & Constraints | Nullable / Default | JSON / API Field | Frontend Validation / Notes | DRF Serializer Notes |
|---|---|---|---|---|---|
| `appointment_id` | `INT PRIMARY KEY AUTO_INCREMENT` | Server-generated | `appointment_id` | `readOnlyOnEdit` | `AutoField(primary_key=True)` |
| `donor_id` | `INT` FK -> `donor(donor_id)` | Required | `donor_id` | Must exist in `donor` | `PrimaryKeyRelatedField` |
| `bank_id` | `INT` FK -> `blood_bank(bank_id)` | Required | `bank_id` | Must exist in `blood_bank` | `PrimaryKeyRelatedField` |
| `appointment_date` | `DATE NOT NULL` | Required | `appointment_date` | `YYYY-MM-DD` | `DateField` |
| `appointment_time` | `TIME NOT NULL` | Required | `appointment_time` | `HH:MM:SS` (`EntityFormModal` appends `:00` to `HH:MM`) | `TimeField(format='%H:%M:%S', input_formats=['%H:%M:%S', '%H:%M'])` |
| `purpose` | `VARCHAR(...) NOT NULL` | Required | `purpose` | Non-empty string | `CharField` |
| `appointment_status` | `VARCHAR / ENUM` | Required | `appointment_status` | `'Scheduled' \| 'Completed' \| 'Cancelled'` | `ChoiceField` |
| `remarks` | `TEXT / VARCHAR` **NULLABLE** | Optional (`NULL`) | `remarks` | String or `null` | `CharField(allow_null=True, allow_blank=True, required=False)` |

---

## 3. Stored Procedures → DRF Endpoint Mapping

| MySQL Stored Procedure | SQL Intent vs Defect | Target DRF Endpoint | ORM Query Equivalent |
|---|---|---|---|
| `GetDonorsByBloodGroup` | **Defect:** Queries `blood_request` instead of `donor` (`SELECT * FROM blood_request WHERE blood_group1 = blood_group`) | `GET /api/v1/donors/?blood_group=...` & `GET /api/v1/donors/by-blood-group/?blood_group=...` | `Donor.objects.filter(blood_group=bg)` |
| `GetDonationsByDonor(donor_id)` | Returns donation history for a donor | `GET /api/v1/donors/{donor_id}/donations/` & `GET /api/v1/donations/?donor_id=` | `BloodDonation.objects.filter(donor_id=donor_id)` |
| `GetRecipientsByHospital(hospital_id)` | Returns recipients registered at a hospital | `GET /api/v1/hospitals/{hospital_id}/recipients/` & `GET /api/v1/recipients/?hospital_id=` | `Recipient.objects.filter(hospital_id=hospital_id)` |
| `GetAvailableStockByBank(bank_id)` | Returns available stock at a blood bank | `GET /api/v1/blood-banks/{bank_id}/stock/?available_only=true` & `GET /api/v1/blood-stock/?bank_id=` | `BloodStock.objects.filter(bank_id=bank_id, units_available__gt=0)` |

---

## 4. Documented Data Integrity & Seed Anomalies

1. **Blood Group Mismatch in Seed Data (`schemaAudit.ts`):** Donor #6 (`B-`) has Donation #6 (`O-`); Donor #8 (`AB-`) has Donation #8 (`AB+`); Recipient #1 (`O+`) has Request #1 (`A+`). DRF must validate enum membership cleanly without rejecting historical migrated rows on read.
2. **Volume / Note Mismatch:** Appointment #4 `remarks` states `"Donated 350 ml"` even though `blood_donation` enforces `CHECK (quantity < 350)` (`max 349`).
3. **Chronological Anomaly:** Sample `blood_test` rows are dated October 2026 while linked `blood_donation` rows are dated Jan–Feb 2026. Do not add strict `test_date <= donation_date + N days` constraints that break legacy data imports unless cleansed first.
4. **Legacy Hospital Phone Format:** Seed hospitals 1–10 contain 7–8 digit phone values inside `CHAR(10)` and numeric strings inside `contact_persson`.
