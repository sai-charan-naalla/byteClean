import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Search,
  Filter,
  UserCheck,
  Eye,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  Trash2,
  XCircle,
} from 'lucide-react';
import { collection, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Complaint, ComplaintHistoryItem, StaffProfile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { AssignStaffModal } from '../../components/AssignStaffModal';
import {
  getComplaintHistory,
  updateComplaintStatus,
} from '../../services/complaintService';
import { getAllStaff, DEFAULT_WARDS } from '../../services/staffService';
import { useAuth } from '../../context/AuthContext';

export const AdminComplaintManagement: React.FC = () => {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modals
  const [detailsComplaint, setDetailsComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<ComplaintHistoryItem[]>([]);
  const [assignTargetComplaint, setAssignTargetComplaint] = useState<Complaint | null>(null);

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

    getAllStaff().then(setStaffList);

    return () => unsubComplaints();
  }, []);

  const handleOpenDetails = async (c: Complaint) => {
    setDetailsComplaint(c);
    try {
      const h = await getComplaintHistory(c.complaintId);
      setHistory(h);
    } catch (err) {
      console.warn('History load error:', err);
    }
  };

  const handleReject = async (c: Complaint) => {
    const reason = prompt('Please provide reason for rejecting this complaint:');
    if (reason) {
      await updateComplaintStatus(c.id, 'Rejected', profile?.name || 'Admin', 'admin', reason);
    }
  };

  const handleDeleteComplaint = async (id: string) => {
    if (confirm('Permanently delete this complaint record from system?')) {
      await deleteDoc(doc(db, 'complaints', id));
    }
  };

  const filtered = complaints.filter((c) => {
    const q = (search || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c?.complaintId || '').toLowerCase().includes(q) ||
      (c?.citizenName || '').toLowerCase().includes(q) ||
      (c?.category || '').toLowerCase().includes(q) ||
      (c?.otherIssue || '').toLowerCase().includes(q) ||
      (c?.description || '').toLowerCase().includes(q) ||
      (c?.address || '').toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const matchesWard = wardFilter === 'ALL' || c.ward === wardFilter;
    const matchesCategory = categoryFilter === 'ALL' || c.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesWard && matchesCategory;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
              Comprehensive Municipal Complaint Ledger
            </h2>
            <p className="text-xs text-gray-500">
              Audit complaints, map officers, track photographic evidence & resolve grievances
            </p>
          </div>

          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            {filtered.length} Total Records
          </span>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-4">
          <div className="relative sm:col-span-1">
            <input
              id="input-admin-search"
              type="text"
              placeholder="Search ID, citizen, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-emerald-600"
          >
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Rejected">Rejected</option>
          </select>

          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-emerald-600"
          >
            <option value="ALL">All Municipal Wards</option>
            {DEFAULT_WARDS.map((w) => (
              <option key={w.id} value={w.name}>
                {w.code}: {w.name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-emerald-600"
          >
            <option value="ALL">All Categories</option>
            <option value="Garbage Dump">Garbage Dump</option>
            <option value="Overflowing Dustbin">Overflowing Dustbin</option>
            <option value="Waste Collection Not Done">Waste Collection Not Done</option>
            <option value="Roadside Garbage">Roadside Garbage</option>
            <option value="Plastic Waste">Plastic Waste</option>
            <option value="Drainage/Waste Issue">Drainage/Waste Issue</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Complaint Ledger Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200">
                <th className="py-3 px-4">Ticket ID</th>
                <th className="py-3 px-4">Category & Details</th>
                <th className="py-3 px-4">Citizen Info</th>
                <th className="py-3 px-4">Ward Location</th>
                <th className="py-3 px-4">Assigned Staff</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">
                    No complaints match current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                        {c.complaintId}
                      </span>
                      <div className="text-[10px] text-gray-400 mt-1">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                          {c.category}
                        </span>
                        {c.otherIssue && (
                          <span className="font-semibold text-emerald-900 bg-emerald-100/80 px-2 py-0.5 rounded text-[11px]">
                            Issue: {c.otherIssue}
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 truncate mt-1" title={c.description}>
                        {c.description}
                      </p>
                      <div className="text-[10px] text-gray-400">
                        {c.citizenEvidence?.length || 0} citizen file(s) •{' '}
                        {c.resolutionEvidence?.length || 0} resolution file(s)
                      </div>
                    </td>

                    <td className="py-3 px-4 text-gray-700">
                      <div className="font-semibold">{c.citizenName}</div>
                      <div className="text-gray-400 font-mono">{c.citizenPhone || '—'}</div>
                    </td>

                    <td className="py-3 px-4 text-gray-600">
                      <div className="font-medium text-gray-800">{c.ward}</div>
                      <div className="text-[11px] text-gray-400 truncate max-w-[180px]">
                        {c.address}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {c.assignedStaffName ? (
                        <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {c.assignedStaffName}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Unassigned
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={c.status} />
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(c)}
                          className="p-1.5 text-gray-600 hover:text-emerald-800 hover:bg-emerald-50 rounded transition"
                          title="View complete ticket & evidence"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setAssignTargetComplaint(c)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="Assign or reassign officer"
                        >
                          <UserCheck className="w-4 h-4" />
                        </button>

                        {c.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleReject(c)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition"
                            title="Reject ticket with reason"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteComplaint(c.id)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                          title="Delete complaint"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      {detailsComplaint && (
        <ComplaintDetailsModal
          complaint={detailsComplaint}
          history={history}
          onClose={() => setDetailsComplaint(null)}
          actionButtonLabel="Reassign Officer"
          onActionPrompt={() => {
            const target = detailsComplaint;
            setDetailsComplaint(null);
            setAssignTargetComplaint(target);
          }}
        />
      )}

      {/* Assign Staff Modal */}
      {assignTargetComplaint && (
        <AssignStaffModal
          complaint={assignTargetComplaint}
          staffList={staffList}
          adminName={profile?.name || 'Administrator'}
          onClose={() => setAssignTargetComplaint(null)}
          onSuccess={() => setAssignTargetComplaint(null)}
        />
      )}
    </div>
  );
};
