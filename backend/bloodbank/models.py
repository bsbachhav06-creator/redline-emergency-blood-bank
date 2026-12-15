from django.db import models


class Hospital(models.Model):
    hospital_id = models.IntegerField(primary_key=True)
    Address = models.TextField(null=True, blank=True)
    city = models.CharField(max_length=30, null=True, blank=True)
    phone = models.CharField(max_length=10, unique=True, null=True, blank=True)
    register_number = models.IntegerField(null=True, blank=True)
    contact_persson = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'hospital'


class Donor(models.Model):
    donor_id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=100)
    age = models.IntegerField()
    blood_group = models.CharField(max_length=10)
    phone = models.CharField(max_length=15, unique=True, null=True, blank=True)
    city = models.CharField(max_length=50, default='Unknown')
    email = models.CharField(max_length=100, unique=True, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'donor'


class Recipient(models.Model):
    recipient_id = models.IntegerField(primary_key=True)
    hospital = models.ForeignKey(Hospital, on_delete=models.PROTECT, db_column='hospital_id', null=True, blank=True)
    name = models.CharField(max_length=100)
    age = models.IntegerField()
    blood_group = models.CharField(max_length=10)
    phone = models.CharField(max_length=15, unique=True, null=True, blank=True)
    city = models.CharField(max_length=50, default='Unknown')
    gender = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = 'recipient'


class BloodBank(models.Model):
    bank_id = models.AutoField(primary_key=True)
    bank_name = models.CharField(max_length=100)
    address = models.CharField(max_length=200, null=True, blank=True)
    city = models.CharField(max_length=50, null=True, blank=True)
    state = models.CharField(max_length=50, null=True, blank=True)
    phone = models.CharField(max_length=15, null=True, blank=True)
    email = models.CharField(max_length=100, unique=True, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_bank'


class BloodStock(models.Model):
    stock_id = models.AutoField(primary_key=True)
    bank = models.ForeignKey(BloodBank, on_delete=models.PROTECT, db_column='bank_id', null=True, blank=True)
    blood_group = models.CharField(max_length=5)
    component_type = models.CharField(max_length=50, null=True, blank=True)
    units_available = models.IntegerField(default=0)
    collection_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_stock'


class BloodDonation(models.Model):
    donation_id = models.AutoField(primary_key=True)
    donor = models.ForeignKey(Donor, on_delete=models.PROTECT, db_column='donor_id', null=True, blank=True)
    bank = models.ForeignKey(BloodBank, on_delete=models.PROTECT, db_column='bank_id', null=True, blank=True)
    donation_date = models.DateField()
    blood_group = models.CharField(max_length=3)
    quantity = models.IntegerField()
    hemoglobin_level = models.IntegerField()
    donation_status = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_donation'


class BloodRequest(models.Model):
    request_id = models.AutoField(primary_key=True)
    recipient = models.ForeignKey(Recipient, on_delete=models.PROTECT, db_column='recipient_id', null=True, blank=True)
    hospital = models.ForeignKey(Hospital, on_delete=models.PROTECT, db_column='hospital_id', null=True, blank=True)
    blood_group = models.CharField(max_length=5, null=True, blank=True)
    request_date = models.DateField()
    priority = models.CharField(max_length=10, null=True, blank=True)
    request_status = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_request'


class BloodTransaction(models.Model):
    transaction_id = models.AutoField(primary_key=True)
    request = models.ForeignKey(BloodRequest, on_delete=models.PROTECT, db_column='request_id', null=True, blank=True)
    stock = models.ForeignKey(BloodStock, on_delete=models.PROTECT, db_column='stock_id', null=True, blank=True)
    transaction_date = models.DateField()
    units_issued = models.IntegerField()
    transaction_type = models.CharField(max_length=20, null=True, blank=True)
    status = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_transaction'


class Doctor(models.Model):
    doctor_id = models.AutoField(primary_key=True)
    doctor_name = models.CharField(max_length=100)
    specilization = models.CharField(max_length=100, default='general')
    hospital = models.ForeignKey(Hospital, on_delete=models.PROTECT, db_column='hospital_id', null=True, blank=True)
    phone = models.CharField(max_length=10, unique=True)
    email = models.CharField(max_length=100, unique=True)
    experience = models.IntegerField(default=0)
    licence_number = models.CharField(max_length=50, unique=True)

    class Meta:
        managed = False
        db_table = 'doctor'


class Staff(models.Model):
    staff_id = models.AutoField(primary_key=True)
    staff_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10)
    phone = models.CharField(max_length=10, unique=True)
    email = models.CharField(max_length=100, unique=True)
    address = models.CharField(max_length=255)
    role = models.CharField(max_length=50, default='helper')
    salary = models.DecimalField(max_digits=10, decimal_places=2, default=15000.00)

    class Meta:
        managed = False
        db_table = 'staff'


class BloodTest(models.Model):
    test_id = models.AutoField(primary_key=True)
    donation = models.ForeignKey(BloodDonation, on_delete=models.PROTECT, db_column='donation_id', null=True, blank=True)
    donor = models.ForeignKey(Donor, on_delete=models.PROTECT, db_column='donor_id', null=True, blank=True)
    blood_group = models.CharField(max_length=5)
    HIV_result = models.CharField(max_length=20)
    Hepatitis_result = models.CharField(max_length=20)
    malaria_result = models.CharField(max_length=20)
    test_date = models.DateField()

    class Meta:
        managed = False
        db_table = 'blood_test'


class Appointment(models.Model):
    appointment_id = models.AutoField(primary_key=True)
    donor = models.ForeignKey(Donor, on_delete=models.PROTECT, db_column='donor_id', null=True, blank=True)
    bank = models.ForeignKey(BloodBank, on_delete=models.PROTECT, db_column='bank_id', null=True, blank=True)
    appointment_date = models.DateField()
    appointment_time = models.TimeField()
    purpose = models.CharField(max_length=100)
    appointment_status = models.CharField(max_length=30)
    remarks = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'appointment'
