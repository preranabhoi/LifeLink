import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import Welcome from '../pages/Welcome';
import Login from '../pages/Login';
import PatientDashboard from '../pages/PatientDashboard';
import MedicalInfoForm from '../pages/MedicalInfoForm';
import QRScreen from '../pages/QRScreen';
import DoctorDashboard from '../pages/DoctorDashboard';
import ParamedicScanner from '../pages/ParamedicScanner';
import AccessResult from '../pages/AccessResult';
import EmergencyAccessPage from '../pages/EmergencyAccessPage';
import AdminDoctorReview from '../pages/AdminDoctorReview';
import Profile from '../pages/Profile';
import AuditTrailScreen from '../pages/AuditTrailScreen';
import PrivacySecurity from '../pages/PrivacySecurity';
import NotFound from '../pages/NotFound';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Public Welcome & Portal Selection */}
      <Route
        path="/"
        element={
          <AppLayout>
            <Welcome />
          </AppLayout>
        }
      />
      <Route
        path="/welcome"
        element={
          <AppLayout>
            <Welcome />
          </AppLayout>
        }
      />

      {/* 2. Public Login */}
      <Route
        path="/login"
        element={
          <AppLayout>
            <Login />
          </AppLayout>
        }
      />

      {/* 3. Protected Patient Portal Routes (Requirement 14) */}
      <Route
        path="/patient-dashboard"
        element={
          <ProtectedRoute allowedRoles={['patient', 'admin']}>
            <AppLayout>
              <PatientDashboard />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/medical-info"
        element={
          <ProtectedRoute allowedRoles={['patient', 'admin']}>
            <AppLayout>
              <MedicalInfoForm />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/qr-code"
        element={
          <ProtectedRoute allowedRoles={['patient', 'admin']}>
            <AppLayout>
              <QRScreen />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* 4. Protected Doctor Portal Routes (Requirement 14) */}
      <Route
        path="/doctor-dashboard"
        element={
          <ProtectedRoute allowedRoles={['doctor', 'admin']}>
            <AppLayout>
              <DoctorDashboard />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* 5. Protected Emergency Scanner & Responder Routes (Requirement 14) */}
      <Route
        path="/paramedic-scan"
        element={
          <ProtectedRoute allowedRoles={['paramedic', 'doctor', 'admin']}>
            <AppLayout>
              <ParamedicScanner />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/scan"
        element={
          <ProtectedRoute allowedRoles={['paramedic', 'doctor', 'admin']}>
            <AppLayout>
              <ParamedicScanner />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/access-result"
        element={
          <ProtectedRoute allowedRoles={['doctor', 'paramedic', 'admin']}>
            <AppLayout>
              <AccessResult />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/emergency/:token"
        element={
          <AppLayout>
            <EmergencyAccessPage />
          </AppLayout>
        }
      />

      {/* 6. Protected Admin Doctor Review Portal (Requirement 3 & 14) */}
      <Route
        path="/admin/doctor-review"
        element={
          <ProtectedRoute allowedRoles={['admin', 'doctor']}>
            <AppLayout>
              <AdminDoctorReview />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/review"
        element={
          <ProtectedRoute allowedRoles={['admin', 'doctor']}>
            <AppLayout>
              <AdminDoctorReview />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* 7. Protected User Profile & Settings */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Profile />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* 8. Audit Trail & Privacy Information */}
      <Route
        path="/audit-trail"
        element={
          <ProtectedRoute>
            <AppLayout>
              <AuditTrailScreen />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/privacy"
        element={
          <AppLayout>
            <PrivacySecurity />
          </AppLayout>
        }
      />

      {/* 9. 404 Not Found Fallback */}
      <Route
        path="*"
        element={
          <AppLayout>
            <NotFound />
          </AppLayout>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
