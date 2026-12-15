export interface SchemaFinding {
  id: string;
  table: string;
  severity: 'High' | 'Medium' | 'Info';
  title: string;
  detail: string;
  handling: string;
}

export const SCHEMA_FINDINGS: SchemaFinding[] = [
  {
    id: 'proc-donors-bug',
    table: 'GetDonorsByBloodGroup (Stored Procedure)',
    severity: 'High',
    title: 'Stored procedure queries blood_request instead of donor',
    detail:
      'In the provided SQL, GetDonorsByBloodGroup runs SELECT * FROM blood_request WHERE blood_group1 = blood_group rather than querying the donor table.',
    handling:
      'Frontend donor filtering queries the donor entity via /api/donors?blood_group=..., while preserving the note in API_PLAN.md so the SQL procedure can be fixed.',
  },
  {
    id: 'hospital-missing-name',
    table: 'hospital',
    severity: 'High',
    title: 'Missing hospital_name column & typos in Address / contact_persson',
    detail:
      'The hospital table lacks a hospital_name column, capitalizes Address, misspells contact_persson (varchar(20)), and inserts 7–9 character phones into char(10) plus numeric strings in contact_persson.',
    handling:
      'API contract maps SQL Address -> address and contact_persson -> contact_person. UI displays Hospital #ID + Address/City as the label and enforces 10-char phone checks on new entries.',
  },
  {
    id: 'manual-primary-keys',
    table: 'donor, hospital, recipient',
    severity: 'Medium',
    title: 'Primary keys do not declare AUTO_INCREMENT',
    detail:
      'Unlike the other 9 tables, donor_id, hospital_id, and recipient_id omit AUTO_INCREMENT in the MySQL DDL.',
    handling:
      'Forms allow reviewing/auto-suggesting the next integer ID on create, and API_PLAN.md recommends adding AUTO_INCREMENT or server ID generation.',
  },
  {
    id: 'blood-group-mismatch-seed',
    table: 'blood_donation, blood_request, blood_test',
    severity: 'Medium',
    title: 'Sample inserts contain cross-table blood group & date inconsistencies',
    detail:
      'Examples: Donor #6 (B-) has Donation #6 (O-); Donor #8 (AB-) has Donation #8 (AB+); Recipient #1 (O+) has Request #1 (A+); Appointment #4 notes "Donated 350 ml" while blood_donation enforces quantity < 350; Blood tests are dated Oct 2026 while donations are Jan–Feb 2026.',
    handling:
      'Seed records are preserved verbatim. Forms default blood_group from the selected donor/recipient as a convenience without silently altering historical records.',
  },
  {
    id: 'doctor-typos',
    table: 'doctor',
    severity: 'Info',
    title: 'Column spelling differences (specilization, licence_number)',
    detail:
      'The doctor table defines specilization (missing "a") and licence_number. Both phone (10 chars) and email/licence_number are UNIQUE.',
    handling:
      'Frontend exposes specialization / licence_number cleanly and documents exact SQL column mapping in API_PLAN.md.',
  },
  {
    id: 'request-missing-units',
    table: 'blood_request',
    severity: 'Medium',
    title: 'Missing units_requested and component_type fields',
    detail:
      'blood_request tracks blood_group, priority (High/Low), and request_status (Pending/Done) without requested unit quantity or component type, whereas blood_transaction records units_issued.',
    handling:
      'UI strictly follows the SQL columns without inventing hidden required fields; API_PLAN.md notes this as an optional future schema extension.',
  },
  {
    id: 'medical-eligibility-disclaimer',
    table: 'blood_stock, blood_test, donor',
    severity: 'Info',
    title: 'No automated medical eligibility or inventory deduction rules',
    detail:
      'The schema does not encode medical clearance rules, deferral intervals, or automatic stock deduction triggers on blood_transaction.',
    handling:
      'UI surfaces raw status/test/expiry dates neutrally and never claims a donor or unit is medically eligible based on UI data alone.',
  },
];
