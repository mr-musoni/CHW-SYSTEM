const db = require('./database');
const path = require('path');
const fs = require('fs');

async function initializeDatabase() {
  try {
    console.log('🔍 Checking database schema...');

    // Check if tables exist
    const tablesCheck = await db.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'users'
    `);

    const tablesExist = parseInt(tablesCheck.rows[0].count) > 0;

    if (tablesExist) {
      console.log('✅ Database schema already initialized');
      return true;
    }

    console.log('⚠️ Database schema not found. Initializing...');

    // Read and execute schema
    const schemaPath = path.join(__dirname, '..', 'db_setup.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Split and execute each statement
    const statements = schema.split(';').filter(s => s.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await db.query(statement);
        } catch (err) {
          console.error('Error executing statement:', err.message);
          // Continue executing other statements
        }
      }
    }

    console.log('✅ Database schema initialized successfully');

    // Verify tables exist
    const verifyCheck = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);

    console.log('✅ Created tables:', verifyCheck.rows.map(r => r.table_name).join(', '));

    // Ensure verification columns exist
    await ensureVerificationColumns();

    // Run migrations
    await runMigrations();

    return true;

  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
    console.error('You may need to manually run the db_setup.sql file');
    console.error('Command: psql -U postgres -h localhost -d chw_health_db -f backend/db_setup.sql');
    
    // Still try to ensure columns and run migrations even if schema init failed
    try {
      await ensureVerificationColumns();
      await runMigrations();
    } catch (migError) {
      console.error('⚠️ Column/Migration error:', migError.message);
    }
    
    return false;
  }
}

// Ensure verification columns exist in users table
async function ensureVerificationColumns() {
  try {
    console.log('🔍 Checking for verification columns...');
    
    // Check if verification_code column exists
    const checkResult = await db.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='verification_code'
    `);
    
    if (checkResult.rows.length === 0) {
      console.log('➕ Adding verification columns to users table...');
      
      // Add verification columns
      await db.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10)');
      await db.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP');
      await db.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE');
      
      // Create index
      await db.query(`
        CREATE INDEX IF NOT EXISTS idx_users_verification_code ON users(verification_code)
      `);
      
      console.log('✅ Verification columns created successfully');
    } else {
      console.log('✅ Verification columns already exist');
    }
  } catch (error) {
    console.error('⚠️ Error adding verification columns:', error.message);
    // Don't fail initialization if this fails
  }
}

// Run all migration files
async function runMigrations() {
  try {
    console.log('🔄 Running database migrations...');

    const migrationsPath = path.join(__dirname, '..', '..', 'migrations');
    
    if (!fs.existsSync(migrationsPath)) {
      console.log('⚠️ No migrations folder found');
      return;
    }

    const migrationFiles = fs.readdirSync(migrationsPath)
      .filter(f => f.endsWith('.sql'))
      .sort();

    if (migrationFiles.length === 0) {
      console.log('⚠️ No migration files found');
      return;
    }

    for (const file of migrationFiles) {
      try {
        const migrationPath = path.join(migrationsPath, file);
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        const statements = migrationSQL.split(';').filter(s => s.trim());
        
        for (const statement of statements) {
          if (statement.trim()) {
            await db.query(statement);
          }
        }
        
        console.log(`✅ Migration executed: ${file}`);
      } catch (err) {
        console.error(`⚠️ Migration error in ${file}:`, err.message);
        // Continue with other migrations
      }
    }

    console.log('✅ All migrations completed');
  } catch (error) {
    console.error('❌ Migration runner error:', error.message);
  }
}

module.exports = { initializeDatabase };
