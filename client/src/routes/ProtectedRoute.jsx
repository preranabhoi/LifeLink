import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/layout/AppLayout';

/**
 * Route guard component protecting private routes based on authentication & roles
 */
export const ProtectedRoute = ({
  children,
  allowedRoles = [],
  redirectTo = '/login',
}) => {
  const { isAuthenticated, currentRole, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <AppLayout>
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-4 border-lifelink-200 border-t-lifelink-600 animate-spin" />
        </div>
      </AppLayout>
    );
  }

  // If user is not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // If route is restricted to specific roles and user does not have permission
  if (allowedRoles.length > 0 && !allowedRoles.includes(currentRole)) {
    // Redirect to user's appropriate portal
    const fallbackPath =
      currentRole === 'doctor'
        ? '/doctor-dashboard'
        : currentRole === 'paramedic'
        ? '/paramedic-scan'
        : '/patient-dashboard';

    return <Navigate to={fallbackPath} replace />;
  }

  return children;
};

export default ProtectedRoute;
