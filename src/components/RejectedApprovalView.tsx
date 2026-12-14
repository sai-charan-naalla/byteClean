import React, { useState, useEffect } from 'react';
import { ShieldX, LogOut, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUserAdminRequest } from '../services/adminRequestService';
import { AdminRegistrationRequest } from '../types';

export const RejectedApprovalView: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const [requestDetails, setRequestDetails] = useState<AdminRegistrationRequest | null>(null);

  useEffect(() => {
    if (user?.uid) {
      getUserAdminRequest(user.uid).then((req) => {
        if (req) setRequestDetails(req);
      });
    }
  }, [user?.uid]);

  const handleSignOut = async () => {
    try {
      await logout();
    } catch (err) {
      console.warn('Sign out error:', err);
    }
  };

  const reason = profile?.rejectionReason || requestDetails?.rejectionReason || 'Application credentials did not meet authorization standards.';

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800 border border-rose-500/30 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
            <ShieldX className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Request Not Approved</h1>
            <p className="text-xs text-rose-400 font-medium">Municipal Admin Access Declined</p>
          </div>
        </div>

        <div className="space-y-3 mb-6 text-sm text-slate-300 leading-relaxed">
          <p>
            Your registration request for Administrator access was reviewed and was not authorized.
          </p>
        </div>

        <div className="bg-rose-950/30 border border-rose-500/20 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-rose-300 mb-1">Reason Provided by Administrator:</p>
              <p className="text-xs text-rose-200/90 leading-relaxed italic">
                "{reason}"
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-700/60 mb-6 space-y-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Account</span>
            <span className="text-slate-200 font-medium">{profile?.name || user?.displayName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Email</span>
            <span className="text-slate-200 font-mono">{profile?.email || user?.email}</span>
          </div>
          {requestDetails?.reviewedByName && (
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Reviewed By</span>
              <span className="text-slate-300">{requestDetails.reviewedByName}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full py-3 px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>

        <p className="text-center text-[11px] text-slate-500 mt-6">
          If you believe this was an error, please contact your municipal supervisor.
        </p>
      </div>
    </div>
  );
};
