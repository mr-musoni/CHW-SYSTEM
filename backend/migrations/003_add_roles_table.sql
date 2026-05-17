-- Migration: Add roles table for dynamic role management
-- This migration creates a roles table to store available user roles in the system
-- It also adds a foreign key constraint to the users table

-- Create roles table if it doesn't exist
CREATE TABLE IF NOT EXISTS roles (
  role_id SERIAL PRIMARY KEY,
  role_name VARCHAR(50) NOT NULL UNIQUE,
  display_label VARCHAR(100) NOT NULL,
  description TEXT,
  can_register BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert available roles (only if table is empty)
INSERT INTO roles (role_name, display_label, description, can_register)
SELECT * FROM (
  VALUES
    ('chw', '👨‍⚕️ Health Post Worker', 'Community Health Worker at health post level', TRUE),
    ('health_worker', '🏥 Health Center Worker', 'Health Worker at health center facility', TRUE),
    ('admin', '🛡️ Administrator', 'System Administrator - manages users and system', FALSE)
) AS v(role_name, display_label, description, can_register)
WHERE NOT EXISTS (SELECT 1 FROM roles);

-- Add foreign key constraint to users table if it doesn't exist
-- (This step requires checking if the constraint doesn't exist first)
ALTER TABLE users
ADD CONSTRAINT fk_users_role 
FOREIGN KEY (role) REFERENCES roles(role_name);
