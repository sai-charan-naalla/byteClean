import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Search,
  Loader2,
  AlertCircle,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Filter,
  ShieldCheck,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { Complaint, ComplaintHistoryItem, StaffProfile } from '../../types';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { getComplaintHistory } from '../../services/complaintService';
import { getAllStaff, DEFAULT_WARDS } from '../../services/staffService';
import { StaffComplaintItem } from './StaffComplaintItem';
import { isStaffAssignedToComplaint, findOrCreateStaffRecord } from './staffFilterUtils';

interface StaffResolvedHistoryViewProps {
  onNavigateTab?: (tab: string) => void;
}

export const StaffResolvedHistoryView: React.FC<StaffResolvedHistoryViewProps> = ({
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

        // Most recently resolved first
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        setAllComplaints(list);
        setLoading(false);
      },
      (err) => {
        console.warn('Resolved complaints listen error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const activeWard = staffRecord?.ward || DEFAULT_WARDS[0].name;

  // Strict Filter: ONLY complaints whose status is `Resolved`
  // and were handled by/assigned to the logged-in staff member
  const resolvedComplaints = allComplaints.filter((c) => {
    if (c.status !== 'Resolved') return false;
    return isStaffAssignedToComplaint(c, staffRecord, user?.uid, profile?.name, staffEmail);
  });

  // Filtered by Search & Category
  const filtered = resolvedComplaints.filter((c) => {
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
            <span className="text-xs uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
              Field Operations • Section 3
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Completed Remediations
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            Resolved History
          </h1>

          <p className="text-xs text-gray-600">
            Complete audit trail and resolution history of complaints successfully handled and closed by officer{' '}
            <span className="font-bold text-gray-900">{staffRecord?.name}</span> ({staffRecord?.staffId}).
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 sm:p-4 shrink-0 min-w-[240px]">
          <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 mb-1">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Resolved Record Count</span>
          </div>
          <div className="text-2xl font-black text-emerald-800">
            {resolvedComplaints.length}
          </div>
          <p className="text-[11px] text-emerald-700 mt-0.5">
            Operational Ward: <span className="font-semibold">{activeWard}</span>
          </p>
        </div>
      </div>

      {/* Summary KPI Cards for Resolved Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/20">
          <span className="text-xs font-semibold text-emerald-700">Total Grievances Resolved</span>
          <p className="text-2xl font-black text-emerald-800 mt-1">{resolvedComplaints.length}</p>
          <span className="text-[11px] text-gray-500">Successfully closed & verified</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Citizen Cleanliness Score</span>
          <p className="text-2xl font-black text-gray-900 mt-1">100%</p>
          <span className="text-[11px] text-gray-500">Photographic proof recorded</span>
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

      {/* History Table Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-gray-900">Resolved Grievance Archive</h2>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                {resolvedComplaints.length} Closed
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Only grievances resolved and closed by your field unit
            </p>
          </div>

          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <input
                id="input-resolved-search"
                type="text"
                placeholder="Search resolved history..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <select
              id="select-resolved-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-emerald-600"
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
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Loading resolved complaint history...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileSpreadsheet className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No Resolved Complaints Yet</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {resolvedComplaints.length === 0
                ? 'You have not closed any complaints yet. Complete active tasks in "In Progress Tasks" to record resolution history.'
                : 'No resolved complaints match your search criteria.'}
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
                  onClick={() => onNavigateTab('staff-assigned')}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition"
                >
                  View Assigned Complaints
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
        />
      )}
    </div>
  );
};
