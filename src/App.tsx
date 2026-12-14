import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { LandingAndAuthModal } from './pages/auth/LandingAndAuthModal';
import { DashboardLayout } from './components/DashboardLayout';
import { CitizenDashboardView } from './pages/citizen/CitizenDashboardView';
import { RaiseComplaintForm } from './pages/citizen/RaiseComplaintForm';
import { StaffDashboardView } from './pages/staff/StaffDashboardView';
import { StaffAssignedComplaintsView } from './pages/staff/StaffAssignedComplaintsView';
import { StaffInProgressTasksView } from './pages/staff/StaffInProgressTasksView';
import { StaffResolvedHistoryView } from './pages/staff/StaffResolvedHistoryView';
import { AdminDashboardView } from './pages/admin/AdminDashboardView';
import { AdminComplaintManagement } from './pages/admin/AdminComplaintManagement';
import { AdminStaffManagement } from './pages/admin/AdminStaffManagement';
import { AdminPeopleManagement } from './pages/admin/AdminPeopleManagement';
import { AdminWardsManagement } from './pages/admin/AdminWardsManagement';
import { AdminRequestsView } from './pages/admin/AdminRequestsView';
import { CitizenComplaintsView } from './pages/citizen/CitizenComplaintsView';
import { PendingApprovalView } from './components/PendingApprovalView';
import { RejectedApprovalView } from './components/RejectedApprovalView';
import { AppNotification } from './types';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from './services/firebase';
import { Loader2, ShieldCheck, UserCheck } from 'lucide-react';

export default function App() {
  const { user, profile, role, loading, isDemoSession } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Resilient auth view state (landing | login | signup | forgot) synced with URL hash
  const [authView, setAuthView] = useState<'landing' | 'login' | 'signup' | 'forgot'>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'login' || hash === 'signup' || hash === 'forgot') {
        return hash;
      }
    }
    return 'landing';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'login' || hash === 'signup' || hash === 'forgot' || hash === 'landing') {
        setAuthView(hash);
      } else if (!hash) {
        setAuthView('landing');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleAuthViewChange = (newView: 'landing' | 'login' | 'signup' | 'forgot') => {
    setAuthView(newView);
    if (typeof window !== 'undefined') {
      const targetHash = newView === 'landing' ? '' : `#${newView}`;
      if (window.location.hash !== targetHash) {
        if (newView === 'landing') {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        } else {
          window.location.hash = targetHash;
        }
      }
    }
  };

  // Guard against admin demo accessing admin-requests
  useEffect(() => {
    if (isDemoSession && currentTab === 'admin-requests') {
      setCurrentTab('admin-dashboard');
    }
  }, [isDemoSession, currentTab]);

  // Sync initial tab when role resolves
  useEffect(() => {
    if (role === 'admin') {
      setCurrentTab('admin-dashboard');
    } else if (role === 'staff') {
      setCurrentTab('staff-dashboard');
    } else if (role === 'citizen') {
      setCurrentTab('citizen-dashboard');
    }
  }, [role]);

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!user) return;
    const notifsRef = collection(db, 'notifications');
    const unsub = onSnapshot(
      notifsRef,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as AppNotification;
          return { ...data, id: d.id };
        });
        const myNotifs = list.filter(
          (n) => n.userId === user.uid || n.userId === 'all' || (role === 'admin' && n.userId === 'admin')
        );
        myNotifs.sort((a, b) => b.createdAt - a.createdAt);
        setNotifications(myNotifs);
      },
      (error) => {
        console.warn('Notifications fetch warning:', error);
      }
    );

    return () => unsub();
  }, [user, role]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-emerald-700 animate-spin mb-3" />
        <p className="text-sm font-semibold text-gray-700">Loading ByteClean System...</p>
        <p className="text-xs text-gray-400 mt-1">Connecting to Municipal Cloud Services</p>
      </div>
    );
  }

  // If unauthenticated, show public landing page + login/signup modal
  if (!user || !role) {
    return (
      <LandingAndAuthModal
        currentView={authView}
        onViewChange={handleAuthViewChange}
        onSuccess={() => {
          setSuccessToast('Authentication successful. Welcome to ByteClean.');
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />
    );
  }

  // Handle pending or rejected administrator applicants
  if (role === 'pending_admin') {
    return <PendingApprovalView />;
  }

  if (role === 'rejected_admin') {
    return <RejectedApprovalView />;
  }

  return (
    <DashboardLayout
      currentTab={currentTab}
      onSelectTab={setCurrentTab}
      notifications={notifications}
      onOpenNotification={(complaintId) => {
        if (role === 'admin') setCurrentTab('admin-complaints');
        else if (role === 'staff') setCurrentTab('staff-assigned');
        else setCurrentTab('citizen-complaints');
      }}
    >
      {/* Optional Success Toast Notification */}
      {successToast && (
        <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium flex items-center justify-between shadow-xs animate-in fade-in">
          <span>{successToast}</span>
          <button
            type="button"
            onClick={() => setSuccessToast(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Role-Based Dynamic Views */}
      {role === 'admin' && (
        <>
          {currentTab === 'admin-dashboard' && (
            <AdminDashboardView onNavigateTab={(t) => setCurrentTab(t)} />
          )}
          {currentTab === 'admin-requests' && !isDemoSession && <AdminRequestsView />}
          {currentTab === 'admin-complaints' && <AdminComplaintManagement />}
          {currentTab === 'admin-map' && (
            <AdminDashboardView onNavigateTab={(t) => setCurrentTab(t)} />
          )}
          {currentTab === 'admin-staff' && <AdminStaffManagement />}
          {currentTab === 'admin-people' && <AdminPeopleManagement />}
          {currentTab === 'admin-wards' && <AdminWardsManagement />}
          {currentTab === 'admin-reports' && (
            <AdminDashboardView onNavigateTab={(t) => setCurrentTab(t)} />
          )}
          {currentTab === 'admin-settings' && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs max-w-2xl">
              <h2 className="text-base font-bold text-gray-900 mb-2">Municipal System Configurations</h2>
              <p className="text-xs text-gray-500 mb-4">
                Cloud Firestore, Firebase Authentication, and Municipal GIS Routing integration settings.
              </p>
              <div className="space-y-3 text-xs text-gray-700">
                <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 flex justify-between">
                  <span className="font-semibold">Firebase Project:</span>
                  <span className="font-mono text-emerald-800">seraphic-reserve-46shk</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 flex justify-between">
                  <span className="font-semibold">Security Rules Mode:</span>
                  <span className="font-mono text-emerald-800">Enforced Role-Based RBAC</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 flex justify-between">
                  <span className="font-semibold">Automatic Dispatch:</span>
                  <span className="font-mono text-emerald-800">Ward & Staff Availability Driven</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {role === 'staff' && (
        <>
          {currentTab === 'staff-dashboard' && (
            <StaffDashboardView onNavigateTab={(tab) => setCurrentTab(tab)} />
          )}
          {currentTab === 'staff-assigned' && (
            <StaffAssignedComplaintsView onNavigateTab={(tab) => setCurrentTab(tab)} />
          )}
          {currentTab === 'staff-inprogress' && (
            <StaffInProgressTasksView onNavigateTab={(tab) => setCurrentTab(tab)} />
          )}
          {currentTab === 'staff-resolved' && (
            <StaffResolvedHistoryView onNavigateTab={(tab) => setCurrentTab(tab)} />
          )}
          {currentTab === 'staff-profile' && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs max-w-xl">
              <h2 className="text-base font-bold text-gray-900 mb-4">Field Officer Profile</h2>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Officer Name:</span>
                  <span className="font-bold text-gray-800">{profile?.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Official Email:</span>
                  <span className="font-mono text-gray-800">{profile?.email}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Assigned Department:</span>
                  <span className="font-semibold text-emerald-800">Sanitation & Solid Waste</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Account Status:</span>
                  <span className="text-emerald-700 font-bold">Active On-Duty</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {role === 'citizen' && (
        <>
          {currentTab === 'citizen-dashboard' && (
            <CitizenDashboardView
              onNavigateToRaise={() => setCurrentTab('citizen-raise')}
              onNavigateToComplaints={() => setCurrentTab('citizen-complaints')}
            />
          )}

          {currentTab === 'citizen-complaints' && (
            <CitizenComplaintsView
              onNavigateToRaise={() => setCurrentTab('citizen-raise')}
            />
          )}

          {currentTab === 'citizen-raise' && (
            <RaiseComplaintForm
              onSuccess={(complaintId) => {
                setSuccessToast(`Complaint ${complaintId} successfully lodged with Municipal Ward Dispatch!`);
                setCurrentTab('citizen-complaints');
              }}
              onCancel={() => setCurrentTab('citizen-dashboard')}
            />
          )}

          {currentTab === 'citizen-profile' && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs max-w-xl">
              <h2 className="text-base font-bold text-gray-900 mb-4">Citizen Profile Details</h2>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Citizen Name:</span>
                  <span className="font-bold text-gray-800">{profile?.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Registered Email:</span>
                  <span className="font-mono text-gray-800">{profile?.email}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Contact Phone:</span>
                  <span className="font-mono text-gray-800">{profile?.phone || 'Not specified'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Residence Address:</span>
                  <span className="text-gray-800">{profile?.address || 'Central Municipal Zone'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Account Role:</span>
                  <span className="font-semibold text-emerald-800">Verified Citizen</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
