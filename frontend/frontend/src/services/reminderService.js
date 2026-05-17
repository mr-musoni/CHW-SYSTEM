// File: src/services/reminderService.js
// API calls for reminders

import api from './api';

const reminderService = {
  // Get all reminders for a patient
  getReminders: (patientId) => {
    return api.get(`/reminders/${patientId}`);
  },

  // Create appointment reminder
  createAppointmentReminder: (patientId, data) => {
    return api.post('/reminders/appointment', {
      patient_id: patientId,
      ...data
    });
  },

  // Create medication reminder
  createMedicationReminder: (patientId, data) => {
    return api.post('/reminders/medication', {
      patient_id: patientId,
      ...data
    });
  },

  // Create vaccination reminder
  createVaccinationReminder: (patientId, data) => {
    return api.post('/reminders/vaccination', {
      patient_id: patientId,
      ...data
    });
  },

  // Delete appointment reminder
  deleteAppointmentReminder: (reminderId) => {
    return api.delete(`/reminders/appointment/${reminderId}`);
  },

  // Delete medication reminder
  deleteMedicationReminder: (reminderId) => {
    return api.delete(`/reminders/medication/${reminderId}`);
  },

  // Delete vaccination reminder
  deleteVaccinationReminder: (reminderId) => {
    return api.delete(`/reminders/vaccination/${reminderId}`);
  }
};

export default reminderService;