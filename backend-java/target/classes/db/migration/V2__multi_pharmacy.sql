-- MediPOS Phase 2 Migration Reference: Multi-Pharmacy Support
-- Hibernate ddl-auto=update + DataSeeder handle automatic local backfill.
-- Use this script for controlled production MySQL migrations.

CREATE TABLE IF NOT EXISTS pharmacies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pharmacy_code VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(300) NOT NULL,
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(150),
    drug_license_number VARCHAR(80),
    gstin VARCHAR(20),
    license_verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    license_notes VARCHAR(300),
    latitude DOUBLE,
    longitude DOUBLE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    online_available BOOLEAN NOT NULL DEFAULT FALSE,
    opening_hours VARCHAR(100) DEFAULT '08:00 AM - 10:00 PM',
    owner_user_id BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_pharmacy_code (pharmacy_code),
    INDEX idx_pharmacy_discovery (active, license_verification_status, online_available),
    INDEX idx_pharmacy_coords (latitude, longitude)
);

INSERT INTO pharmacies (
    pharmacy_code, name, address, city, state, postal_code, phone, email,
    drug_license_number, gstin, license_verification_status, latitude, longitude,
    active, online_available, opening_hours
)
SELECT
    'PHM-BLR-001', 'MediPOS Flagship Pharmacy', '100 Feet Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038',
    '+91 80 4123 4567', 'owner@medipos.ai', 'KA-BLR-20B-102938', '29AABCM1234F1Z5',
    'VERIFIED', 12.9716, 77.5946, TRUE, TRUE, '08:00 AM - 10:30 PM'
WHERE NOT EXISTS (SELECT 1 FROM pharmacies WHERE pharmacy_code = 'PHM-BLR-001');

SET @default_pharmacy_id = (SELECT id FROM pharmacies WHERE pharmacy_code = 'PHM-BLR-001' LIMIT 1);

-- Add pharmacy_id columns (run once if not added by Hibernate)
ALTER TABLE users ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE medicines ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE batches ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE inventory_movements ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS order_source VARCHAR(20) DEFAULT 'POS';
ALTER TABLE udhar_records ADD COLUMN IF NOT EXISTS pharmacy_id BIGINT NULL;

-- Backfill legacy records
UPDATE users SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL AND role <> 'SUPER_ADMIN';
UPDATE medicines SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;
UPDATE batches SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;
UPDATE inventory_movements SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;
UPDATE suppliers SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;
UPDATE purchase_orders SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;
UPDATE invoices SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;
UPDATE udhar_records SET pharmacy_id = @default_pharmacy_id WHERE pharmacy_id IS NULL;

-- Composite unique constraints per pharmacy (drop old global unique indexes manually if present)
-- ALTER TABLE medicines DROP INDEX UK_...;
-- ALTER TABLE medicines ADD CONSTRAINT uk_medicine_pharmacy_barcode UNIQUE (pharmacy_id, barcode);
-- ALTER TABLE suppliers ADD CONSTRAINT uk_supplier_pharmacy_gstin UNIQUE (pharmacy_id, gstin);
-- ALTER TABLE invoices ADD CONSTRAINT uk_invoice_pharmacy_number UNIQUE (pharmacy_id, invoice_number);
-- ALTER TABLE purchase_orders ADD CONSTRAINT uk_po_pharmacy_number UNIQUE (pharmacy_id, po_number);
