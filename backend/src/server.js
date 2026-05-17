const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { initializeDatabase } = require('./config/dbInit');
const db = require('./config/database');
const emailVerificationRoutes = require('./routes/emailVerification');
const { startReminderScheduler } = require('./services/emailReminderService');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Import all routes
const authRoutes = require('./routes/auth');
const referralRoutes = require('./routes/referrals');
const facilitiesRoutes = require('./routes/facilities');
const patientsRoutes = require('./routes/patients');
const analyticsRoutes = require('./routes/analytics');
const outcomesRoutes = require('./routes/outcomes');
const adminRoutes = require('./routes/admin');
const appointmentsRoutes = require('./routes/appointments');
const messagesRoutes = require('./routes/messages');
const remindersRoutes = require('./routes/reminders');

// Register routes
app.use('/api/auth', authRoutes);
app.use('/api/auth', emailVerificationRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/facilities', facilitiesRoutes);
app.use('/api/patients', patientsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/outcomes', outcomesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/reminders', remindersRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'Server is running' 
  });
});

// Diagnostic endpoint - check database tables
app.get('/api/admin/diagnostic', async (req, res) => {
  try {
    const result = await require('./config/database').query(`
      SELECT 
        table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);

    res.json({
      success: true,
      tables: result.rows.map(r => r.table_name)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database check failed',
      error: error.message
    });
  }
});

// Catch-all for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found: ' + req.originalUrl
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 5000;

// Initialize database and start server
(async () => {
  try {
    await initializeDatabase();
    
    // Start email reminder scheduler
    startReminderScheduler(db);
    
    app.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`✓ Routes registered:`);
      console.log(`  - POST /api/auth/login`);
      console.log(`  - POST /api/auth/register`);
      console.log(`  - POST /api/auth/forgot-password`);
      console.log(`  - POST /api/auth/reset-password`);
      console.log(`  - PUT /api/auth/:userId`);
      console.log(`  - POST /api/patients`);
      console.log(`  - GET /api/facilities`);
      console.log(`  - GET /api/referrals/chw`);
      console.log(`  - GET /api/analytics/dashboard/facility/:id`);
      console.log(`  - GET /api/health`);
      console.log(`  - GET /api/admin/diagnostic (for debugging)`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
})();

module.exports = app;