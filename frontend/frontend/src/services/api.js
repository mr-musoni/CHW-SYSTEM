import axios from 'axios';

// FIX: Correct backend URL
const API_BASE_URL = 'http://localhost:5000/api'; // ← CORRECT PORT (5000, not 3000)

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data);
    
    if (error.response?.status === 401) {
      // Token expired, redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    if (error.response?.status === 403) {
      console.error('Access Forbidden - Check your token and permissions');
    }
    
    return Promise.reject(error);
  }
);

// ============ AUTHENTICATION ============
export const authService = {
  login: (email, password) => 
    api.post('/auth/login', { email, password }),
  
  register: (email, password, name, role, phone) =>
    api.post('/auth/register', { email, password, name, role, phone }),
  
  // Email verification
  sendVerificationEmail: (email) =>
    api.post('/auth/send-verification', { email }),
  
  verifyEmail: (email, code) =>
    api.post('/auth/verify-email', { email, code }),
  
  resendVerificationCode: (email) =>
    api.post('/auth/resend-verification', { email })
};

// ============ PATIENTS ============
// FIX: Added patientService so CreateReferral can create a patient record first
// before submitting a referral (backend requires a valid patient_id)
export const patientService = {
  // Create a new patient record
  createPatient: (name, age, gender, phone, village) =>
    api.post('/patients', { name, age, gender, phone, village }),

  // Get patient by ID
  getPatient: (patientId) =>
    api.get(`/patients/${patientId}`),

  // Get all referrals for a patient
  getPatientReferrals: (patientId) =>
    api.get(`/patients/${patientId}/referrals`),

  // Search patients by name (optional, for future use)
  searchPatients: (query) =>
    api.get(`/patients/search?q=${encodeURIComponent(query)}`)
};

// ============ REFERRALS ============
export const referralService = {
  // Get referrals for a facility
  getIncomingReferrals: (facilityId) =>
    api.get(`/referrals/facility/${facilityId}`),
  
  // Get ALL referrals from all facilities
  getAllReferrals: () =>
    api.get('/referrals/all'),
  
  // Get single referral
  getReferral: (referralId) =>
    api.get(`/referrals/${referralId}`),
  
  // Update referral status
  updateReferralStatus: (referralId, status) =>
    api.put(`/referrals/${referralId}/status`, { status }),
  
  // Create referral (for CHW)
  // FIX: patientId must be a real DB patient_id, not hardcoded 1
  createReferral: (patientId, facilityId, urgency, chiefComplaint, clinicalNotes) =>
    api.post('/referrals', { 
      patient_id: patientId, 
      facility_id: facilityId, 
      urgency, 
      chief_complaint: chiefComplaint, 
      clinical_notes: clinicalNotes 
    }),
  
  // Get CHW's referrals
  getChwReferrals: () =>
    api.get('/referrals/chw'),
  
  // Get patient referrals
  getPatientReferrals: (patientId) =>
    api.get(`/referrals/patient/${patientId}`)
};

// ============ OUTCOMES ============
export const outcomeService = {
  // Record patient outcome
  recordOutcome: (referralId, diagnosis, treatment, medications, outcome, followUp, notes) =>
    api.post('/outcomes', {
      referral_id: referralId,
      diagnosis,
      treatment,
      medications,
      outcome,
      follow_up: followUp,
      notes
    }),
  
  // Get outcome for a referral
  getOutcome: (referralId) =>
    api.get(`/outcomes/${referralId}`),

  // Get ALL outcomes from all referrals
  getAllOutcomes: () =>
    api.get('/outcomes/all')
};

// ============ ANALYTICS ============
export const analyticsService = {
  // Get dashboard data
  getDashboard: (facilityId) =>
    api.get(`/analytics/dashboard/facility/${facilityId}`)
};

// ============ FACILITIES ============
// FIX: Added facilityService so components use the axios instance (with auth token)
// instead of raw fetch() calls — avoids token management duplication
export const facilityService = {
  // Get all facilities
  getAllFacilities: () =>
    api.get('/facilities'),

  // Get facilities by district
  getFacilitiesByDistrict: (district) =>
    api.get(`/facilities/by-district/${encodeURIComponent(district)}`),

  // Get list of districts
  getDistricts: () =>
    api.get('/facilities/districts/list'),

  // Get single facility
  getFacility: (facilityId) =>
    api.get(`/facilities/${facilityId}`)
};

// ============ MESSAGES ============
export const messagesService = {
  getAllUsers: () => api.get('/messages/users/list'),
  getMessages: () => api.get('/messages'),
  getUnreadCount: () => api.get('/messages/unread-count'),
  sendMessage: (recipientId, subject, content, referralId) =>
    api.post('/messages', { recipient_id: recipientId, subject, content, referral_id: referralId }),
  markAsRead: (messageId) => api.put(`/messages/${messageId}/read`),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`)
};

export default api;