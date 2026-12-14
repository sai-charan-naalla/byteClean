import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Search,
  Loader2,
  AlertCircle,
  MapPin,
  Clock,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { Complaint, ComplaintHistoryItem, StaffProfile } from '../../types';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { ResolveComplaintModal } from '../../components/ResolveComplaintModal';
import { staffStartWork, getComplaintHistory } from '../../services/complaintService';
import { getAllStaff, DEFAULT_WARDS } from '../../services/staffService';
import { StaffComplaintItem } from './StaffComplaintItem';
import { isStaffAssignedToComplaint, findOrCreateStaffRecord } from './staffFilterUtils';

interface StaffAssignedComplaintsViewProps {
  onNavigateTab?: (tab: string) => void;
}

export const StaffAssignedComplaintsView: React.FC<StaffAssignedComplaintsViewProps> = ({
  onNavigateTab,
}) => {
  const { profile, user } = useAuth();
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [staffRecord, setStaffRecord] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modals
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<ComplaintHistoryItem[]>([]);
  const [resolveTargetComplaint, setResolveTargetComplaint] = useState<Complaint | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const staffEmail = profile?.email || user?.email || '';

  // Synchronize Staff Profile
  useEffect(() => {
    const fetchStaffMeta = async () => {
      const allStaff = await getAllStaff();
      const record = findOrCreateStaffRecord(allStaff, profile, user?.uid, staffEmail);
      setStaffRecord(record);
    };
    fetchStaffMeta();
  }, [staffEmail, profile?.name, profile?.phone, profile?.address, user?.uid]);

  // Real-time listener for complaints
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
        console.warn('Assigned complaints listen error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const activeWard = staffRecord?.ward || DEFAULT_WARDS[0].name;

  // Strict Filter: ONLY complaints that are currently assigned to that staff member
  // and have NOT yet moved to In Progress or Resolved status (status === 'Assigned')
  const assignedComplaints = allComplaints.filter((c) => {
    // Must be Assigned status (not In Progress, Resolved, or Rejected)
    if (c.status !== 'Assigned') return false;
    return isStaffAssignedToComplaint(c, staffRecord, user?.uid, profile?.name, staffEmail);
  });

  // Filtered by Search & Category
  const filtered = assignedComplaints.filter((c) => {
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c?.complaintId || '').toLowerCase().includes(q) ||
      (c?.category || '').toLowerCase().includes(q) ||
      (c?.otherIssue || '').toLowerCase().includes(q) ||
      (c?.description || '').toLowerCase().includes(q) ||
      (c?.ward || '').toLowerCase().includes(q);

    const matchesCategory = categoryFilter === 'ALL' || c.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleStartWork = async (c: Complaint) => {
    try {
      await staffStartWork(
        c.id,
        staffRecord?.name || profile?.name || 'Staff Member',
        staffRecord?.staffId || 'STF-001'
      );
      setActionNotice(
        `Work started on ${c.complaintId}. This task has moved to your "In Progress Tasks" section.`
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

  return (
    <div className="space-y-6">
      {/* Officer Header Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase font-bold tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
              Field Operations • Section 1
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              Awaiting Commencement
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            Assigned Complaints
          </h1>

          <p className="text-xs text-gray-600">
            Complaints currently assigned to officer{' '}
            <span className="font-bold text-gray-900">{staffRecord?.name}</span> ({staffRecord?.staffId}) that have not yet started remediation.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 sm:p-4 shrink-0 min-w-[240px]">
          <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5 mb-1">
            <Briefcase className="w-3.5 h-3.5 text-blue-600" />
            <span>Assigned Roster Count</span>
          </div>
          <div className="text-2xl font-black text-blue-800">
            {assignedComplaints.length}
          </div>
          <p className="text-[11px] text-blue-600 mt-0.5">
            Operational Ward: <span className="font-semibold">{activeWard}</span>
          </p>
        </div>
      </div>

      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="p-3.5 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-3 shadow-xs">
          <span>{actionNotice}</span>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('staff-inprogress')}
                className="text-xs font-bold text-indigo-700 hover:text-indigo-900 underline flex items-center gap-1"
              >
                <span>View In Progress Tasks</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-gray-400 hover:text-gray-600 text-xs font-bold px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Summary KPI Cards for Assigned Area */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-xs bg-blue-50/20">
          <span className="text-xs font-semibold text-blue-700">Total Assigned To You</span>
          <p className="text-2xl font-black text-blue-800 mt-1">{assignedComplaints.length}</p>
          <span className="text-[11px] text-gray-500">Ready for inspection & start</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Awaiting Remediation</span>
          <p className="text-2xl font-black text-gray-900 mt-1">
            {assignedComplaints.length}
          </p>
          <span className="text-[11px] text-gray-500">Pending commencement</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/10">
          <span className="text-xs font-semibold text-emerald-700">Designated Area</span>
          <p className="text-sm font-bold text-emerald-800 mt-1.5 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">{activeWard}</span>
          </p>
          <span className="text-[11px] text-gray-500">Primary operational sector</span>
        </div>
      </div>

      {/* Complaints Table Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-gray-900">Assigned Complaints Roster</h2>
              <span className="text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                {assignedComplaints.length} Tickets
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Only grievances assigned to you that are awaiting start of work
            </p>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <input
                id="input-assigned-search"
                type="text"
                placeholder="Search assigned grievances..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <select
              id="select-assigned-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">All Categories</option>
              <option value="Garbage Dump">Garbage Dump</option>
              <option value="Overflowing Dustbin">Overflowing Dustbin</option>
              <option value="Waste Collection Not Done">Waste Collection Not Done</option>
              <option value="Roadside Garbage">Roadside Garbage</option>
              <option value="Plastic Waste">Plastic Waste</option>
              <option value="Drainage/Waste Issue">Drainage/Waste Issue</option>
            </select>
          </div>
        </div>

        {/* Complaints Listing */}
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading assigned complaints...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No Assigned Complaints</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {assignedComplaints.length === 0
                ? 'You currently have no complaints waiting to be started. Check In Progress Tasks or the Main Dashboard for newly logged citizen reports.'
                : 'No assigned complaints match your search criteria.'}
            </p>
            {onNavigateTab && (
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('staff-inprogress')}
                  className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition"
                >
                  View In Progress Tasks
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('staff-dashboard')}
                  className="px-3 py-1.5 text-xs font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  Go to Main Dashboard
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((c) => (
              <StaffComplaintItem
                key={c.id}
                complaint={c}
                activeWard={activeWard}
                isAssignedToMe={true}
                onOpenDetails={handleOpenDetails}
                onStartWork={handleStartWork}
              />
            ))}
          </div>
        )}
      </div>

      {/* Complaint Details Modal */}
      {selectedComplaint && (
        <ComplaintDetailsModal
          complaint={selectedComplaint}
          history={history}
          onClose={() => setSelectedComplaint(null)}
          actionButtonLabel="Start Work on This Issue"
          onActionPrompt={() => {
            const target = selectedComplaint;
            setSelectedComplaint(null);
            handleStartWork(target);
          }}
        />
      )}

      {/* Resolve Modal if prompted */}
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
