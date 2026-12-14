import React, { useState } from 'react';
import {
  UserCheck,
  Building,
  AlertCircle,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import { Complaint, StaffProfile } from '../types';
import { assignStaffToComplaint } from '../services/complaintService';

interface AssignStaffModalProps {
  complaint: Complaint;
  staffList: StaffProfile[];
  adminName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const AssignStaffModal: React.FC<AssignStaffModalProps> = ({
  complaint,
  staffList,
  adminName,
  onClose,
  onSuccess,
}) => {
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    staffList.find((s) => s.ward === complaint.ward)?.id || staffList[0]?.id || ''
  );
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const staff = staffList.find((s) => s.id === selectedStaffId || s.staffId === selectedStaffId);
    if (!staff) {
      setErrorMessage('Please select a municipal staff officer.');
      return;
    }

    setLoading(true);
    try {
      await assignStaffToComplaint(complaint.id, staff, adminName);
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to assign staff.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-blue-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Assign Municipal Officer</h3>
              <p className="text-xs text-gray-500 font-mono">{complaint.complaintId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-600 flex items-center justify-center text-lg font-bold"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-gray-200 rounded-xl text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Ward:</span>
              <span className="font-bold text-gray-800">{complaint.ward}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Category:</span>
              <span className="font-bold text-gray-800">{complaint.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Current Status:</span>
              <span className="font-bold text-emerald-800">{complaint.status}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
              Select Field Officer *
            </label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
            >
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.staffId}) — {s.ward} [{s.department}]
                </option>
              ))}
            </select>
          </div>

          <p className="text-[11px] text-gray-500">
            Tip: Officers whose assigned ward matches <strong>{complaint.ward}</strong> are recommended first for faster dispatch.
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Assigning Officer...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Confirm Assignment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
