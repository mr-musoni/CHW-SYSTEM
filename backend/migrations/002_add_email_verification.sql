-- Migration: Add email verification columns to users table
-- This adds support for email verification during registration

ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE;

-- Create index for verification lookups
CREATE INDEX IF NOT EXISTS idx_users_verification_code ON users(verification_code);
