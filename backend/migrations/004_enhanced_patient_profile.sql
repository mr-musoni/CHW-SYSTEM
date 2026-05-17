-- Migration: Enhanced Patient Profile Schema
-- This migration adds support for comprehensive patient profile features
-- Run this after the initial db_setup.sql

-- ============================================================================
-- ALTER medication_reminders TABLE
-- ============================================================================

ALTER TABLE medication_reminders ADD COLUMN IF NOT EXISTS medication_id SERIAL UNIQUE;
ALTER TABLE medication_reminders ADD COLUMN IF NOT EXISTS prescribed_by VARCHAR(255);
ALTER TABLE medication_reminders ADD COLUMN IF NOT EXISTS side_effects TEXT;
ALTER TABLE medication_reminders ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE medication_reminders ADD COLUMN IF NOT EXISTS prescription_file_url VARCHAR(255);

-- ============================================================================
-- ALTER vaccination_reminders TABLE
-- ============================================================================

ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS vaccine_id SERIAL UNIQUE;
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS dose_number INTEGER DEFAULT 1;
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS total_doses INTEGER DEFAULT 1;
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS vaccine_code VARCHAR(50);
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS vaccine_type VARCHAR(100);
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS completed BOOLEAN DEFAULT FALSE;
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS completed_date DATE;
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS batch_number VARCHAR(50);
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS precautions TEXT;
ALTER TABLE vaccination_reminders ADD COLUMN IF NOT EXISTS certificate_file_url VARCHAR(255);

-- ============================================================================
-- ALTER appointments TABLE
-- ============================================================================

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS patient_id INTEGER REFERENCES patients(patient_id);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS facility_id INTEGER REFERENCES facilities(facility_id);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS health_worker_id INTEGER REFERENCES users(user_id);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS appointment_type VARCHAR(100) DEFAULT 'Check-up';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS google_maps_url VARCHAR(255);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS health_worker_phone VARCHAR(20);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS facility_name VARCHAR(255);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS health_worker_name VARCHAR(255);

-- ============================================================================
-- CREATE patient_health_history TABLE (optional for future use)
-- ============================================================================

CREATE TABLE IF NOT EXISTS patient_health_history (
  history_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  event_type VARCHAR(50), -- 'diagnosis', 'hospitalization', 'surgery', 'lab_result'
  description TEXT,
  date_of_event DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- CREATE vital_signs TABLE (optional for future use)
-- ============================================================================

CREATE TABLE IF NOT EXISTS vital_signs (
  vital_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  blood_pressure VARCHAR(20),
  temperature DECIMAL(5, 2),
  heart_rate INTEGER,
  respiratory_rate INTEGER,
  oxygen_saturation DECIMAL(5, 2),
  weight DECIMAL(6, 2),
  height DECIMAL(6, 2),
  recorded_by INTEGER REFERENCES users(user_id),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- CREATE emergency_contacts TABLE (optional for future use)
-- ============================================================================

CREATE TABLE IF NOT EXISTS emergency_contacts (
  contact_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  contact_name VARCHAR(255) NOT NULL,
  relationship VARCHAR(100),
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(255),
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- CREATE care_assignments TABLE (optional for future use)
-- ============================================================================

CREATE TABLE IF NOT EXISTS care_assignments (
  assignment_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  chw_id INTEGER REFERENCES chws(chw_id),
  health_worker_id INTEGER REFERENCES users(user_id),
  assignment_type VARCHAR(50), -- 'primary_chw', 'primary_health_worker', 'specialist'
  start_date DATE NOT NULL,
  end_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- ADD INDEXES FOR NEW COLUMNS
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_patient_health_history_patient ON patient_health_history(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_health_history_date ON patient_health_history(date_of_event);
CREATE INDEX IF NOT EXISTS idx_vital_signs_patient ON vital_signs(patient_id);
CREATE INDEX IF NOT EXISTS idx_vital_signs_recorded_at ON vital_signs(recorded_at);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_patient ON emergency_contacts(patient_id);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_primary ON emergency_contacts(patient_id, is_primary);
CREATE INDEX IF NOT EXISTS idx_care_assignments_patient ON care_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_care_assignments_dates ON care_assignments(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);

COMMIT;
