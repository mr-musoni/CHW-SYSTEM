import React, { useState, useEffect } from 'react';
import { FiTrendingUp, FiInfo } from 'react-icons/fi';

function HealthScoreCard({ score }) {
  const [trend, setTrend] = useState(null);

  useEffect(() => {
    // Simulate trend data - in real app, would fetch from backend
    const mockTrend = [45, 48, 50, 52, 55, 58];
    setTrend(mockTrend);
  }, []);

  const getScoreColor = (value) => {
    if (value >= 80) return '#32CD32'; // Green - Excellent
    if (value >= 60) return '#FFD700'; // Gold - Good
    if (value >= 40) return '#FFA500'; // Orange - Fair
    return '#FF6347'; // Red - Poor
  };

  const getScoreLabel = (value) => {
    if (value >= 80) return 'Excellent';
    if (value >= 60) return 'Good';
    if (value >= 40) return 'Fair';
    return 'Needs Improvement';
  };

  const getRecommendations = (score) => {
    const recs = [];
    
    if (score.components.vaccination < 80) {
      recs.push('📅 Update your vaccinations');
    }
    if (score.components.appointments < 80) {
      recs.push('🏥 Attend scheduled appointments');
    }
    if (score.components.medications < 80) {
      recs.push('💊 Take medications as prescribed');
    }
    if (score.components.referrals < 80) {
      recs.push('🔗 Follow up on pending referrals');
    }
    
    if (recs.length === 0) {
      recs.push('✅ Great job maintaining your health!');
    }
    
    return recs;
  };

  if (!score) {
    return (
      <div className="health-score-card loading">
        <div className="spinner"></div>
      </div>
    );
  }

  const recommendations = getRecommendations(score);
  const scoreColor = getScoreColor(score.overall);

  return (
    <div className="health-score-card">
      <div className="hsc-header">
        <h2>Health Score</h2>
        <FiInfo className="info-icon" />
      </div>

      {/* MAIN SCORE CIRCLE */}
      <div className="hsc-score-circle">
        <svg viewBox="0 0 200 200" width="200" height="200">
          {/* Background circle */}
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="#e0e0e0"
            strokeWidth="15"
          />
          {/* Progress circle */}
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke={scoreColor}
            strokeWidth="15"
            strokeDasharray={`${2 * Math.PI * 90 * (score.overall / 100)} ${2 * Math.PI * 90}`}
            strokeLinecap="round"
            style={{ transform: 'rotate(-90deg)', transformOrigin: '100px 100px' }}
          />
        </svg>
        <div className="hsc-score-text">
          <p className="hsc-score-number" style={{ color: scoreColor }}>
            {score.overall}
          </p>
          <p className="hsc-score-label">{getScoreLabel(score.overall)}</p>
        </div>
      </div>

      {/* COMPONENT BREAKDOWN */}
      <div className="hsc-components">
        <h3>Score Breakdown</h3>
        
        <div className="component-item">
          <div className="component-header">
            <span className="label">💉 Vaccinations</span>
            <span className="value">{score.components.vaccination}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ 
                width: `${score.components.vaccination}%`,
                backgroundColor: score.components.vaccination >= 80 ? '#32CD32' : '#FFA500'
              }}
            />
          </div>
        </div>

        <div className="component-item">
          <div className="component-header">
            <span className="label">📅 Appointments</span>
            <span className="value">{score.components.appointments}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ 
                width: `${score.components.appointments}%`,
                backgroundColor: score.components.appointments >= 80 ? '#32CD32' : '#FFA500'
              }}
            />
          </div>
        </div>

        <div className="component-item">
          <div className="component-header">
            <span className="label">💊 Medications</span>
            <span className="value">{score.components.medications}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ 
                width: `${score.components.medications}%`,
                backgroundColor: score.components.medications >= 80 ? '#32CD32' : '#FFA500'
              }}
            />
          </div>
        </div>

        <div className="component-item">
          <div className="component-header">
            <span className="label">🔗 Referrals</span>
            <span className="value">{score.components.referrals}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ 
                width: `${score.components.referrals}%`,
                backgroundColor: score.components.referrals >= 80 ? '#32CD32' : '#FFA500'
              }}
            />
          </div>
        </div>
      </div>

      {/* 6-MONTH TREND */}
      {trend && (
        <div className="hsc-trend">
          <h3>
            <FiTrendingUp className="icon" /> 6-Month Trend
          </h3>
          <div className="trend-chart">
            <svg viewBox="0 0 300 100" preserveAspectRatio="xMidYMid meet">
              {/* Grid lines */}
              {[0, 20, 40, 60, 80, 100].map((value, idx) => (
                <line
                  key={`grid-${idx}`}
                  x1="30"
                  y1={100 - value}
                  x2="300"
                  y2={100 - value}
                  stroke="#f0f0f0"
                  strokeWidth="1"
                />
              ))}

              {/* Line chart */}
              {trend.length > 0 && (
                <polyline
                  points={trend.map((val, i) => {
                    const x = 30 + (i / (trend.length - 1)) * 270;
                    const y = 100 - val;
                    return `${x},${y}`;
                  }).join(' ')}
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points */}
              {trend.map((val, i) => {
                const x = 30 + (i / (trend.length - 1)) * 270;
                const y = 100 - val;
                return (
                  <circle
                    key={`dot-${i}`}
                    cx={x}
                    cy={y}
                    r="3"
                    fill={scoreColor}
                  />
                );
              })}

              {/* Axis labels */}
              {['M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                <text
                  key={`label-${idx}`}
                  x={30 + (idx / 5) * 270}
                  y="95"
                  fontSize="10"
                  textAnchor="middle"
                  fill="#666"
                >
                  {day}
                </text>
              ))}
            </svg>
          </div>
          <p className="trend-info">
            Your health score has improved by {trend[trend.length - 1] - trend[0]} points over the last 6 months!
          </p>
        </div>
      )}

      {/* RECOMMENDATIONS */}
      <div className="hsc-recommendations">
        <h3>📋 Recommendations</h3>
        <ul>
          {recommendations.map((rec, idx) => (
            <li key={idx}>{rec}</li>
          ))}
        </ul>
      </div>

      {/* SHARE SCORE */}
      <div className="hsc-share">
        <button className="btn-share">
          📤 Share Health Score
        </button>
        <p className="share-info">
          Share your health score with your health worker to discuss your health status
        </p>
      </div>

      {/* INFO BOX */}
      <div className="hsc-info-box">
        <FiInfo className="icon" />
        <div>
          <h4>How is your Health Score calculated?</h4>
          <p>Your Health Score is based on 4 key factors:</p>
          <ul>
            <li><strong>Vaccinations (25%):</strong> Percentage of recommended vaccines completed</li>
            <li><strong>Appointments (25%):</strong> Rate of appointment attendance</li>
            <li><strong>Medications (25%):</strong> Adherence to prescribed medications</li>
            <li><strong>Referrals (25%):</strong> Follow-up on referred cases</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default HealthScoreCard;
