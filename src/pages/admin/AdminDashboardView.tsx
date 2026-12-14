import React, { useEffect, useState } from 'react';
import {
  Users,
  Briefcase,
  FileSpreadsheet,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  MapPin,
  Download,
  Filter,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Complaint, StaffProfile, UserProfile } from '../../types';
import { DEFAULT_WARDS } from '../../services/staffService';
import { AdminGoogleMap } from '../../components/maps/AdminGoogleMap';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { getComplaintHistory } from '../../services/complaintService';

interface AdminDashboardViewProps {
  onNavigateTab: (tab: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigateTab }) => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal for map pin inspection
  const [inspectComplaint, setInspectComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    const unsubComplaints = onSnapshot(collection(db, 'complaints'), (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as Complaint;
        return { ...data, id: d.id };
      });
      list.sort((a, b) => b.createdAt - a.createdAt);
      setComplaints(list);
      setLoading(false);
    });

    const unsubStaff = onSnapshot(collection(db, 'staff'), (snap) => {
      setStaff(
        snap.docs.map((d) => {
          const data = d.data() as StaffProfile;
          return { ...data, id: d.id };
        })
      );
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map((d) => d.data() as UserProfile));
    });

    return () => {
      unsubComplaints();
      unsubStaff();
      unsubUsers();
    };
  }, []);

  // Compute Metrics
  const totalComplaints = complaints.length;
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const assigned = complaints.filter((c) => c.status === 'Assigned').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const rejected = complaints.filter((c) => c.status === 'Rejected').length;

  const totalCitizens = users.filter((u) => u.role === 'citizen').length || users.length;
  const totalStaff = staff.length;

  // Breakdown by Category
  const categoriesList = [
    'Garbage Dump',
    'Overflowing Dustbin',
    'Waste Collection Not Done',
    'Roadside Garbage',
    'Plastic Waste',
    'Drainage/Waste Issue',
    'Others',
  ];
  const categoryCounts = categoriesList.map((cat) => ({
    category: cat,
    count: complaints.filter(
      (c) =>
        c.category === cat ||
        (cat === 'Others' && (c.category as string) === 'Other')
    ).length,
  }));

  // Breakdown by Ward
  const wardCounts = DEFAULT_WARDS.map((w) => ({
    name: w.name,
    code: w.code,
    count: complaints.filter((c) => c.ward === w.name).length,
  }));

  // CSV Export
  const exportComplaintsCSV = () => {
    const headers = [
      'Complaint ID',
      'Category',
      'Specified Issue',
      'Status',
      'Ward',
      'Address',
      'Citizen Name',
      'Citizen Phone',
      'Assigned Staff',
      'Created At',
      'Resolved At',
    ];
    const rows = complaints.map((c) => [
      `"${c.complaintId}"`,
      `"${c.category}"`,
      `"${c.otherIssue ? c.otherIssue.replace(/"/g, '""') : ''}"`,
      `"${c.status}"`,
      `"${c.ward}"`,
      `"${c.address.replace(/"/g, '""')}"`,
      `"${c.citizenName}"`,
      `"${c.citizenPhone}"`,
      `"${c.assignedStaffName || 'Unassigned'}"`,
      `"${new Date(c.createdAt).toISOString()}"`,
      `"${c.resolvedAt ? new Date(c.resolvedAt).toISOString() : ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ByteClean_Complaints_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleMarkerClick = async (marker: any) => {
    const matched = complaints.find((c) => c.complaintId === marker.complaintId || c.id === marker.id);
    if (matched) {
      setInspectComplaint(matched);
      const h = await getComplaintHistory(matched.complaintId);
      setHistory(h);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded border border-purple-200">
            Municipal Command Center
          </span>
          <h1 className="text-xl font-black text-gray-900 mt-1">
            Corporation Sanitation & Waste Operations
          </h1>
          <p className="text-xs text-gray-500">
            Real-time monitoring across all wards, staff dispatches, and citizen resolution statistics
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-export-csv"
            type="button"
            onClick={exportComplaintsCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-gray-700 rounded-xl transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('admin-complaints')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-xs transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Manage Ledger</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-medium text-gray-500">Total</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{totalComplaints}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs bg-amber-50/20">
          <span className="text-xs font-semibold text-amber-700">Pending</span>
          <p className="text-2xl font-black text-amber-800 mt-1">{pending}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-xs bg-blue-50/20">
          <span className="text-xs font-semibold text-blue-700">Assigned</span>
          <p className="text-2xl font-black text-blue-800 mt-1">{assigned}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-xs bg-indigo-50/20">
          <span className="text-xs font-semibold text-indigo-700">In Progress</span>
          <p className="text-2xl font-black text-indigo-800 mt-1">{inProgress}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/20">
          <span className="text-xs font-semibold text-emerald-700">Resolved</span>
          <p className="text-2xl font-black text-emerald-800 mt-1">{resolved}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-medium text-gray-500">Citizens</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{totalCitizens}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-medium text-gray-500">Staff Members</span>
          <p className="text-2xl font-black text-blue-800 mt-1">{totalStaff}</p>
        </div>
      </div>

      {/* Spatial Map Dashboard of Incidents with Real Google Maps */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-700" />
            Google Maps Municipal Grievance Tracking Map
          </h2>
          <p className="text-xs text-gray-500">
            Real-time interactive Google Map displaying citizen grievances with status-coded markers
          </p>
        </div>

        <AdminGoogleMap
          complaints={complaints}
          onSelectComplaint={async (complaint) => {
            setInspectComplaint(complaint);
            try {
              const h = await getComplaintHistory(complaint.complaintId);
              setHistory(h);
            } catch (err) {
              console.warn('History fetch err:', err);
            }
          }}
          heightClass="h-96"
        />
      </div>

      {/* Charts & Analytical Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Category Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <h3 className="text-sm font-bold text-gray-900 mb-1">Complaints by Category</h3>
          <p className="text-xs text-gray-500 mb-4">Volume distribution across grievance types</p>

          <div className="space-y-3">
            {categoryCounts.map((cat, idx) => {
              const pct = totalComplaints > 0 ? Math.round((cat.count / totalComplaints) * 100) : 0;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700">{cat.category}</span>
                    <span className="text-emerald-800 font-mono">
                      {cat.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ward Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <h3 className="text-sm font-bold text-gray-900 mb-1">Complaints by Municipal Ward</h3>
          <p className="text-xs text-gray-500 mb-4">Spatial load across municipal sectors</p>

          <div className="space-y-3">
            {wardCounts.map((w, idx) => {
              const pct = totalComplaints > 0 ? Math.round((w.count / totalComplaints) * 100) : 0;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-gray-700">
                      {w.code}: {w.name}
                    </span>
                    <span className="text-blue-800 font-mono">
                      {w.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Details modal when marker clicked */}
      {inspectComplaint && (
        <ComplaintDetailsModal
          complaint={inspectComplaint}
          history={history}
          onClose={() => setInspectComplaint(null)}
        />
      )}
    </div>
  );
};
