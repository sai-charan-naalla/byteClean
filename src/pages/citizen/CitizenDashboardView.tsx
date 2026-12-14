import React, { useEffect, useState } from 'react';
import {
  PlusCircle,
  FileSpreadsheet,
  Clock,
  AlertCircle,
  CheckCircle2,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Building,
  HelpCircle,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { Complaint } from '../../types';

interface CitizenDashboardViewProps {
  onNavigateToRaise: () => void;
  onNavigateToComplaints?: () => void;
}

export const CitizenDashboardView: React.FC<CitizenDashboardViewProps> = ({
  onNavigateToRaise,
  onNavigateToComplaints,
}) => {
  const { profile, user, isDemoSession } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const citizenUid = profile?.uid || user?.uid || '';
  const citizenEmail = (profile?.email || user?.email || '').toLowerCase().trim();

  useEffect(() => {
    const complaintsRef = collection(db, 'complaints');
    const unsubscribe = onSnapshot(
      complaintsRef,
      (snapshot) => {
        const list = snapshot.docs.map((doc) => {
          const data = doc.data() as Complaint;
          return { ...data, id: doc.id };
        });

        // Strict filtering to logged-in citizen
        const citizenOnly = list.filter((c) => {
          if (!c) return false;
          const cCitizenId = (c.citizenId || '').trim();
          const cEmail = ((c as any).citizenEmail || '').toLowerCase().trim();

          if (citizenUid && cCitizenId && cCitizenId === citizenUid) {
            return true;
          }
          if (citizenEmail && cEmail && cEmail === citizenEmail) {
            return true;
          }
          if (
            isDemoSession &&
            (cCitizenId === 'demo-citizen-uid' ||
              c.citizenName === 'Sai Charan (Citizen Demo)' ||
              (citizenEmail === 'citizen@example.com' &&
                c.citizenName?.toLowerCase().includes('citizen demo')))
          ) {
            return true;
          }
          return false;
        });

        setComplaints(citizenOnly);
        setLoading(false);
      },
      (error) => {
        console.warn('Citizen dashboard complaints error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [citizenUid, citizenEmail, isDemoSession]);

  // Metrics
  const total = complaints.length;
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const inProgress = complaints.filter(
    (c) => c.status === 'In Progress' || c.status === 'Assigned'
  ).length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white p-6 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-emerald-200 font-bold">
            Citizen Grievance Portal
          </span>
          <h1 className="text-xl sm:text-2xl font-black mt-1">
            Welcome, {profile?.name || 'Citizen'}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-xl">
            Report garbage accumulation, overflowing dustbins, or sanitation concerns. Our field sanitation teams will address them promptly.
          </p>
        </div>

        <button
          id="btn-citizen-raise-large"
          type="button"
          onClick={onNavigateToRaise}
          className="px-5 py-3 bg-white text-emerald-900 font-bold text-xs sm:text-sm rounded-xl shadow-md hover:bg-emerald-50 transition flex items-center justify-center gap-2 shrink-0"
        >
          <PlusCircle className="w-5 h-5 text-emerald-700" />
          <span>+ Raise a Complaint</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div
          onClick={onNavigateToComplaints}
          className={`bg-white p-4 rounded-xl border border-gray-200 shadow-xs ${
            onNavigateToComplaints ? 'cursor-pointer hover:border-emerald-300 hover:shadow-sm transition' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">My Total Complaints</span>
            <FileSpreadsheet className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-1">{total}</p>
          {onNavigateToComplaints && (
            <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-0.5 mt-2">
              View records <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>

        <div
          onClick={onNavigateToComplaints}
          className={`bg-white p-4 rounded-xl border border-amber-200 shadow-xs bg-amber-50/20 ${
            onNavigateToComplaints ? 'cursor-pointer hover:border-amber-400 hover:shadow-sm transition' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-800 mt-1">{pending}</p>
          {onNavigateToComplaints && (
            <span className="text-[11px] text-amber-800 font-medium inline-flex items-center gap-0.5 mt-2">
              Check status <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>

        <div
          onClick={onNavigateToComplaints}
          className={`bg-white p-4 rounded-xl border border-indigo-200 shadow-xs bg-indigo-50/20 ${
            onNavigateToComplaints ? 'cursor-pointer hover:border-indigo-400 hover:shadow-sm transition' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-700">In Progress / Assigned</span>
            <AlertCircle className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-indigo-800 mt-1">{inProgress}</p>
          {onNavigateToComplaints && (
            <span className="text-[11px] text-indigo-800 font-medium inline-flex items-center gap-0.5 mt-2">
              Track progress <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>

        <div
          onClick={onNavigateToComplaints}
          className={`bg-white p-4 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/20 ${
            onNavigateToComplaints ? 'cursor-pointer hover:border-emerald-400 hover:shadow-sm transition' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Resolved Complaints</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-800 mt-1">{resolved}</p>
          {onNavigateToComplaints && (
            <span className="text-[11px] text-emerald-800 font-medium inline-flex items-center gap-0.5 mt-2">
              View resolutions <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>

      {/* Quick Navigation & Municipal Support Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Quick Actions Card */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">
                <PlusCircle className="w-4 h-4" />
              </span>
              <h2 className="text-sm font-bold text-gray-900">Grievance Management Actions</h2>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Report local sanitation issues with photo evidence and accurate Google Maps pinpoints. All complaints are automatically routed to the designated municipal ward inspector.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={onNavigateToRaise}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Raise a Complaint</span>
            </button>
            {onNavigateToComplaints && (
              <button
                type="button"
                onClick={onNavigateToComplaints}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-gray-800 text-xs font-bold rounded-xl transition"
              >
                <FileSpreadsheet className="w-4 h-4 text-gray-600" />
                <span>Go to My Complaints</span>
              </button>
            )}
          </div>
        </div>

        {/* Resolution Service Standards */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 bg-blue-100 text-blue-800 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-gray-900">Citizen Service Standards (SLA)</h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50 border border-gray-100">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                1
              </span>
              <div>
                <p className="font-semibold text-gray-800">Prompt Ward Dispatch</p>
                <p className="text-gray-500 text-[11px]">Assigned to the local sanitary inspector within 2 business hours.</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50 border border-gray-100">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                2
              </span>
              <div>
                <p className="font-semibold text-gray-800">Field Remediation & Cleaning</p>
                <p className="text-gray-500 text-[11px]">Sanitation crews dispatched to clear garbage dumps & bins within 24 hours.</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50 border border-gray-100">
              <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                3
              </span>
              <div>
                <p className="font-semibold text-gray-800">Verified Photo Proof of Closure</p>
                <p className="text-gray-500 text-[11px]">Inspectors upload timestamped cleanup photos visible in your "My Complaints" ledger.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
