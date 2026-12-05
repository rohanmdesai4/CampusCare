import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { LoadingSpinner } from './Logo';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9]">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }

  if (!user) {
    if (allowedRoles.length === 1 && allowedRoles[0] === 'admin') {
      return <Navigate to="/admin/login" replace />;
    }
    if (allowedRoles.length === 1 && allowedRoles[0] === 'staff') {
      return <Navigate to="/staff/login" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'staff'
          ? '/staff'
          : '/student';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
