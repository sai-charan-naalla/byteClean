import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { PendingApprovalView } from './PendingApprovalView';
import { RejectedApprovalView } from './RejectedApprovalView';
import { Loader2, ShieldCheck } from 'lucide-react';
import { ByteCleanMark } from './ByteCleanLogo';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { user, profile, role, loading } = useAuth();
  const location = useLocation();

  // 1. While Firebase Auth is determining user session or loading profile, render municipal splash loader
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="mb-4">
          <ByteCleanMark sizeClassName="w-16 h-16" />
        </div>
        <div className="flex items-center gap-2 text-emerald-800 font-bold text-base mb-1">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
          <span>Synchronizing ByteClean Session</span>
        </div>
        <p className="text-xs text-gray-500 max-w-xs">
          Verifying municipal role permissions and secure cloud tokens...
        </p>
      </div>
    );
  }

  // 2. If unauthenticated, redirect to /login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Handle pending admin approval state
  if (role === 'pending_admin' || profile?.accountStatus === 'pending') {
    return <PendingApprovalView />;
  }

  // 4. Handle rejected admin state
  if (role === 'rejected_admin' || profile?.accountStatus === 'rejected') {
    return <RejectedApprovalView />;
  }

  // 5. If restricted to specific roles, ensure user has permission
  if (allowedRoles && role && !allowedRoles.includes(role)) {
    if (role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (role === 'staff') {
      return <Navigate to="/staff/dashboard" replace />;
    }
    return <Navigate to="/citizen/dashboard" replace />;
  }

  return <>{children}</>;
};
