import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import Welcome from '../pages/Welcome';
import Login from '../pages/Login';
import PatientDashboard from '../pages/PatientDashboard';
import MedicalInfoForm from '../pages/MedicalInfoForm';
import QRScreen from '../pages/QRScreen';
import DoctorDashboard from '../pages/DoctorDashboard';
import ParamedicScanner from '../pages/ParamedicScanner';
import AccessResult from '../pages/AccessResult';
import Profile from '../pages/Profile';
import NotFound from '../pages/NotFound';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Welcome / Role Selection */}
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

      {/* 2. Login */}
      <Route
        path="/login"
        element={
          <AppLayout>
            <Login />
          </AppLayout>
        }
      />

      {/* 3. Patient Journey */}
      <Route
        path="/patient-dashboard"
        element={
          <AppLayout>
            <PatientDashboard />
          </AppLayout>
        }
      />
      <Route
        path="/medical-info"
        element={
          <AppLayout>
            <MedicalInfoForm />
          </AppLayout>
        }
      />
      <Route
        path="/qr-code"
        element={
          <AppLayout>
            <QRScreen />
          </AppLayout>
        }
      />

      {/* 4. Doctor Journey */}
      <Route
        path="/doctor-dashboard"
        element={
          <AppLayout>
            <DoctorDashboard />
          </AppLayout>
        }
      />

      {/* 5. Scanner & Responder Journeys */}
      <Route
        path="/paramedic-scan"
        element={
          <AppLayout>
            <ParamedicScanner />
          </AppLayout>
        }
      />
      <Route
        path="/scan"
        element={
          <AppLayout>
            <ParamedicScanner />
          </AppLayout>
        }
      />
      <Route
        path="/access-result"
        element={
          <AppLayout>
            <AccessResult />
          </AppLayout>
        }
      />

      {/* 6. Profile & Settings */}
      <Route
        path="/profile"
        element={
          <AppLayout>
            <Profile />
          </AppLayout>
        }
      />

      {/* 7. 404 Not Found */}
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
