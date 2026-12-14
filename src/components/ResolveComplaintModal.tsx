import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileCheck,
  Building,
} from 'lucide-react';
import { Complaint, EvidenceFile } from '../types';
import { staffResolveComplaint } from '../services/complaintService';
import { EvidenceUploader } from './EvidenceUploader';

interface ResolveComplaintModalProps {
  complaint: Complaint;
  staffName: string;
  staffId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const ResolveComplaintModal: React.FC<ResolveComplaintModalProps> = ({
  complaint,
  staffName,
  staffId,
  onClose,
  onSuccess,
}) => {
  const [description, setDescription] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!description.trim()) {
      setErrorMessage('Please describe the cleanup and sanitation actions taken.');
      return;
    }

    setLoading(true);
    try {
      await staffResolveComplaint(
        complaint.id,
        staffName,
        staffId,
        description.trim(),
        evidenceFiles
      );
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit resolution. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-emerald-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Resolve Complaint</h3>
              <p className="text-xs text-gray-500 font-mono">{complaint.complaintId} • {complaint.ward}</p>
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Grievance reminder */}
          <div className="p-3 bg-slate-50 border border-gray-200 rounded-xl text-xs text-gray-700">
            <span className="font-bold text-gray-900 block mb-1">Original Grievance:</span>
            <p className="text-gray-600">{complaint.description}</p>
            <p className="text-gray-400 mt-1">{complaint.address}</p>
          </div>

          {/* Work Description */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1.5">
              Resolution Summary & Action Taken *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Garbage accumulation cleared with Sanitation Truck #04. Bleaching powder sprayed across the perimeter and sidewalk sanitized."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none leading-relaxed"
            />
          </div>

          {/* Resolution Proof Uploader */}
          <div>
            <EvidenceUploader
              label="Upload Remediation Photos (Before / After Proof)"
              helperText="Upload clean area pictures or work completion slips"
              files={evidenceFiles}
              onChange={setEvidenceFiles}
              storageBasePath={`evidence/staff/${staffId}/${complaint.complaintId}`}
              uploadedBy={staffName}
              disabled={loading}
            />
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
            <strong>Note:</strong> Once resolved, the citizen will receive an immediate resolution notice and the ticket status will be marked <strong>Resolved</strong>.
          </div>

          {/* Footer actions */}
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
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Resolution...</span>
                </>
              ) : (
                <>
                  <FileCheck className="w-4 h-4" />
                  <span>Confirm Issue Resolved</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
