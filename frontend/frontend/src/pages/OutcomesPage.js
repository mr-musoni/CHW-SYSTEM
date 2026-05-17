import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { referralService, outcomeService } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { FiSearch, FiFilter } from 'react-icons/fi';
import '../styles/OutcomesPage.css';

function OutcomesPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [outcomes, setOutcomes] = useState([]);
  const [filteredOutcomes, setFilteredOutcomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Get ALL outcomes from all referrals
      const response = await outcomeService.getAllOutcomes();
      console.log('All outcomes:', response.data);
      setOutcomes(response.data.outcomes || []);

    } catch (err) {
      setError('Failed to load outcomes: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Filter outcomes based on search and outcome filter
    let filtered = outcomes.filter(outcome => {
      const matchesSearch = 
        outcome.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        outcome.referral_number.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesOutcome = 
        outcomeFilter === 'all' || 
        (outcome.outcome === outcomeFilter);

      return matchesSearch && matchesOutcome;
    });

    setFilteredOutcomes(filtered);
  }, [searchTerm, outcomeFilter, outcomes]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading outcomes...</p>
      </div>
    );
  }

  return (
    <div className="outcomes-page">
      <div className="page-header">
        <h1>📊 Patient Outcomes</h1>
        <p className="subtitle">View all recorded treatment outcomes</p>
      </div>

      {error && <div className="error-message">⚠️ {error}</div>}

      {/* SEARCH & FILTERS */}
      <div className="search-section">
        <div className="search-input">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search by patient name or referral number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-buttons">
          <button
            className={`filter-btn ${outcomeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setOutcomeFilter('all')}
          >
            All ({outcomes.length})
          </button>
          <button
            className={`filter-btn ${outcomeFilter === 'recovered' ? 'active' : ''}`}
            onClick={() => setOutcomeFilter('recovered')}
          >
            ✅ Recovered
          </button>
          <button
            className={`filter-btn ${outcomeFilter === 'improved' ? 'active' : ''}`}
            onClick={() => setOutcomeFilter('improved')}
          >
            📈 Improved
          </button>
          <button
            className={`filter-btn ${outcomeFilter === 'stable' ? 'active' : ''}`}
            onClick={() => setOutcomeFilter('stable')}
          >
            ⏸️ Stable
          </button>
          <button
            className={`filter-btn ${outcomeFilter === 'referred_elsewhere' ? 'active' : ''}`}
            onClick={() => setOutcomeFilter('referred_elsewhere')}
          >
            🔄 Referred
          </button>
        </div>
      </div>

      {/* OUTCOMES LIST */}
      {filteredOutcomes.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">📭</p>
          <h3>No outcomes found</h3>
          <p>{searchTerm ? 'Try a different search' : 'No outcomes recorded yet'}</p>
        </div>
      ) : (
        <div className="outcomes-grid">
          {filteredOutcomes.map(outcome => (
            <div
              key={outcome.outcome_id}
              className="outcome-card"
              onClick={() => navigate(`/chw/referral/${outcome.referral_id}`)}
            >
              {/* CARD HEADER */}
              <div className="card-header">
                <div className="patient-info">
                  <h3>{outcome.patient_name}</h3>
                  <p className="ref-number">{outcome.referral_number}</p>
                </div>
                <span className={`outcome-badge outcome-${outcome.outcome}`}>
                  {outcome.outcome === 'recovered' && '✅'}
                  {outcome.outcome === 'improved' && '📈'}
                  {outcome.outcome === 'stable' && '⏸️'}
                  {outcome.outcome === 'referred_elsewhere' && '🔄'}
                  {outcome.outcome === 'deceased' && '⚫'}
                </span>
              </div>

              {/* PATIENT DETAILS */}
              <div className="card-body">
                <div className="detail-row">
                  <span className="label">Age:</span>
                  <span className="value">{outcome.patient_age}y</span>
                </div>
                <div className="detail-row">
                  <span className="label">Facility:</span>
                  <span className="value">{outcome.facility_name} ({outcome.facility_district})</span>
                </div>
                <div className="detail-row">
                  <span className="label">Diagnosis:</span>
                  <span className="value">{outcome.diagnosis}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Outcome:</span>
                  <span className="value outcome-text">{outcome.outcome}</span>
                </div>
                {outcome.follow_up && (
                  <div className="detail-row">
                    <span className="label">Follow-up:</span>
                    <span className="value">{outcome.follow_up}</span>
                  </div>
                )}
              </div>

              {/* FOOTER */}
              <div className="card-footer">
                <p className="date">Recorded: {new Date(outcome.recorded_at).toLocaleDateString()}</p>
                <button className="view-btn">View Details →</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default OutcomesPage;