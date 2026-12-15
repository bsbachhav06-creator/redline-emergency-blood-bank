# Redline Emergency — Blood Bank Management System (Frontend)

A responsive React + TypeScript healthcare administration dashboard built directly around the supplied `Blood_Bank_Management_System` MySQL schema.

## Database & Persistence Status

- **Authoritative Schema:** MySQL (`Blood_Bank_Management_System`, 12 tables + 4 stored procedures).
- **Current Backend:** None in this workspace. The frontend runs in **Mock Data Mode** seeded verbatim from your SQL `INSERT` statements (`src/data/mockDatabase.ts`).
- **Service Layer:** All reads and mutations flow through `src/services/bloodBankService.ts`. No database credentials exist in the frontend.
- **API Contract:** See [API_PLAN.md](./API_PLAN.md) for all endpoints, filters, validation rules, schema issues, and optional future MongoDB reference mapping.

## Implemented Sections

- **Dashboard Overview:** Summary KPI cards, blood group stock matrix, blood bank unit breakdown, high-priority pending requests, recent activity stream, and schema consistency audit notes.
- **12 Entity Management Views:**
  1. Donors (`donor`)
  2. Recipients (`recipient`)
  3. Hospitals (`hospital`)
  4. Blood Banks (`blood_bank`)
  5. Blood Inventory (`blood_stock`)
  6. Donations (`blood_donation`)
  7. Blood Requests (`blood_request`)
  8. Transactions (`blood_transaction`)
  9. Doctors (`doctor`)
  10. Staff (`staff`)
  11. Blood Tests (`blood_test`)
  12. Appointments (`appointment`)

Each section includes search, schema-relevant filters, loading/empty/error states, create/edit modals with SQL constraint validation, relationship-aware detail drawers (cross-linking foreign keys), and confirmation dialogs before deletion.

## Setup & Commands

```bash
npm install
npm run dev      # Start local Vite dev server
npm run build    # Type-check with TypeScript and create production bundle
npm run lint     # Run oxlint checks
npm run preview  # Preview production build locally
```

## Connecting a Real Backend Later

1. Implement the REST endpoints documented in `API_PLAN.md` (backed by MySQL, or MongoDB if you choose to migrate later).
2. Create a `.env` file in the project root:
   ```env
   VITE_API_BASE_URL=http://localhost:4000/api
   ```
3. Restart `npm run dev`. `bloodBankService` will automatically switch from Mock Data Mode to HTTP `fetch` mode.

## Assumptions & Disclaimers

- **Sample dates:** Dates from the SQL inserts (2022–2026) are displayed as stored and are not treated as live clinical timestamps.
- **Medical eligibility:** The UI never determines or implies donor eligibility or unit medical clearance; screening results (`HIV_result`, `Hepatitis_result`, `malaria_result`) and expiry dates are displayed neutrally.
- **Stock updates:** Creating a `blood_transaction` does not automatically deduct `blood_stock.units_available` on the client, as no database trigger was specified in the SQL schema.
