import React, { useEffect, useState } from 'react';
import {
  CheckCircle,
  Search,
  Loader2,
  AlertCircle,
  MapPin,
  Clock,
  ArrowRight,
  Filter,
  Layers,
  Sparkles,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { Complaint, ComplaintHistoryItem, StaffProfile } from '../../types';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { ResolveComplaintModal } from '../../components/ResolveComplaintModal';
import { getComplaintHistory } from '../../services/complaintService';
import { getAllStaff, DEFAULT_WARDS } from '../../services/staffService';
import { StaffComplaintItem } from './StaffComplaintItem';
import { isStaffAssignedToComplaint, findOrCreateStaffRecord } from './staffFilterUtils';

interface StaffInProgressTasksViewProps {
  onNavigateTab?: (tab: string) => void;
}

export const StaffInProgressTasksView: React.FC<StaffInProgressTasksViewProps> = ({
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

        list.sort((a, b) => b.updatedAt - a.updatedAt);
        setAllComplaints(list);
        setLoading(false);
      },
      (err) => {
        console.warn('In Progress tasks listen error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const activeWard = staffRecord?.ward || DEFAULT_WARDS[0].name;

  // Strict Filter: ONLY complaints/tasks whose status is `In Progress`
  // and are assigned to the logged-in staff member
  const inProgressTasks = allComplaints.filter((c) => {
    if (c.status !== 'In Progress') return false;
    return isStaffAssignedToComplaint(c, staffRecord, user?.uid, profile?.name, staffEmail);
  });

  // Filtered by Search & Category
  const filtered = inProgressTasks.filter((c) => {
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
            <span className="text-xs uppercase font-bold tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
              Field Operations • Section 2
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              Remediation In Progress
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            In Progress Tasks
          </h1>

          <p className="text-xs text-gray-600">
            Active remediation tasks commenced by officer{' '}
            <span className="font-bold text-gray-900">{staffRecord?.name}</span> ({staffRecord?.staffId}). Upload resolution proof to close tickets.
          </p>
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 sm:p-4 shrink-0 min-w-[240px]">
          <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5 mb-1">
            <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
            <span>Active Tasks Count</span>
          </div>
          <div className="text-2xl font-black text-indigo-800">
            {inProgressTasks.length}
          </div>
          <p className="text-[11px] text-indigo-600 mt-0.5">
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
                onClick={() => onNavigateTab('staff-resolved')}
                className="text-xs font-bold text-emerald-800 hover:text-emerald-950 underline flex items-center gap-1"
              >
                <span>View Resolved History</span>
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

      {/* Summary KPI Cards for In Progress Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-xs bg-indigo-50/20">
          <span className="text-xs font-semibold text-indigo-700">Currently In Progress</span>
          <p className="text-2xl font-black text-indigo-800 mt-1">{inProgressTasks.length}</p>
          <span className="text-[11px] text-gray-500">Under active cleanup</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Evidence Required</span>
          <p className="text-2xl font-black text-gray-900 mt-1">
            {inProgressTasks.length}
          </p>
          <span className="text-[11px] text-gray-500">Resolution photo proof mandatory</span>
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

      {/* Tasks Table Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-gray-900">In Progress Tasks Roster</h2>
              <span className="text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                {inProgressTasks.length} Active
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Only grievances where cleanup work is underway by you
            </p>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <input
                id="input-inprogress-search"
                type="text"
                placeholder="Search active tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <select
              id="select-inprogress-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-indigo-600"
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
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            <span>Loading active in-progress tasks...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No In Progress Tasks</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {inProgressTasks.length === 0
                ? 'You currently have no tasks in progress. Go to Assigned Complaints and click "Start Work" to begin remediation.'
                : 'No in-progress tasks match your search criteria.'}
            </p>
            {onNavigateTab && (
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('staff-assigned')}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition"
                >
                  View Assigned Complaints
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('staff-resolved')}
                  className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition"
                >
                  View Resolved History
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
                onResolve={() => setResolveTargetComplaint(c)}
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
          actionButtonLabel="Resolve This Issue"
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
            const id = resolveTargetComplaint.complaintId;
            setResolveTargetComplaint(null);
            setActionNotice(
              `Complaint ${id} has been marked Resolved and moved to your Resolved History.`
            );
          }}
        />
      )}
    </div>
  );
};
