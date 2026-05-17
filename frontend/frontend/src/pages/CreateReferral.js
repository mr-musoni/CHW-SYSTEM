import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { referralService, facilityService, patientService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { FiMapPin, FiSearch } from 'react-icons/fi';
import '../styles/CreateReferral.css';

function CreateReferral() {
  const [step, setStep] = useState(1);
  
  const [allFacilities, setAllFacilities] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [filteredFacilities, setFilteredFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    patientName: '',
    patientAge: '',
    patientGender: '',
    patientPhone: '',
    patientEmail: '',
    patientDistrict: '',
    patientAddress: '',
    facilityId: '',
    facilityName: '',
    facilityDistrict: '',
    urgency: 'MEDIUM',
    chiefComplaint: '',
    clinicalNotes: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Fetch districts and facilities on mount
  useEffect(() => {
    fetchData();
  }, []);

  // Filter facilities when district changes
  useEffect(() => {
    if (formData.patientDistrict) {
      console.log('Filtering for district:', formData.patientDistrict);
      const filtered = allFacilities.filter(
        f => f.district && f.district.toLowerCase() === formData.patientDistrict.toLowerCase()
      );
      console.log('Filtered facilities:', filtered);
      setFilteredFacilities(filtered);
      setSearchTerm('');
    } else {
      setFilteredFacilities([]);
    }
  }, [formData.patientDistrict, allFacilities]);

  // FIX: Use facilityService (axios instance with auth token) instead of raw fetch()
  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      console.log('Fetching facilities...');
      
      const response = await facilityService.getAllFacilities();
      const facilitiesList = response.data.facilities || [];
      
      console.log('Facilities count:', facilitiesList.length);
      setAllFacilities(facilitiesList);
      
      // Extract unique districts from facilities
      const uniqueDistricts = [
        ...new Set(
          facilitiesList
            .map(f => f.district)
            .filter(d => d && d.trim() !== '')
        )
      ].sort();
      
      console.log('Unique districts:', uniqueDistricts);
      setDistricts(uniqueDistricts);
      
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load health centers. ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    console.log(`Changed ${name} to ${value}`);
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleContinueToLocation = (e) => {
    e.preventDefault();
    
    if (!formData.patientName.trim()) {
      setError('Patient name is required');
      return;
    }
    if (!formData.patientAge) {
      setError('Patient age is required');
      return;
    }
    if (!formData.patientGender) {
      setError('Patient gender is required');
      return;
    }

    setError('');
    setStep(2);
  };

  const handleContinueToFacility = (e) => {
    e.preventDefault();
    
    if (!formData.patientDistrict) {
      setError('Please select a district');
      return;
    }
    if (!formData.patientAddress.trim()) {
      setError('Please enter patient address/location');
      return;
    }

    setError('');
    setStep(3);
  };

  const handleSelectFacility = (facility) => {
    console.log('Selected facility:', facility);
    
    setFormData(prev => ({
      ...prev,
      facilityId: facility.facility_id,
      facilityName: facility.name,
      facilityDistrict: facility.district
    }));
    
    setStep(4);
  };

  // FIX: Create patient record first, then create referral using the returned patient_id
  // Previously this used hardcoded patient_id=1 which would fail or refer wrong patient
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (!formData.chiefComplaint.trim()) {
        setError('Chief complaint is required');
        setSubmitting(false);
        return;
      }

      if (!formData.facilityId) {
        setError('Please select a facility');
        setSubmitting(false);
        return;
      }

      // STEP 1: Create patient record first
      console.log('Creating patient record...');
      let patientId;
      try {
        const patientResponse = await patientService.createPatient(
          formData.patientName,
          parseInt(formData.patientAge),
          formData.patientGender,
          formData.patientPhone || null,
          `${formData.patientAddress}, ${formData.patientDistrict}`,
          formData.patientEmail || null
        );
        patientId = patientResponse.data.patient?.patient_id || patientResponse.data.patient_id;
        console.log('Patient created with ID:', patientId);
      } catch (patientErr) {
        console.error('Error creating patient:', patientErr);
        setError('Failed to register patient: ' + (patientErr.response?.data?.message || patientErr.message));
        setSubmitting(false);
        return;
      }

      if (!patientId) {
        setError('Failed to get patient ID after creation');
        setSubmitting(false);
        return;
      }

      // STEP 2: Create the referral with the real patient_id
      console.log('Creating referral with patient_id:', patientId);
      const response = await referralService.createReferral(
        patientId,
        formData.facilityId,
        formData.urgency,
        formData.chiefComplaint,
        `Patient Location: ${formData.patientAddress}, ${formData.patientDistrict}\n\nClinical Notes: ${formData.clinicalNotes}`
      );

      if (response.data.success) {
        setSuccess(`✅ Referral created successfully!\n\nPatient: ${formData.patientName}\nFacility: ${formData.facilityName}`);
        
        setTimeout(() => {
          navigate('/chw/dashboard');
        }, 2000);
      }
    } catch (err) {
      console.error('Error:', err);
      setError(err.response?.data?.message || 'Failed to create referral');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading health centers...</p>
      </div>
    );
  }

  return (
    <div className="create-referral-page">
      <button 
        onClick={() => navigate('/chw/dashboard')}
        className="btn btn-back"
      >
        ← Back to Dashboard
      </button>

      <div className="create-referral-container">
        <h1>➕ Create New Referral</h1>
        <p className="intro-text">Complete all steps to find the right facility</p>

        {/* PROGRESS INDICATOR */}
        <div className="progress-bar">
          <div className={`progress-step ${step >= 1 ? 'active' : ''}`}>
            <span className="step-number">1</span>
            <span className="step-label">Patient</span>
          </div>
          <div className="progress-line"></div>
          <div className={`progress-step ${step >= 2 ? 'active' : ''}`}>
            <span className="step-number">2</span>
            <span className="step-label">Location</span>
          </div>
          <div className="progress-line"></div>
          <div className={`progress-step ${step >= 3 ? 'active' : ''}`}>
            <span className="step-number">3</span>
            <span className="step-label">Facility</span>
          </div>
          <div className="progress-line"></div>
          <div className={`progress-step ${step >= 4 ? 'active' : ''}`}>
            <span className="step-number">4</span>
            <span className="step-label">Details</span>
          </div>
        </div>

        {error && (
          <div className="error-message">
            ⚠️ {error}
            <button 
              onClick={() => setError('')}
              style={{ marginLeft: '10px', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}
        
        {success && (
          <div className="success-message">
            ✓ {success}
          </div>
        )}

        {/* ============ STEP 1: PATIENT INFO ============ */}
        {step === 1 && (
          <form onSubmit={handleContinueToLocation} className="step-section">
            <h2>Step 1: Patient Information</h2>
            <p className="step-subtitle">Enter basic patient details</p>

            <div className="form-group">
              <label>Patient Name: *</label>
              <input
                type="text"
                name="patientName"
                value={formData.patientName}
                onChange={handleInputChange}
                placeholder="Full name of patient"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Age (years): *</label>
                <input
                  type="number"
                  name="patientAge"
                  value={formData.patientAge}
                  onChange={handleInputChange}
                  placeholder="Age"
                  min="0"
                  max="120"
                  required
                />
              </div>

              <div className="form-group">
                <label>Gender: *</label>
                <select
                  name="patientGender"
                  value={formData.patientGender}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select gender</option>
                  <option value="M">Male (M)</option>
                  <option value="F">Female (F)</option>
                  <option value="O">Other</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Phone Number (optional):</label>
              <input
                type="tel"
                name="patientPhone"
                value={formData.patientPhone}
                onChange={handleInputChange}
                placeholder="0789123456"
              />
            </div>

            <div className="form-group">
              <label>Patient Email (optional):</label>
              <input
                type="email"
                name="patientEmail"
                value={formData.patientEmail}
                onChange={handleInputChange}
                placeholder="patient@example.com"
              />
              <small>📧 This email will receive appointment and health reminders</small>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-success btn-large">
                Continue →
              </button>
            </div>
          </form>
        )}

        {/* ============ STEP 2: PATIENT LOCATION ============ */}
        {step === 2 && (
          <form onSubmit={handleContinueToFacility} className="step-section">
            <h2>Step 2: Patient Location</h2>
            <p className="step-subtitle">Where is the patient located?</p>

            <div className="location-info">
              <p><strong>Patient:</strong> {formData.patientName}</p>
              <p><strong>Age:</strong> {formData.patientAge} years old</p>
            </div>

            {/* DISTRICT DROPDOWN */}
            <div className="form-group">
              <label>District/Area: *</label>
              <div className="input-with-icon">
                <FiMapPin className="input-icon" />
                <select
                  name="patientDistrict"
                  value={formData.patientDistrict}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">-- Select District --</option>
                  {districts.length === 0 ? (
                    <option disabled>No districts available</option>
                  ) : (
                    districts.map((district, idx) => (
                      <option key={idx} value={district}>
                        {district}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <small className="form-hint">
                Found {districts.length} districts in system
              </small>
            </div>

            {/* ADDRESS */}
            <div className="form-group">
              <label>Specific Address/Location: *</label>
              <textarea
                name="patientAddress"
                value={formData.patientAddress}
                onChange={handleInputChange}
                placeholder="e.g., Near market in Muhanga, House number 45"
                rows="3"
                required
              />
              <small className="form-hint">This helps health workers locate the patient</small>
            </div>

            <div className="form-actions">
              <button 
                type="button"
                onClick={() => setStep(1)}
                className="btn btn-secondary"
              >
                ← Back
              </button>
              <button type="submit" className="btn btn-success btn-large">
                Show Facilities →
              </button>
            </div>
          </form>
        )}

        {/* ============ STEP 3: SELECT FACILITY ============ */}
        {step === 3 && (
          <section className="step-section">
            <h2>Step 3: Select Health Facility</h2>
            <p className="step-subtitle">
              Facilities in {formData.patientDistrict} district
            </p>

            <div className="location-info">
              <p><strong>Location:</strong> {formData.patientAddress}, {formData.patientDistrict}</p>
            </div>

            {/* SEARCH */}
            <div className="search-facilities">
              <div className="search-input">
                <FiSearch className="search-icon" />
                <input
                  type="text"
                  placeholder="Search facility name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <small className="form-hint">
                Found {filteredFacilities.length} health center(s) in {formData.patientDistrict}
              </small>
            </div>

            {/* FACILITIES LIST */}
            {filteredFacilities.length === 0 ? (
              <div className="error-message">
                ⚠️ No facilities found in {formData.patientDistrict}. Please check district name.
              </div>
            ) : (
              <div className="facility-grid-detailed">
                {filteredFacilities
                  .filter(f => 
                    searchTerm === '' || 
                    f.name.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map(facility => (
                    <div
                      key={facility.facility_id}
                      className="facility-card-detailed"
                      onClick={() => handleSelectFacility(facility)}
                    >
                      <div className="facility-header">
                        <h3>🏥 {facility.name}</h3>
                        <span className="facility-type">{facility.type || 'health_center'}</span>
                      </div>
                      
                      <div className="facility-details">
                        {facility.phone && (
                          <p>
                            <strong>Phone:</strong> {facility.phone}
                          </p>
                        )}
                        {facility.address && (
                          <p>
                            <strong>Address:</strong> {facility.address}
                          </p>
                        )}
                      </div>
                      
                      <button type="button" className="btn btn-primary btn-block">
                        Select
                      </button>
                    </div>
                  ))}
              </div>
            )}

            <button 
              onClick={() => setStep(2)}
              className="btn btn-secondary"
              style={{ marginTop: '20px' }}
            >
              ← Back
            </button>
          </section>
        )}

        {/* ============ STEP 4: REFERRAL DETAILS ============ */}
        {step === 4 && (
          <form onSubmit={handleSubmit} className="step-section">
            <h2>Step 4: Referral Details</h2>

            <div className="summary-box">
              <div className="summary-item">
                <h4>📋 Patient</h4>
                <p>{formData.patientName}, {formData.patientAge} years old</p>
                <p className="summary-secondary">{formData.patientAddress}</p>
              </div>

              <div className="summary-item">
                <h4>🏥 Facility</h4>
                <p>{formData.facilityName}</p>
                <p className="summary-secondary">{formData.patientDistrict}</p>
              </div>
            </div>

            <div className="form-group">
              <label>Urgency Level: *</label>
              <div className="urgency-buttons">
                {['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY'].map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, urgency: level }))}
                    className={`urgency-btn urgency-${level.toLowerCase()} ${formData.urgency === level ? 'active' : ''}`}
                  >
                    <span className="urgency-icon">
                      {level === 'LOW' && '🟢'}
                      {level === 'MEDIUM' && '🟡'}
                      {level === 'HIGH' && '🔴'}
                      {level === 'EMERGENCY' && '⚫'}
                    </span>
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Chief Complaint: *</label>
              <textarea
                name="chiefComplaint"
                value={formData.chiefComplaint}
                onChange={handleInputChange}
                placeholder="e.g., High fever and severe headache"
                rows="3"
                required
              />
            </div>

            <div className="form-group">
              <label>Clinical Findings:</label>
              <textarea
                name="clinicalNotes"
                value={formData.clinicalNotes}
                onChange={handleInputChange}
                placeholder="e.g., Temperature 39°C, BP 140/90"
                rows="4"
              />
            </div>

            <div className="form-actions">
              <button 
                type="button"
                onClick={() => setStep(3)}
                className="btn btn-secondary"
              >
                ← Back
              </button>
              <button 
                type="submit"
                disabled={submitting}
                className="btn btn-success btn-large"
              >
                {submitting ? '⏳ Creating...' : '✓ Create Referral'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default CreateReferral;