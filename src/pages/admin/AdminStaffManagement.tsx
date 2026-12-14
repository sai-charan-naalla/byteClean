import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Building,
  UserCheck,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { StaffProfile, Complaint } from '../../types';
import {
  DEFAULT_WARDS,
  addStaffMember,
  updateStaffMember,
  deleteStaffMember,
} from '../../services/staffService';
import { mapPendingWardComplaintsToStaff } from '../../services/complaintService';

export const AdminStaffManagement: React.FC = () => {
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffProfile | null>(null);

  // Form states
  const [staffId, setStaffId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Sanitation & Solid Waste');
  const [designation, setDesignation] = useState('Sanitary Inspector');
  const [ward, setWard] = useState(DEFAULT_WARDS[0].name);

  useEffect(() => {
    const staffRef = collection(db, 'staff');
    const unsubStaff = onSnapshot(staffRef, (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as StaffProfile;
        return { ...data, id: d.id };
      });
      setStaffList(list);
    });

    const complaintsRef = collection(db, 'complaints');
    const unsubComplaints = onSnapshot(complaintsRef, (snap) => {
      const list = snap.docs.map((d) => d.data() as Complaint);
      setComplaints(list);
    });

    return () => {
      unsubStaff();
      unsubComplaints();
    };
  }, []);

  const openAddModal = () => {
    setEditingStaff(null);
    const nextNum = String(staffList.length + 1).padStart(3, '0');
    setStaffId(`STF-${nextNum}`);
    setName('');
    setEmail('');
    setPhone('+91 ');
    setDepartment('Sanitation & Solid Waste');
    setDesignation('Field Sanitary Inspector');
    setWard(DEFAULT_WARDS[0].name);
    setModalOpen(true);
  };

  const openEditModal = (s: StaffProfile) => {
    setEditingStaff(s);
    setStaffId(s.staffId);
    setName(s.name);
    setEmail(s.email);
    setPhone(s.phone);
    setDepartment(s.department);
    setDesignation(s.designation);
    setWard(s.ward);
    setModalOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStaff) {
      await updateStaffMember(editingStaff.id, {
        staffId,
        name,
        email,
        phone,
        department,
        designation,
        ward,
      });
      await mapPendingWardComplaintsToStaff(ward, {
        ...editingStaff,
        staffId,
        name,
        email,
        phone,
        ward,
        department,
        designation,
      });
    } else {
      const added = await addStaffMember({
        staffId,
        name,
        email,
        phone,
        department,
        designation,
        ward,
        status: 'active',
      });
      await mapPendingWardComplaintsToStaff(ward, added);
    }
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this staff profile?')) {
      await deleteStaffMember(id);
    }
  };

  const filtered = staffList.filter((s) => {
    const q = (search || '').toLowerCase().trim();
    return (
      !q ||
      (s?.name || '').toLowerCase().includes(q) ||
      (s?.staffId || '').toLowerCase().includes(q) ||
      (s?.ward || '').toLowerCase().includes(q) ||
      (s?.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-blue-700" />
            Municipal Sanitation Staff Management
          </h2>
          <p className="text-xs text-gray-500">
            Provision field officers, designate ward allocations, and monitor workload
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <input
              type="text"
              placeholder="Search staff..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200">
              <th className="py-3 px-4">Staff ID / Name</th>
              <th className="py-3 px-4">Department & Designation</th>
              <th className="py-3 px-4">Assigned Ward</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4 text-center">Workload (Assigned / Resolved)</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((s) => {
              const assignedCount = complaints.filter((c) => c.assignedStaffId === s.staffId && c.status !== 'Resolved').length;
              const resolvedCount = complaints.filter((c) => c.assignedStaffId === s.staffId && c.status === 'Resolved').length;

              return (
                <tr key={s.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {s.staffId}
                    </span>
                    <div className="font-bold text-gray-900 mt-1">{s.name}</div>
                  </td>
                  <td className="py-3.5 px-4 text-gray-700">
                    <div className="font-medium text-gray-900">{s.designation}</div>
                    <div className="text-gray-400 text-[11px]">{s.department}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {s.ward}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gray-600">
                    <div>{s.email}</div>
                    <div className="font-mono text-gray-400">{s.phone}</div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-flex items-center gap-2">
                      <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200" title="Active Assigned">
                        {assignedCount} Active
                      </span>
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200" title="Resolved">
                        {resolvedCount} Done
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" />
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        className="p-1.5 text-gray-500 hover:text-blue-700 hover:bg-blue-50 rounded transition"
                        title="Edit staff details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                        title="Remove staff"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              {editingStaff ? 'Edit Municipal Officer Profile' : 'Register New Municipal Staff'}
            </h3>

            <form onSubmit={handleSaveStaff} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Staff ID</label>
                  <input
                    type="text"
                    required
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ravi Kumar"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="officer@byteclean.gov"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Assigned Ward Sector</label>
                <select
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-600 bg-white"
                >
                  {DEFAULT_WARDS.map((w) => (
                    <option key={w.id} value={w.name}>
                      {w.name} ({w.zone} Zone)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-700 text-white text-xs font-bold rounded-xl hover:bg-blue-800"
                >
                  Save Staff Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
