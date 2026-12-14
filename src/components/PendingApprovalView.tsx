import React, { useState, useEffect } from 'react';
import { ShieldAlert, Clock, RefreshCw, LogOut, CheckCircle2, Building, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUserAdminRequest } from '../services/adminRequestService';
import { AdminRegistrationRequest } from '../types';

export const PendingApprovalView: React.FC = () => {
  const { user, profile, logout, refreshProfile } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [requestDetails, setRequestDetails] = useState<AdminRegistrationRequest | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (user?.uid) {
      getUserAdminRequest(user.uid).then((req) => {
        if (req) setRequestDetails(req);
      });
    }
  }, [user?.uid]);

  const handleCheckStatus = async () => {
    setIsRefreshing(true);
    setFeedback(null);
    try {
      if (user?.uid) {
        const latest = await getUserAdminRequest(user.uid);
        if (latest) {
          setRequestDetails(latest);
        }
      }
      await refreshProfile();
      setFeedback('Status refreshed. Your request is still under municipal review.');
    } catch (err: any) {
      setFeedback('Could not refresh status at this moment.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
    } catch (err) {
      console.warn('Sign out error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800 border border-amber-500/30 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Admin Approval Required</h1>
            <p className="text-xs text-amber-400 font-medium">Pending Municipal Verification</p>
          </div>
        </div>

        <div className="space-y-4 mb-6 text-sm text-slate-300 leading-relaxed">
          <p>
            Your account has been created, but <strong className="text-white">Administrator privileges</strong> require authorization from an existing municipal administrator.
          </p>
          <p className="text-xs text-slate-400">
            Once an administrator verifies and approves your credentials, you will have access to the ByteClean Administrative Control Center.
          </p>
        </div>

        {/* Application details card */}
        <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-700/60 mb-6 space-y-2.5 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <span className="text-slate-400">Application Status</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="w-3 h-3 animate-spin" />
              Pending Review
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-400">Applicant Name</span>
            <span className="text-slate-200 font-medium">{profile?.name || user?.displayName || 'Administrator Applicant'}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-400">Registered Email</span>
            <span className="text-slate-200 font-mono">{profile?.email || user?.email || '—'}</span>
          </div>

          {requestDetails?.department && (
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Department</span>
              <span className="text-slate-200">{requestDetails.department}</span>
            </div>
          )}

          {requestDetails?.designation && (
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Designation</span>
              <span className="text-slate-200">{requestDetails.designation}</span>
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t border-slate-800">
            <span className="text-slate-400">Submitted On</span>
            <span className="text-slate-400 font-mono">
              {requestDetails?.createdAt
                ? new Date(requestDetails.createdAt).toLocaleString()
                : profile?.createdAt
                ? new Date(profile.createdAt).toLocaleString()
                : 'Recent'}
            </span>
          </div>
        </div>

        {feedback && (
          <div className="mb-6 p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 text-center animate-fade-in">
            {feedback}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleCheckStatus}
            disabled={isRefreshing}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Checking Authorization...' : 'Check Approval Status'}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-slate-300 hover:text-white font-medium text-xs transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-500 mt-6">
          ByteClean Municipal Complaint Governance Platform
        </p>
      </div>
    </div>
  );
};
