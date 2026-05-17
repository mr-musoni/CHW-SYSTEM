-- Add email verification columns to existing users table
-- Run this if you have an existing database with users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE;

-- Create index for faster verification lookups
CREATE INDEX IF NOT EXISTS idx_users_verification_code ON users(verification_code);

-- Verify columns were added
SELECT column_name, data_type FROM information_schema.columns WHERE table_name='users' ORDER BY column_name;
