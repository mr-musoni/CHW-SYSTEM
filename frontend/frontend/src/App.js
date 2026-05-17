import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { LanguageProvider } from './context/LanguageContext';
import { NotificationProvider } from './context/NotificationContext';

// ============ PAGES ============
import Login from './pages/Login';
import Register from './pages/Register';
import PasswordReset from './pages/PasswordReset';
import ChwDashboard from './pages/ChwDashboard';
import HealthCenterDashboard from './pages/HealthCenterDashboard';
import AdminDashboard from './pages/AdminDashboard';
import CreateReferral from './pages/CreateReferral';
import ReferralDetails from './pages/ReferralDetails';
import RecordOutcome from './pages/RecordOutcome';
import OutcomesPage from './pages/OutcomesPage';
import AdminReferrals from './pages/AdminReferrals';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import PatientProfile from './pages/PatientProfile';
import PatientProfileEnhanced from './pages/PatientProfileEnhanced';
import MyProfile from './pages/MyProfile';
import SettingsPage from './pages/SettingsPage';
import Messages from './pages/Messages';
import SetReminders from './pages/SetReminders';

// ============ COMPONENTS ============
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './components/MainLayout';

function App() {
  const { restoreSession } = useAuthStore();

  useEffect(() => {
    restoreSession();
  }, []);

  return (
    <NotificationProvider>
      <LanguageProvider>  {/* ✅ WRAP ENTIRE APP HERE */}
        <Router>
        <Routes>
          {/* ============ PUBLIC ROUTES ============ */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/password-reset" element={<PasswordReset />} />

          {/* ============ CHW ROUTES ============ */}
          <Route 
            path="/chw/dashboard" 
            element={
              <ProtectedRoute requiredRoles={['chw']}>
                <MainLayout>
                  <ChwDashboard />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/chw/create-referral" 
            element={
              <ProtectedRoute requiredRoles={['chw']}>
                <MainLayout>
                  <CreateReferral />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/chw/referral/:referralId" 
            element={
              <ProtectedRoute requiredRoles={['chw', 'health_worker', 'admin']}>
                <MainLayout>
                  <ReferralDetails />
                </MainLayout>
              </ProtectedRoute>
            } 
          />

          {/* ============ HEALTH CENTER ROUTES ============ */}
          <Route 
            path="/health-center/dashboard" 
            element={
              <ProtectedRoute requiredRoles={['health_worker']}>
                <MainLayout>
                  <HealthCenterDashboard />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/health-center/outcome/:referralId" 
            element={
              <ProtectedRoute requiredRoles={['health_worker']}>
                <MainLayout>
                  <RecordOutcome />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/health-center/outcomes" 
            element={
              <ProtectedRoute requiredRoles={['health_worker']}>
                <MainLayout>
                  <OutcomesPage />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/health-center/set-reminders/:patientId" 
            element={
              <ProtectedRoute requiredRoles={['health_worker']}>
                <MainLayout>
                  <SetReminders />
                </MainLayout>
              </ProtectedRoute>
            } 
          />

          {/* ============ ADMIN ROUTES ============ */}
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <MainLayout>
                  <AdminDashboard />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/referrals" 
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <MainLayout>
                  <AdminReferrals />
                </MainLayout>
              </ProtectedRoute>
            } 
          />

          {/* ============ ANALYTICS ROUTES ============ */}
          <Route 
            path="/analytics" 
            element={
              <ProtectedRoute requiredRoles={['admin', 'health_worker']}>
                <MainLayout>
                  <AnalyticsDashboard />
                </MainLayout>
              </ProtectedRoute>
            } 
          />

          {/* ============ PATIENT ROUTES ============ */}
          <Route 
            path="/patient/:patientId" 
            element={
              <ProtectedRoute requiredRoles={['admin', 'health_worker', 'chw']}>
                <MainLayout>
                  <PatientProfileEnhanced />
                </MainLayout>
              </ProtectedRoute>
            } 
          />

          {/* ============ PROFILE & SETTINGS ROUTES ============ */}
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute requiredRoles={['chw', 'health_worker', 'admin']}>
                <MainLayout>
                  <MyProfile />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <ProtectedRoute requiredRoles={['chw', 'health_worker', 'admin']}>
                <MainLayout>
                  <SettingsPage />
                </MainLayout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/messages" 
            element={
              <ProtectedRoute requiredRoles={['chw', 'health_worker', 'admin']}>
                <MainLayout>
                  <Messages />
                </MainLayout>
              </ProtectedRoute>
            } 
          />

          {/* ============ CATCH ALL ============ */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </LanguageProvider>
    </NotificationProvider>
  );
}

export default App;