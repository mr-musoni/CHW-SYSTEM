import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { FiArrowLeft, FiBarChart2, FiTrendingUp, FiUsers, FiActivity } from 'react-icons/fi';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import '../styles/AnalyticsDashboard.css';

function AnalyticsDashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalReferrals: 0,
    treatedReferrals: 0,
    pendingReferrals: 0,
    totalChws: 0,
    totalHealthCenters: 0
  });

  const [referralTrends, setReferralTrends] = useState([]);
  const [referralsByStatus, setReferralsByStatus] = useState([]);
  const [referralsByUrgency, setReferralsByUrgency] = useState([]);
  const [performanceData, setPerformanceData] = useState([]);
  const [chwPerformance, setChwPerformance] = useState([]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');

      // Fetch all referrals
      const refResponse = await fetch('http://localhost:5000/api/admin/referrals', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const refData = await refResponse.json();
      const allReferrals = refData.referrals || [];

      // Calculate basic stats
      const treated = allReferrals.filter(r => r.status === 'treated').length;
      const pending = allReferrals.filter(r => r.status === 'sent' || r.status === 'acknowledged').length;

      setStats({
        totalReferrals: allReferrals.length,
        treatedReferrals: treated,
        pendingReferrals: pending
      });

      // Process referral trends (by date)
      const trendMap = {};
      allReferrals.forEach(ref => {
        const date = new Date(ref.created_at).toLocaleDateString();
        trendMap[date] = (trendMap[date] || 0) + 1;
      });

      const trends = Object.entries(trendMap)
        .sort(([dateA], [dateB]) => new Date(dateA) - new Date(dateB))
        .slice(-7) // Last 7 days
        .map(([date, count]) => ({ date, referrals: count }));

      setReferralTrends(trends);

      // Process referrals by status
      const statusCounts = {
        sent: allReferrals.filter(r => r.status === 'sent').length,
        acknowledged: allReferrals.filter(r => r.status === 'acknowledged').length,
        at_facility: allReferrals.filter(r => r.status === 'at_facility').length,
        treated: allReferrals.filter(r => r.status === 'treated').length
      };

      const statusData = [
        { name: 'Sent', value: statusCounts.sent, color: '#3b82f6' },
        { name: 'Acknowledged', value: statusCounts.acknowledged, color: '#f59e0b' },
        { name: 'At Facility', value: statusCounts.at_facility, color: '#8b5cf6' },
        { name: 'Treated', value: statusCounts.treated, color: '#10b981' }
      ].filter(item => item.value > 0);

      setReferralsByStatus(statusData);

      // Process referrals by urgency
      const urgencyCounts = {
        LOW: allReferrals.filter(r => r.urgency === 'LOW').length,
        MEDIUM: allReferrals.filter(r => r.urgency === 'MEDIUM').length,
        HIGH: allReferrals.filter(r => r.urgency === 'HIGH').length,
        EMERGENCY: allReferrals.filter(r => r.urgency === 'EMERGENCY').length
      };

      const urgencyData = [
        { name: 'Low', value: urgencyCounts.LOW, color: '#10b981' },
        { name: 'Medium', value: urgencyCounts.MEDIUM, color: '#f59e0b' },
        { name: 'High', value: urgencyCounts.HIGH, color: '#ef4444' },
        { name: 'Emergency', value: urgencyCounts.EMERGENCY, color: '#7c3aed' }
      ].filter(item => item.value > 0);

      setReferralsByUrgency(urgencyData);

      // Performance by facility
      const facilityMap = {};
      allReferrals.forEach(ref => {
        if (!facilityMap[ref.facility_name]) {
          facilityMap[ref.facility_name] = { sent: 0, treated: 0 };
        }
        facilityMap[ref.facility_name].sent += 1;
        if (ref.status === 'treated') {
          facilityMap[ref.facility_name].treated += 1;
        }
      });

      const performanceArray = Object.entries(facilityMap)
        .map(([name, data]) => ({
          facility: name.substring(0, 15), // Truncate long names
          referrals: data.sent,
          completed: data.treated,
          successRate: Math.round((data.treated / data.sent) * 100)
        }))
        .sort((a, b) => b.referrals - a.referrals)
        .slice(0, 8); // Top 8 facilities

      setPerformanceData(performanceArray);

      // Performance by CHW
      const chwMap = {};
      allReferrals.forEach(ref => {
        if (!chwMap[ref.chw_name]) {
          chwMap[ref.chw_name] = { sent: 0, treated: 0 };
        }
        chwMap[ref.chw_name].sent += 1;
        if (ref.status === 'treated') {
          chwMap[ref.chw_name].treated += 1;
        }
      });

      const chwArray = Object.entries(chwMap)
        .map(([name, data]) => ({
          chw: name.substring(0, 15), // Truncate long names
          referrals: data.sent,
          completed: data.treated,
          successRate: Math.round((data.treated / data.sent) * 100)
        }))
        .sort((a, b) => b.referrals - a.referrals)
        .slice(0, 8); // Top 8 CHWs

      setChwPerformance(chwArray);

    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, color }) => (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={24} />
      </div>
      <div className="stat-info">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <button 
        onClick={() => navigate(-1)}
        className="btn-back"
      >
        <FiArrowLeft /> Back
      </button>

      <div className="analytics-container">
        <div className="page-header">
          <h1>📊 System Analytics</h1>
          <p className="subtitle">Real-time insights and performance metrics</p>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        {/* KEY METRICS */}
        <div className="metrics-grid">
          <StatCard 
            icon={FiActivity}
            label="Total Referrals"
            value={stats.totalReferrals}
            color="metric-primary"
          />
          <StatCard 
            icon={FiTrendingUp}
            label="Completed"
            value={stats.treatedReferrals}
            color="metric-success"
          />
          <StatCard 
            icon={FiBarChart2}
            label="Pending"
            value={stats.pendingReferrals}
            color="metric-warning"
          />
          <StatCard 
            icon={FiUsers}
            label="CHWs Active"
            value={stats.totalChws}
            color="metric-info"
          />
          <StatCard 
            icon={FiUsers}
            label="Health Centers"
            value={stats.totalHealthCenters}
            color="metric-secondary"
          />
          <StatCard 
            icon={FiBarChart2}
            label="Success Rate"
            value={stats.totalReferrals > 0 ? Math.round((stats.treatedReferrals / stats.totalReferrals) * 100) + '%' : '0%'}
            color="metric-success"
          />
        </div>

        {/* CHARTS ROW 1 */}
        <div className="charts-row">
          {/* REFERRAL TRENDS */}
          <div className="chart-card full-width">
            <h2>📈 Referral Trends (Last 7 Days)</h2>
            {referralTrends.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={referralTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="date" stroke="#666" />
                  <YAxis stroke="#666" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="referrals" 
                    stroke="#667eea" 
                    strokeWidth={3}
                    dot={{ fill: '#667eea', r: 5 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>

        {/* CHARTS ROW 2 */}
        <div className="charts-row">
          {/* STATUS DISTRIBUTION */}
          <div className="chart-card">
            <h2>📋 By Status</h2>
            {referralsByStatus.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={referralsByStatus}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {referralsByStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>

          {/* URGENCY DISTRIBUTION */}
          <div className="chart-card">
            <h2>🚨 By Urgency Level</h2>
            {referralsByUrgency.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={referralsByUrgency}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {referralsByUrgency.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>

        {/* PERFORMANCE CHARTS */}
        <div className="charts-row">
          {/* HEALTH CENTER PERFORMANCE */}
          <div className="chart-card full-width">
            <h2>🏥 Health Center Performance</h2>
            {performanceData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="facility" stroke="#666" angle={-45} textAnchor="end" height={80} />
                  <YAxis stroke="#666" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar dataKey="referrals" fill="#667eea" name="Referrals Received" />
                  <Bar dataKey="completed" fill="#10b981" name="Completed" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>

        {/* CHW PERFORMANCE */}
        <div className="charts-row">
          <div className="chart-card full-width">
            <h2>👨‍⚕️ CHW Performance</h2>
            {chwPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chwPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="chw" stroke="#666" angle={-45} textAnchor="end" height={80} />
                  <YAxis stroke="#666" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px' }}
                  />
                  <Legend />
                  <Bar dataKey="referrals" fill="#667eea" name="Referrals Created" />
                  <Bar dataKey="completed" fill="#10b981" name="With Outcomes" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>

        {/* TABLES */}
        <div className="tables-row">
          {/* FACILITY RANKINGS */}
          <div className="table-card">
            <h3>🏥 Top Health Centers</h3>
            {performanceData.length > 0 ? (
              <table className="ranking-table">
                <thead>
                  <tr>
                    <th>Facility</th>
                    <th>Referrals</th>
                    <th>Completed</th>
                    <th>Success %</th>
                  </tr>
                </thead>
                <tbody>
                  {performanceData.map((item, idx) => (
                    <tr key={idx}>
                      <td className="rank-name">{item.facility}</td>
                      <td>{item.referrals}</td>
                      <td>{item.completed}</td>
                      <td>
                        <span className="success-rate">{item.successRate}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">No data</p>
            )}
          </div>

          {/* CHW RANKINGS */}
          <div className="table-card">
            <h3>👨‍⚕️ Top CHWs</h3>
            {chwPerformance.length > 0 ? (
              <table className="ranking-table">
                <thead>
                  <tr>
                    <th>CHW</th>
                    <th>Created</th>
                    <th>Outcomes</th>
                    <th>Success %</th>
                  </tr>
                </thead>
                <tbody>
                  {chwPerformance.map((item, idx) => (
                    <tr key={idx}>
                      <td className="rank-name">{item.chw}</td>
                      <td>{item.referrals}</td>
                      <td>{item.completed}</td>
                      <td>
                        <span className="success-rate">{item.successRate}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">No data</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnalyticsDashboard;