-- ============================================================================
-- COMPREHENSIVE DATABASE FIX
-- Fixes all missing tables and columns identified in CHW Health Platform
-- Run this AFTER db_setup.sql
-- ============================================================================

-- ============================================================================
-- 1. FIX OUTCOMES TABLE - Add missing columns
-- ============================================================================
ALTER TABLE outcomes ADD COLUMN IF NOT EXISTS medications TEXT;
ALTER TABLE outcomes ADD COLUMN IF NOT EXISTS recorded_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL;
ALTER TABLE outcomes ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMP;
ALTER TABLE outcomes ADD COLUMN IF NOT EXISTS follow_up DATE;

-- ============================================================================
-- 2. FIX PATIENTS TABLE - Add missing email column
-- ============================================================================
ALTER TABLE patients ADD COLUMN IF NOT EXISTS email VARCHAR(255) UNIQUE;

-- ============================================================================
-- 3. CREATE APPOINTMENT REMINDERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS appointment_reminders (
  reminder_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointment_reminders_patient ON appointment_reminders(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_date ON appointment_reminders(appointment_date);

-- ============================================================================
-- 4. CREATE MEDICATION REMINDERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS medication_reminders (
  reminder_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  medication_name VARCHAR(255) NOT NULL,
  dosage VARCHAR(100),
  frequency VARCHAR(50),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reminder_times TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_medication_reminders_patient ON medication_reminders(patient_id);
CREATE INDEX IF NOT EXISTS idx_medication_reminders_start_date ON medication_reminders(start_date);

-- ============================================================================
-- 5. CREATE VACCINATION REMINDERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS vaccination_reminders (
  reminder_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  vaccine_name VARCHAR(255) NOT NULL,
  next_dose_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vaccination_reminders_patient ON vaccination_reminders(patient_id);
CREATE INDEX IF NOT EXISTS idx_vaccination_reminders_next_date ON vaccination_reminders(next_dose_date);

-- ============================================================================
-- 6. CREATE MESSAGES TABLE (if not already created)
-- ============================================================================
CREATE TABLE IF NOT EXISTS messages (
  message_id SERIAL PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  receiver_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  referral_id INTEGER REFERENCES referrals(referral_id) ON DELETE CASCADE,
  subject VARCHAR(255),
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_referral ON messages(referral_id);
CREATE INDEX IF NOT EXISTS idx_messages_read_status ON messages(is_read, created_at);

-- ============================================================================
-- 7. VERIFY USERS TABLE HAS VERIFICATION COLUMNS
-- ============================================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE;

-- ============================================================================
-- 8. ADD CONSTRAINTS AND INDEXES FOR REFERRALS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_referrals_chw ON referrals(chw_id);
CREATE INDEX IF NOT EXISTS idx_referrals_patient ON referrals(patient_id);
CREATE INDEX IF NOT EXISTS idx_referrals_facility ON referrals(facility_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);
CREATE INDEX IF NOT EXISTS idx_referrals_urgency ON referrals(urgency);

-- ============================================================================
-- 9. ADD CONSTRAINTS AND INDEXES FOR OUTCOMES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_outcomes_referral ON outcomes(referral_id);
CREATE INDEX IF NOT EXISTS idx_outcomes_recorded_by ON outcomes(recorded_by);
CREATE INDEX IF NOT EXISTS idx_outcomes_created_at ON outcomes(created_at);

-- ============================================================================
-- 10. ADD INDEXES FOR APPOINTMENTS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_appointments_referral ON appointments(referral_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);

-- ============================================================================
-- VERIFICATION QUERIES - Run these to confirm all tables exist
-- ============================================================================

-- List all created tables
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- Verify appointment_reminders columns
\d appointment_reminders

-- Verify medication_reminders columns
\d medication_reminders

-- Verify vaccination_reminders columns
\d vaccination_reminders

-- Verify messages columns
\d messages

-- Verify outcomes updated columns
\d outcomes

-- Verify patients has email column
\d patients

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
-- If all commands executed without errors, the database is now properly configured!
-- You can now start the server with: npm start
