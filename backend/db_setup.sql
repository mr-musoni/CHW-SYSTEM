-- CHW Health Platform Database Schema
-- Run this script to initialize the database

-- Drop existing tables if they exist (for fresh start)
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS outcomes CASCADE;
DROP TABLE IF EXISTS referrals CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS chws CASCADE;
DROP TABLE IF EXISTS facilities CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'chw', -- 'chw', 'health_worker', 'admin'
  phone VARCHAR(20),
  verification_code VARCHAR(10),
  verification_expires TIMESTAMP,
  email_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create facilities table
CREATE TABLE facilities (
  facility_id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50), -- 'hospital', 'health_center', 'clinic'
  district VARCHAR(100),
  address TEXT,
  phone VARCHAR(20),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create password_resets table for password reset codes
CREATE TABLE password_resets (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  reset_code VARCHAR(10) NOT NULL,
  expiry TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create CHWs table
CREATE TABLE chws (
  chw_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id),
  name VARCHAR(255) NOT NULL,
  village VARCHAR(255),
  phone VARCHAR(20),
  facility_id INTEGER REFERENCES facilities(facility_id),
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create patients table
CREATE TABLE patients (
  patient_id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE,
  age INTEGER,
  gender VARCHAR(10),
  phone VARCHAR(20),
  village VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create referrals table
CREATE TABLE referrals (
  referral_id SERIAL PRIMARY KEY,
  referral_number VARCHAR(50) NOT NULL UNIQUE,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id),
  chw_id INTEGER REFERENCES chws(chw_id),
  facility_id INTEGER NOT NULL REFERENCES facilities(facility_id),
  urgency VARCHAR(50), -- 'LOW', 'MEDIUM', 'HIGH', 'EMERGENCY'
  chief_complaint TEXT,
  clinical_notes TEXT,
  status VARCHAR(50) DEFAULT 'sent', -- 'sent', 'acknowledged', 'at_facility', 'treated', 'closed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create outcomes table
CREATE TABLE outcomes (
  outcome_id SERIAL PRIMARY KEY,
  referral_id INTEGER NOT NULL REFERENCES referrals(referral_id),
  diagnosis TEXT,
  treatment TEXT,
  medications TEXT,
  outcome VARCHAR(100),
  follow_up_date DATE,
  follow_up DATE,
  recorded_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  recorded_at TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create appointments table
CREATE TABLE appointments (
  appointment_id SERIAL PRIMARY KEY,
  referral_id INTEGER NOT NULL REFERENCES referrals(referral_id),
  appointment_date DATE NOT NULL,
  appointment_time TIME,
  status VARCHAR(50) DEFAULT 'scheduled',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create messages table for inter-user communication
CREATE TABLE messages (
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

-- Create appointment reminders table
CREATE TABLE appointment_reminders (
  reminder_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create medication reminders table
CREATE TABLE medication_reminders (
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

-- Create vaccination reminders table
CREATE TABLE vaccination_reminders (
  reminder_id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
  vaccine_name VARCHAR(255) NOT NULL,
  next_dose_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_password_resets_email ON password_resets(email);
CREATE INDEX IF NOT EXISTS idx_referrals_chw ON referrals(chw_id);
CREATE INDEX IF NOT EXISTS idx_referrals_patient ON referrals(patient_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);
CREATE INDEX IF NOT EXISTS idx_appointments_referral ON appointments(referral_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_outcomes_referral ON outcomes(referral_id);
CREATE INDEX IF NOT EXISTS idx_chws_user ON chws(user_id);
CREATE INDEX IF NOT EXISTS idx_chws_facility ON chws(facility_id);
CREATE INDEX IF NOT EXISTS idx_users_verification_code ON users(verification_code);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_referral ON messages(referral_id);
CREATE INDEX IF NOT EXISTS idx_messages_read_status ON messages(is_read, created_at);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_patient ON appointment_reminders(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_date ON appointment_reminders(appointment_date);
CREATE INDEX IF NOT EXISTS idx_medication_reminders_patient ON medication_reminders(patient_id);
CREATE INDEX IF NOT EXISTS idx_medication_reminders_start_date ON medication_reminders(start_date);
CREATE INDEX IF NOT EXISTS idx_vaccination_reminders_patient ON vaccination_reminders(patient_id);
CREATE INDEX IF NOT EXISTS idx_vaccination_reminders_next_date ON vaccination_reminders(next_dose_date);

COMMIT;
