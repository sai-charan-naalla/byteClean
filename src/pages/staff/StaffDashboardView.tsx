import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Play,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Eye,
  FileCheck,
  Search,
  Filter,
  AlertCircle,
  Building,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Check,
  Layers,
  Loader2,
  Navigation,
  ExternalLink,
} from 'lucide-react';
import { getGoogleMapsUrl } from '../../services/mapsConfig';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { Complaint, ComplaintHistoryItem, StaffProfile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { ResolveComplaintModal } from '../../components/ResolveComplaintModal';
import {
  staffStartWork,
  getComplaintHistory,
  mapPendingWardComplaintsToStaff,
  assignStaffToComplaint,
} from '../../services/complaintService';
import {
  getAllStaff,
  DEFAULT_WARDS,
  updateStaffAssignedWard,
} from '../../services/staffService';
import { StaffComplaintItem } from './StaffComplaintItem';
import { isStaffAssignedToComplaint } from './staffFilterUtils';

interface StaffDashboardViewProps {
  onNavigateTab?: (tab: string) => void;
}

export const StaffDashboardView: React.FC<StaffDashboardViewProps> = ({ onNavigateTab }) => {
  const { profile, user, setStaffWard } = useAuth();
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [staffRecord, setStaffRecord] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Area & View Mode States
  const [viewScope, setViewScope] = useState<'my_area' | 'all_areas'>('my_area');
  const [updatingArea, setUpdatingArea] = useState(false);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [areaNotice, setAreaNotice] = useState<{ type: 'success' | 'info' | 'error'; message: string } | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<ComplaintHistoryItem[]>([]);
  const [resolveTargetComplaint, setResolveTargetComplaint] = useState<Complaint | null>(null);

  const staffEmail = profile?.email || user?.email || '';

  // Initial staff record lookup or synchronization
  useEffect(() => {
    const fetchStaffMeta = async () => {
      const allStaff = await getAllStaff();
      const match = allStaff.find(
        (s) =>
          (staffEmail && s?.email && s.email.toLowerCase() === staffEmail.toLowerCase()) ||
          (profile?.name && s?.name && s.name.toLowerCase() === profile.name.toLowerCase()) ||
          (user?.uid && s?.uid === user.uid)
      );

      // Prefer ward in profile (if user selected it) or from matching staff record
      const preferredWard = profile?.address?.startsWith('Ward')
        ? profile.address
        : match?.ward || DEFAULT_WARDS[0].name;

      if (match) {
        setStaffRecord({ ...match, ward: preferredWard });
      } else {
        setStaffRecord({
          id: user?.uid || 'stf-current',
          uid: user?.uid,
          staffId: `STF-${(user?.uid || '001').substring(0, 5).toUpperCase()}`,
          name: profile?.name || 'Municipal Officer',
          email: staffEmail || 'staff@byteclean.gov',
          phone: profile?.phone || '+91 98765 00000',
          department: 'Sanitation & Solid Waste',
          designation: 'Field Sanitary Inspector',
          ward: preferredWard,
          status: 'active',
          createdAt: Date.now(),
        });
      }
    };
    fetchStaffMeta();
  }, [staffEmail, profile?.name, profile?.phone, profile?.address, user?.uid]);

  // Real-time listener for all complaints
  useEffect(() => {
    const complaintsRef = collection(db, 'complaints');
    const unsubscribe = onSnapshot(
      complaintsRef,
      (snapshot) => {
        const list = snapshot.docs.map((doc) => {
          const data = doc.data() as Complaint;
          return { ...data, id: doc.id };
        });

        list.sort((a, b) => b.createdAt - a.createdAt);
        setAllComplaints(list);
        setLoading(false);
      },
      (err) => {
        console.warn('Staff complaints listen error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Handle staff changing their assigned operational area / ward
  const handleAreaChange = async (newWard: string) => {
    if (!staffRecord || staffRecord.ward === newWard) return;

    setUpdatingArea(true);
    setAreaNotice(null);

    try {
      // 1. Update in Auth profile
      await setStaffWard(newWard);

      // 2. Update in Firestore staff collection
      const targetId = staffRecord.id || staffRecord.uid || user?.uid || 'stf-current';
      await updateStaffAssignedWard(targetId, newWard, staffRecord.name);

      const updatedRecord = { ...staffRecord, ward: newWard };
      setStaffRecord(updatedRecord);

      // 3. Automatically map pending/unassigned complaints in this chosen area
      const mappedCount = await mapPendingWardComplaintsToStaff(newWard, updatedRecord);

      if (mappedCount > 0) {
        setAreaNotice({
          type: 'success',
          message: `Operational area changed to "${newWard}". Successfully auto-mapped ${mappedCount} pending complaint(s) to your roster!`,
        });
      } else {
        setAreaNotice({
          type: 'success',
          message: `Operational area set to "${newWard}". All incoming complaints submitted in this area will automatically map directly to you.`,
        });
      }
    } catch (err: any) {
      console.warn('Failed to change assigned area note:', err);
      setAreaNotice({
        type: 'error',
        message: err.message || 'Failed to update assigned area.',
      });
    } finally {
      setUpdatingArea(false);
    }
  };

  // 1-Click trigger to auto-map unassigned complaints in current area
  const handleAutoMapWardComplaints = async () => {
    if (!staffRecord?.ward) return;
    setMappingLoading(true);
    try {
      const count = await mapPendingWardComplaintsToStaff(staffRecord.ward, staffRecord);
      setAreaNotice({
        type: 'success',
        message:
          count > 0
            ? `Successfully mapped ${count} grievance(s) in ${staffRecord.ward} to your roster.`
            : `All complaints in ${staffRecord.ward} are already assigned.`,
      });
    } catch (err: any) {
      setAreaNotice({ type: 'error', message: 'Failed to auto-map complaints.' });
    } finally {
      setMappingLoading(false);
    }
  };

  // Claim or map an individual complaint to current staff
  const handleClaimComplaint = async (c: Complaint) => {
    if (!staffRecord) return;
    try {
      await assignStaffToComplaint(c.id, staffRecord, staffRecord.name);
      setAreaNotice({
        type: 'success',
        message: `Complaint ${c.complaintId} (${c.ward}) has been mapped to your duty roster.`,
      });
    } catch (err: any) {
      setAreaNotice({ type: 'error', message: 'Failed to assign complaint.' });
    }
  };

  const handleStartWork = async (c: Complaint) => {
    try {
      await staffStartWork(
        c.id,
        staffRecord?.name || profile?.name || 'Staff Member',
        staffRecord?.staffId || 'STF-001'
      );
    } catch (err) {
      console.warn('Failed to start work note:', err);
      alert('Error updating status to In Progress.');
    }
  };

  const handleOpenDetails = async (c: Complaint) => {
    setSelectedComplaint(c);
    try {
      const h = await getComplaintHistory(c.complaintId);
      setHistory(h);
    } catch (err) {
      console.warn('History load error:', err);
    }
  };

  const activeWard = staffRecord?.ward || DEFAULT_WARDS[0].name;

  // Unassigned in current area count
  const unassignedInMyWard = allComplaints.filter(
    (c) => c.ward === activeWard && (!c.assignedStaffId || c.status === 'Pending')
  );

  // Complaints mapped to this staff member or staff ward
  const myAreaComplaints = allComplaints.filter(
    (c) =>
      c.ward === activeWard ||
      c.assignedStaffId === staffRecord?.staffId ||
      c.assignedStaffId === staffRecord?.id ||
      c.assignedStaffName === staffRecord?.name ||
      c.assignedStaffName === profile?.name
  );

  // Active roster based on selected view mode
  const activeRoster = viewScope === 'my_area' ? myAreaComplaints : allComplaints;

  // Metrics
  const total = myAreaComplaints.length;
  const assigned = myAreaComplaints.filter((c) => c.status === 'Assigned' || c.status === 'Pending').length;
  const inProgress = myAreaComplaints.filter((c) => c.status === 'In Progress').length;
  const resolved = myAreaComplaints.filter((c) => c.status === 'Resolved').length;

  // Filtered by Search & Status
  const filtered = activeRoster.filter((c) => {
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c?.complaintId || '').toLowerCase().includes(q) ||
      (c?.category || '').toLowerCase().includes(q) ||
      (c?.otherIssue || '').toLowerCase().includes(q) ||
      (c?.description || '').toLowerCase().includes(q) ||
      (c?.ward || '').toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Officer Header Card with Area / Ward Chooser */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase font-bold tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
              Field Operations & Area Dispatch
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Duty Active
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            Welcome, {staffRecord?.name || 'Field Officer'}
          </h1>

          <p className="text-xs text-gray-600">
            ID: <span className="font-mono font-bold text-gray-800">{staffRecord?.staffId || 'STF-001'}</span> •{' '}
            Department: {staffRecord?.department || 'Sanitation & Solid Waste'}
          </p>
        </div>

        {/* Dedicated Interactive Area Selection Dropdown */}
        <div className="bg-gray-50 border border-blue-200 rounded-xl p-3 sm:p-4 shrink-0 min-w-[320px] max-w-md">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              htmlFor="select-staff-operational-ward"
              className="text-xs font-bold text-blue-900 flex items-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>Choose Assigned Operational Area:</span>
            </label>
            {updatingArea && (
              <span className="text-[11px] text-blue-600 flex items-center gap-1 font-medium">
                <Loader2 className="w-3 h-3 animate-spin" /> Saving...
              </span>
            )}
          </div>

          <div className="relative">
            <select
              id="select-staff-operational-ward"
              value={activeWard}
              onChange={(e) => handleAreaChange(e.target.value)}
              disabled={updatingArea}
              className="w-full text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-600 focus:outline-none shadow-xs disabled:opacity-50"
            >
              {DEFAULT_WARDS.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.name} ({w.zone} Zone) - {w.description}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-[11px] text-gray-600 mt-2">
            <span className="text-emerald-700 font-medium">
              ✓ Complaints in this area auto-map to you
            </span>
            <span className="font-semibold text-gray-700">
              {myAreaComplaints.length} ticket(s)
            </span>
          </div>
        </div>
      </div>

      {/* Area Update / Feedback Toast */}
      {areaNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
            areaNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : areaNotice.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className="flex items-start gap-2">
            {areaNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{areaNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setAreaNotice(null)}
            className="text-gray-400 hover:text-gray-600 text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Notice Banner: Unassigned Complaints in Active Ward */}
      {unassignedInMyWard.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                {unassignedInMyWard.length} New Complaint(s) Registered in Your Area ({activeWard})
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                These citizen complaints require designated sanitation officer pickup and dispatch.
              </p>
            </div>
          </div>

          <button
            id="btn-auto-map-ward-complaints"
            type="button"
            onClick={handleAutoMapWardComplaints}
            disabled={mappingLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-amber-700 hover:bg-amber-800 text-white rounded-lg transition shrink-0 shadow-xs disabled:opacity-50"
          >
            {mappingLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Mapping...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-Map All ({unassignedInMyWard.length}) to Me</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Summary KPI Cards for Assigned Area */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">My Area Grievances</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{total}</p>
        </div>
        <div
          onClick={() => onNavigateTab?.('staff-assigned')}
          className={`bg-white p-4 rounded-xl border border-blue-200 shadow-xs bg-blue-50/20 ${
            onNavigateTab ? 'cursor-pointer hover:border-blue-300 transition' : ''
          }`}
          title="Go to Assigned Complaints"
        >
          <span className="text-xs font-semibold text-blue-700">Pending / Assigned</span>
          <p className="text-2xl font-black text-blue-800 mt-1">{assigned}</p>
        </div>
        <div
          onClick={() => onNavigateTab?.('staff-inprogress')}
          className={`bg-white p-4 rounded-xl border border-indigo-200 shadow-xs bg-indigo-50/20 ${
            onNavigateTab ? 'cursor-pointer hover:border-indigo-300 transition' : ''
          }`}
          title="Go to In Progress Tasks"
        >
          <span className="text-xs font-semibold text-indigo-700">Work In Progress</span>
          <p className="text-2xl font-black text-indigo-800 mt-1">{inProgress}</p>
        </div>
        <div
          onClick={() => onNavigateTab?.('staff-resolved')}
          className={`bg-white p-4 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/20 ${
            onNavigateTab ? 'cursor-pointer hover:border-emerald-300 transition' : ''
          }`}
          title="Go to Resolved History"
        >
          <span className="text-xs font-semibold text-emerald-700">Resolved Complaints</span>
          <p className="text-2xl font-black text-emerald-800 mt-1">{resolved}</p>
        </div>
      </div>

      {/* Staff Complaints Table with Area View Mode Switcher */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-4 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-gray-900">Area Grievance Roster</h2>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                {activeWard}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Complaints mapped to you based on your selected operational area
            </p>
          </div>

          {/* Controls: View Scope Toggle, Search & Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {/* View Scope Toggle */}
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setViewScope('my_area')}
                className={`px-3 py-1 rounded-md transition ${
                  viewScope === 'my_area'
                    ? 'bg-white font-bold text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                My Area ({myAreaComplaints.length})
              </button>
              <button
                type="button"
                onClick={() => setViewScope('all_areas')}
                className={`px-3 py-1 rounded-md transition ${
                  viewScope === 'all_areas'
                    ? 'bg-white font-bold text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All City Wards ({allComplaints.length})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-52">
              <input
                id="input-staff-search"
                type="text"
                placeholder="Search ID, ward, issue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Status Filter */}
            <select
              id="select-staff-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {/* Complaints Listing */}
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading complaints in your assigned area...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No complaints in roster</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {viewScope === 'my_area'
                ? `No grievances match the filter for your operational area (${activeWard}).`
                : 'No complaints match the filter criteria.'}
            </p>
            {viewScope === 'my_area' && allComplaints.length > 0 && (
              <button
                type="button"
                onClick={() => setViewScope('all_areas')}
                className="mt-3 text-xs font-bold text-blue-600 hover:text-blue-800 underline"
              >
                View grievances across all city wards ({allComplaints.length})
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((c) => {
              const isAssigned = isStaffAssignedToComplaint(
                c,
                staffRecord,
                user?.uid,
                profile?.name,
                staffEmail
              );

              return (
                <StaffComplaintItem
                  key={c.id}
                  complaint={c}
                  activeWard={activeWard}
                  isAssignedToMe={isAssigned}
                  onOpenDetails={handleOpenDetails}
                  onClaim={handleClaimComplaint}
                  onStartWork={handleStartWork}
                  onResolve={() => setResolveTargetComplaint(c)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Complaint Details Modal */}
      {selectedComplaint && (
        <ComplaintDetailsModal
          complaint={selectedComplaint}
          history={history}
          onClose={() => setSelectedComplaint(null)}
          actionButtonLabel={
            selectedComplaint.status === 'In Progress' || selectedComplaint.status === 'Assigned'
              ? 'Resolve This Issue'
              : undefined
          }
          onActionPrompt={() => {
            const target = selectedComplaint;
            setSelectedComplaint(null);
            setResolveTargetComplaint(target);
          }}
        />
      )}

      {/* Prominent Resolve Modal with Evidence Photo Upload */}
      {resolveTargetComplaint && (
        <ResolveComplaintModal
          complaint={resolveTargetComplaint}
          staffName={staffRecord?.name || profile?.name || 'Sanitation Staff'}
          staffId={staffRecord?.staffId || 'STF-001'}
          onClose={() => setResolveTargetComplaint(null)}
          onSuccess={() => {
            setResolveTargetComplaint(null);
          }}
        />
      )}
    </div>
  );
};
