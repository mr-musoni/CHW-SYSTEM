// 📧 EMAIL REMINDER SCHEDULER SERVICE
// File: backend/src/services/emailReminderService.js
// Handles automated email reminders for appointments, vaccinations, medications

const nodemailer = require('nodemailer');
const cron = require('node-cron');

// Email configuration
const emailConfig = {
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
};

const transporter = nodemailer.createTransport(emailConfig);

// ============ EMAIL TEMPLATES ============

const emailTemplates = {
  // APPOINTMENT REMINDER
  appointmentReminder: (patient, appointment, facilityName, hoursUntil) => ({
    subject: `📅 Appointment Reminder - ${facilityName}`,
    html: `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; border-radius: 10px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #667eea; margin: 0;">📅 Appointment Reminder</h1>
            <p style="color: #666; font-size: 14px; margin-top: 10px;">Your upcoming appointment at ${facilityName}</p>
          </div>

          <!-- Content -->
          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #667eea;">
            <p style="margin: 0 0 15px 0; color: #333; font-size: 16px;">
              Hello <strong>${patient.name}</strong>,
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              This is a friendly reminder that you have an appointment scheduled soon.
            </p>

            <!-- Appointment Details -->
            <div style="background: white; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 8px 0; color: #333;"><strong>Facility:</strong> ${facilityName}</p>
              <p style="margin: 8px 0; color: #333;"><strong>Date:</strong> ${appointment.appointment_date}</p>
              ${appointment.appointment_time ? `<p style="margin: 8px 0; color: #333;"><strong>Time:</strong> ${appointment.appointment_time}</p>` : ''}
              <p style="margin: 8px 0; color: #667eea; font-weight: bold;">⏱️ In approximately ${hoursUntil} hours</p>
            </div>

            <!-- Important Message -->
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0; color: #333; font-size: 14px;">
                ⚠️ <strong>Important:</strong> Please arrive 15 minutes early and bring any necessary documents or medical records.
              </p>
            </div>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/health-center/appointments" 
                 style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                View My Appointments
              </a>
            </div>

            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              If you need to reschedule, please contact the facility immediately.
            </p>
          </div>

          <!-- Footer -->
          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
            <p style="margin: 8px 0 0 0;">Ministry of Health</p>
          </div>
        </div>
      </div>
    `
  }),

  // VACCINATION REMINDER
  vaccinationReminder: (patient, vaccine, dueDate) => ({
    subject: `💉 Vaccination Reminder - ${vaccine.vaccine_name}`,
    html: `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px; border-radius: 10px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #10b981; margin: 0;">💉 Vaccination Reminder</h1>
            <p style="color: #666; font-size: 14px; margin-top: 10px;">Time for your ${vaccine.vaccine_name} vaccination</p>
          </div>

          <!-- Content -->
          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #10b981;">
            <p style="margin: 0 0 15px 0; color: #333; font-size: 16px;">
              Hello <strong>${patient.name}</strong>,
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              It's time to schedule or complete your vaccination. Regular vaccinations are essential for maintaining good health.
            </p>

            <!-- Vaccination Details -->
            <div style="background: white; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 8px 0; color: #333;"><strong>Vaccine:</strong> ${vaccine.vaccine_name}</p>
              <p style="margin: 8px 0; color: #333;"><strong>Due Date:</strong> ${dueDate}</p>
              ${vaccine.description ? `<p style="margin: 8px 0; color: #666; font-size: 14px;"><strong>Details:</strong> ${vaccine.description}</p>` : ''}
            </div>

            <!-- Health Benefits -->
            <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0 0 10px 0; color: #333; font-weight: bold;">✅ Benefits of Vaccination:</p>
              <ul style="margin: 10px 0 0 20px; padding: 0; color: #666; font-size: 14px;">
                <li style="margin: 5px 0;">Protects you and your community</li>
                <li style="margin: 5px 0;">Prevents serious diseases</li>
                <li style="margin: 5px 0;">Safe and effective</li>
              </ul>
            </div>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/health-center/appointments" 
                 style="background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Schedule Vaccination
              </a>
            </div>

            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              Contact your nearest health center to schedule your appointment.
            </p>
          </div>

          <!-- Footer -->
          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
            <p style="margin: 8px 0 0 0;">Ministry of Health</p>
          </div>
        </div>
      </div>
    `
  }),

  // MEDICATION REMINDER
  medicationReminder: (patient, medication, instructions) => ({
    subject: `💊 Medication Reminder - ${medication.medication_name}`,
    html: `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px; border-radius: 10px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #f59e0b; margin: 0;">💊 Medication Reminder</h1>
            <p style="color: #666; font-size: 14px; margin-top: 10px;">Time to take your medication</p>
          </div>

          <!-- Content -->
          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #f59e0b;">
            <p style="margin: 0 0 15px 0; color: #333; font-size: 16px;">
              Hello <strong>${patient.name}</strong>,
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              This is your scheduled reminder to take your medication.
            </p>

            <!-- Medication Details -->
            <div style="background: white; padding: 15px; border-radius: 4px; margin: 20px 0; border: 2px solid #f59e0b;">
              <p style="margin: 8px 0; color: #333; font-size: 16px;"><strong>🔴 ${medication.medication_name}</strong></p>
              <p style="margin: 8px 0; color: #333;"><strong>Dosage:</strong> ${medication.dosage || 'As prescribed'}</p>
              ${instructions ? `<p style="margin: 8px 0; color: #333;"><strong>Instructions:</strong> ${instructions}</p>` : ''}
            </div>

            <!-- Important Tips -->
            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0 0 10px 0; color: #333; font-weight: bold;">📌 Medication Tips:</p>
              <ul style="margin: 10px 0 0 20px; padding: 0; color: #333; font-size: 14px;">
                <li style="margin: 5px 0;">Take exactly as prescribed by your doctor</li>
                <li style="margin: 5px 0;">Store medications in a cool, dry place</li>
                <li style="margin: 5px 0;">Set a daily alarm to remember</li>
                <li style="margin: 5px 0;">Do not skip doses unless advised by your doctor</li>
              </ul>
            </div>

            <!-- Contact Doctor -->
            <div style="background: #f3e8ff; border-left: 4px solid #a78bfa; padding: 15px; border-radius: 4px; margin: 20px 0;">
              <p style="margin: 0; color: #333; font-size: 14px;">
                ❓ <strong>Questions?</strong> Contact your health center if you experience any side effects or have concerns.
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
            <p style="margin: 8px 0 0 0;">Ministry of Health</p>
          </div>
        </div>
      </div>
    `
  }),

  // GENERAL HEALTH REMINDER
  healthReminder: (patient, reminderType, details) => ({
    subject: `🏥 Health Reminder from HealthLink`,
    html: `
      <div style="font-family: Arial, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; border-radius: 10px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px;">
          
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #667eea; margin: 0;">🏥 Health Reminder</h1>
          </div>

          <!-- Content -->
          <div style="background: #f9f9f9; padding: 20px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #667eea;">
            <p style="margin: 0 0 15px 0; color: #333; font-size: 16px;">
              Hello <strong>${patient.name}</strong>,
            </p>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
              ${details}
            </p>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/health-center/dashboard" 
                 style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Go to Dashboard
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="border-top: 1px solid #e0e0e0; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
            <p style="margin: 0;">HealthLink - Rwanda Health Referral System</p>
            <p style="margin: 8px 0 0 0;">Ministry of Health</p>
          </div>
        </div>
      </div>
    `
  })
};

// ============ SEND EMAIL FUNCTION ============

const sendEmail = async (to, subject, html) => {
  try {
    const mailOptions = {
      from: `HealthLink <${emailConfig.auth.user}>`,
      to: to,
      subject: subject,
      html: html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.response);
    return { success: true, info };
  } catch (error) {
    console.error('Email sending error:', error);
    return { success: false, error: error.message };
  }
};

// ============ SEND APPOINTMENT REMINDER ============

const sendAppointmentReminder = async (patient, appointment, facilityName) => {
  try {
    const now = new Date();
    const appointmentDate = new Date(appointment.appointment_date);
    const hoursUntil = Math.round((appointmentDate - now) / (1000 * 60 * 60));

    const emailContent = emailTemplates.appointmentReminder(
      patient,
      appointment,
      facilityName,
      hoursUntil
    );

    return await sendEmail(patient.email, emailContent.subject, emailContent.html);
  } catch (error) {
    console.error('Error sending appointment reminder:', error);
    return { success: false, error: error.message };
  }
};

// ============ SEND VACCINATION REMINDER ============

const sendVaccinationReminder = async (patient, vaccine, dueDate) => {
  try {
    const emailContent = emailTemplates.vaccinationReminder(patient, vaccine, dueDate);
    return await sendEmail(patient.email, emailContent.subject, emailContent.html);
  } catch (error) {
    console.error('Error sending vaccination reminder:', error);
    return { success: false, error: error.message };
  }
};

// ============ SEND MEDICATION REMINDER ============

const sendMedicationReminder = async (patient, medication, instructions) => {
  try {
    const emailContent = emailTemplates.medicationReminder(patient, medication, instructions);
    return await sendEmail(patient.email, emailContent.subject, emailContent.html);
  } catch (error) {
    console.error('Error sending medication reminder:', error);
    return { success: false, error: error.message };
  }
};

// ============ AUTOMATED SCHEDULER ============

const startReminderScheduler = (db) => {
  console.log('🚀 Starting automated reminder scheduler...');

  // Run every hour to check for reminders
  cron.schedule('0 * * * *', async () => {
    console.log('⏰ Checking for pending reminders...');

    try {
      // Check for appointments needing reminders
      const appointmentsQuery = `
        SELECT 
          a.*, 
          p.name as patient_name, 
          p.email,
          f.name as facility_name
        FROM appointments a
        JOIN patients p ON a.patient_id = p.patient_id
        JOIN facilities f ON a.facility_id = f.facility_id
        WHERE a.reminder_sent = false
        AND a.appointment_date <= NOW() + INTERVAL '24 hours'
        AND a.appointment_date > NOW()
      `;

      const appointments = await db.query(appointmentsQuery);

      for (const appointment of appointments.rows) {
        const result = await sendAppointmentReminder(appointment, appointment, appointment.facility_name);

        if (result.success) {
          // Update reminder as sent
          await db.query(
            'UPDATE appointments SET reminder_sent = true, reminder_sent_at = NOW() WHERE appointment_id = $1',
            [appointment.appointment_id]
          );
          console.log(`✅ Sent appointment reminder to ${appointment.patient_name}`);
        }
      }

    } catch (error) {
      console.error('Error in reminder scheduler:', error);
    }
  });

  // Run vaccination reminder check daily at 8 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('💉 Checking for vaccination reminders...');

    try {
      const vaccinationsQuery = `
        SELECT 
          v.*,
          p.name as patient_name,
          p.email
        FROM vaccinations v
        JOIN patients p ON v.patient_id = p.patient_id
        WHERE v.next_dose_date <= CURRENT_DATE + INTERVAL '7 days'
        AND v.next_dose_date >= CURRENT_DATE
        AND v.reminder_sent = false
      `;

      const vaccinations = await db.query(vaccinationsQuery);

      for (const vaccination of vaccinations.rows) {
        const result = await sendVaccinationReminder(
          vaccination,
          { vaccine_name: vaccination.vaccine_name, description: vaccination.description },
          vaccination.next_dose_date
        );

        if (result.success) {
          await db.query(
            'UPDATE vaccinations SET reminder_sent = true, reminder_sent_at = NOW() WHERE vaccination_id = $1',
            [vaccination.vaccination_id]
          );
          console.log(`✅ Sent vaccination reminder to ${vaccination.patient_name}`);
        }
      }

    } catch (error) {
      console.error('Error in vaccination reminder scheduler:', error);
    }
  });

  console.log('✅ Reminder scheduler started successfully');
};

module.exports = {
  sendEmail,
  sendAppointmentReminder,
  sendVaccinationReminder,
  sendMedicationReminder,
  startReminderScheduler,
  emailTemplates
};