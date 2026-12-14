import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  UserX,
  UserCheck,
  Calendar,
  FileSpreadsheet,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { UserProfile, Complaint } from '../../types';
import { updateUserStatus } from '../../services/authService';

export const AdminPeopleManagement: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'active' | 'deactivated'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen to users
    const usersRef = collection(db, 'users');
    const unsubUsers = onSnapshot(usersRef, (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as UserProfile;
        return {
          ...data,
          uid: data.uid || d.id,
        };
      });
      setUsers(list);
      setLoading(false);
    });

    // Listen to complaints to calculate count per citizen
    const complaintsRef = collection(db, 'complaints');
    const unsubComplaints = onSnapshot(complaintsRef, (snap) => {
      const list = snap.docs.map((d) => d.data() as Complaint);
      setComplaints(list);
    });

    return () => {
      unsubUsers();
      unsubComplaints();
    };
  }, []);

  const handleToggleStatus = async (user: UserProfile) => {
    const nextStatus = user.status === 'active' ? 'deactivated' : 'active';
    try {
      await updateUserStatus(user.uid, nextStatus);
    } catch (err) {
      alert('Error updating user status.');
    }
  };

  const filtered = users.filter((u) => {
    const q = (search || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (u?.name || '').toLowerCase().includes(q) ||
      (u?.email || '').toLowerCase().includes(q) ||
      (u?.phone || '').includes(search || '') ||
      (u?.address && u.address.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            Citizen Directory Management
          </h2>
          <p className="text-xs text-gray-500">
            Monitor registered citizens, their complaints history, and account status
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <input
              type="text"
              placeholder="Search citizens by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-emerald-600"
          >
            <option value="ALL">All Status</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200">
              <th className="py-3 px-4">Citizen Name</th>
              <th className="py-3 px-4">Email / Phone</th>
              <th className="py-3 px-4">Address / Ward</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4 text-center">Complaints</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-gray-400">
                  No citizens found.
                </td>
              </tr>
            ) : (
              filtered.map((u, idx) => {
                const userComplaints = complaints.filter((c) => c.citizenId === u.uid || c.citizenName === u.name);
                const uniqueKey = u.uid ? `${u.uid}-${idx}` : `${u.email || 'citizen'}-${idx}`;
                return (
                  <tr key={uniqueKey} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900">{u.name}</div>
                      <div className="text-[10px] text-gray-400">
                        Joined: {new Date(u.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-700">
                      <div>{u.email}</div>
                      <div className="text-gray-400 font-mono">{u.phone || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 max-w-xs truncate">
                      {u.address || 'Central Zone'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        u.role === 'admin' ? 'bg-purple-100 text-purple-800' : u.role === 'staff' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {userComplaints.length}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {u.status === 'active' ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                            u.status === 'active'
                              ? 'text-rose-700 hover:bg-rose-50 border border-rose-200'
                              : 'text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
                          }`}
                        >
                          {u.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
