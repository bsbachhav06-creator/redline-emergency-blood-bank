import { describe, expect, it } from 'vitest';
import { createSeedDatabase } from '../data/mockDatabase';
import {
  validateBloodStock,
  validateDoctor,
  validateDonation,
  validateDonor,
  validateHospital,
} from '../utils/validation';

describe('SQL constraint validation helpers', () => {
  it('enforces donor age >= 18 and unique email/phone', () => {
    const db = createSeedDatabase();
    const errors = validateDonor(
      {
        donor_id: 99,
        name: 'Underage Donor',
        age: 16,
        blood_group: 'O+',
        phone: db.donors[0].phone,
        city: 'Mumbai',
        email: db.donors[0].email,
      },
      db,
    );

    expect(errors.age).toContain('18');
    expect(errors.phone).toContain('unique');
    expect(errors.email).toContain('unique');
  });

  it('enforces donation quantity < 350 ml per SQL CHECK constraint', () => {
    const db = createSeedDatabase();
    const invalid = validateDonation(
      {
        donor_id: db.donors[0].donor_id,
        bank_id: db.bloodBanks[0].bank_id,
        donation_date: '2026-12-01',
        blood_group: 'A+',
        quantity: 350,
        hemoglobin_level: 14,
        donation_status: 'done',
      },
      db,
    );
    expect(invalid.quantity).toContain('349');

    const valid = validateDonation(
      {
        donor_id: db.donors[0].donor_id,
        bank_id: db.bloodBanks[0].bank_id,
        donation_date: '2026-12-01',
        blood_group: 'A+',
        quantity: 349,
        hemoglobin_level: 14,
        donation_status: 'done',
      },
      db,
    );
    expect(valid).toEqual({});
  });

  it('enforces hospital char(10) phone and contact_person <= 20 chars', () => {
    const db = createSeedDatabase();
    const errors = validateHospital(
      {
        hospital_id: 99,
        address: 'Marine Drive',
        city: 'Mumbai',
        phone: '12345678901',
        register_number: 12,
        contact_person: 'Very Long Contact Name Over Twenty',
      },
      db,
    );
    expect(errors.phone).toBeDefined();
    expect(errors.contact_person).toBeDefined();
  });

  it('validates blood stock expiry date cannot precede collection date', () => {
    const db = createSeedDatabase();
    const errors = validateBloodStock(
      {
        bank_id: db.bloodBanks[0].bank_id,
        blood_group: 'O+',
        component_type: 'Whole Blood',
        units_available: 10,
        collection_date: '2026-12-10',
        expiry_date: '2026-12-01',
      },
      db,
    );
    expect(errors.expiry_date).toContain('precede');
  });

  it('enforces 10-character phone and unique licence number for doctors', () => {
    const db = createSeedDatabase();
    const errors = validateDoctor(
      {
        doctor_name: 'Dr. Test',
        specialization: 'Hematology',
        hospital_id: db.hospitals[0].hospital_id,
        phone: '12345',
        email: 'newdoc@example.com',
        experience: 4,
        licence_number: db.doctors[0].licence_number,
      },
      db,
    );
    expect(errors.phone).toContain('10');
    expect(errors.licence_number).toContain('unique');
  });
});
