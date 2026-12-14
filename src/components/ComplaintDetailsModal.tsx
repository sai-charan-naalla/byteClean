import React from 'react';
import {
  MapPin,
  Calendar,
  UserCheck,
  Building,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  FileText,
  Eye,
  ArrowLeft,
} from 'lucide-react';
import { Complaint, ComplaintHistoryItem, EvidenceFile } from '../types';
import { StatusBadge } from './StatusBadge';
import { GoogleMapViewer } from './maps/GoogleMapViewer';

interface ComplaintDetailsModalProps {
  complaint: Complaint;
  history: ComplaintHistoryItem[];
  onClose: () => void;
  onActionPrompt?: () => void;
  actionButtonLabel?: string;
}

export const ComplaintDetailsModal: React.FC<ComplaintDetailsModalProps> = ({
  complaint,
  history,
  onClose,
  onActionPrompt,
  actionButtonLabel,
}) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200 transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-gray-900 font-mono">
                  {complaint.complaintId}
                </h3>
                <StatusBadge status={complaint.status} />
              </div>
              <p className="text-xs text-gray-500">
                Lodge Date: {new Date(complaint.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onActionPrompt && actionButtonLabel && (
              <button
                type="button"
                onClick={onActionPrompt}
                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg shadow-xs transition"
              >
                {actionButtonLabel}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200 flex items-center justify-center text-lg font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Key Overview Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-gray-200 text-xs">
            <div>
              <span className="text-gray-400 font-medium">Category</span>
              <p className="font-bold text-gray-800 mt-0.5">{complaint.category}</p>
              {complaint.otherIssue && (
                <p className="text-xs text-emerald-800 font-semibold mt-1">
                  Specified Issue: <span className="font-normal text-gray-800">{complaint.otherIssue}</span>
                </p>
              )}
            </div>
            <div>
              <span className="text-gray-400 font-medium">Ward / Sector</span>
              <p className="font-bold text-gray-800 mt-0.5">{complaint.ward}</p>
            </div>
            <div>
              <span className="text-gray-400 font-medium">Assigned Officer</span>
              <p className="font-bold text-emerald-800 mt-0.5">
                {complaint.assignedStaffName || 'Pending Assignment'}
              </p>
            </div>
          </div>

          {/* Specified Custom Issue (if Others category) */}
          {complaint.otherIssue && (
            <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs space-y-1">
              <span className="text-emerald-900 font-bold uppercase tracking-wider text-[11px] block">
                Specified Issue Details
              </span>
              <p className="text-sm font-semibold text-emerald-950">
                {complaint.otherIssue}
              </p>
            </div>
          )}

          {/* Grievance Description */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
              Citizen Grievance Description
            </h4>
            <div className="p-3.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-800 leading-relaxed">
              {complaint.description}
            </div>
            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>{complaint.address}</span>
            </p>
          </div>

          {/* Real Google Map of Incident */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span>Google Maps Incident Location</span>
              {complaint.ward && (
                <span className="text-[11px] font-normal text-gray-500 lowercase">
                  assigned zone: {complaint.ward}
                </span>
              )}
            </h4>
            <GoogleMapViewer
              latitude={complaint.location?.latitude || complaint.latitude}
              longitude={complaint.location?.longitude || complaint.longitude}
              address={complaint.location?.address || complaint.address}
              placeId={complaint.location?.placeId}
              status={complaint.status}
              complaintId={complaint.complaintId}
              category={complaint.category}
              heightClass="h-56"
            />
          </div>

          {/* Evidence Photos (Citizen vs Resolution Separated) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Citizen Evidence */}
            <div className="border border-gray-200 rounded-xl p-3.5 bg-gray-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Citizen Incident Evidence
                </span>
                <span className="text-[11px] text-gray-500">
                  {complaint.citizenEvidence?.length || 0} file(s)
                </span>
              </div>

              {complaint.citizenEvidence && complaint.citizenEvidence.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {complaint.citizenEvidence.map((f: EvidenceFile, idx: number) => (
                    <a
                      key={idx}
                      href={f.downloadURL}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative rounded-lg overflow-hidden border border-gray-200 bg-white block aspect-4/3"
                    >
                      {f.fileType.startsWith('image/') ? (
                        <img
                          src={f.downloadURL}
                          alt={f.fileName}
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center text-rose-600">
                          <FileText className="w-6 h-6 mb-1" />
                          <span className="text-[10px] truncate max-w-full">{f.fileName}</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold">
                        <Eye className="w-4 h-4 mr-1" /> View
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic py-2">No citizen photos uploaded.</p>
              )}
            </div>

            {/* Staff Resolution Evidence */}
            <div className="border border-gray-200 rounded-xl p-3.5 bg-gray-50/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Staff Resolution Evidence
                </span>
                <span className="text-[11px] text-gray-500">
                  {complaint.resolutionEvidence?.length || 0} file(s)
                </span>
              </div>

              {complaint.resolutionDescription && (
                <div className="mb-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  <p className="font-semibold">Resolution Notes:</p>
                  <p className="mt-0.5">{complaint.resolutionDescription}</p>
                </div>
              )}

              {complaint.resolutionEvidence && complaint.resolutionEvidence.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {complaint.resolutionEvidence.map((f: EvidenceFile, idx: number) => (
                    <a
                      key={idx}
                      href={f.downloadURL}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative rounded-lg overflow-hidden border border-gray-200 bg-white block aspect-4/3"
                    >
                      {f.fileType.startsWith('image/') ? (
                        <img
                          src={f.downloadURL}
                          alt={f.fileName}
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center text-rose-600">
                          <FileText className="w-6 h-6 mb-1" />
                          <span className="text-[10px] truncate max-w-full">{f.fileName}</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold">
                        <Eye className="w-4 h-4 mr-1" /> View
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic py-2">
                  {complaint.status === 'Resolved'
                    ? 'Resolution logged without attachments'
                    : 'Remediation proof will appear here once resolved by staff.'}
                </p>
              )}
            </div>
          </div>

          {/* Audit History Timeline */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
              Action & Audit Timeline
            </h4>
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
              {history.map((item, idx) => (
                <div key={idx} className="relative text-xs">
                  <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-emerald-600 border-2 border-white shadow-xs" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900">{item.action}</span>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-gray-600 mt-0.5">{item.description}</p>
                    <p className="text-[11px] text-emerald-800 font-medium mt-0.5">
                      By: {item.performedBy} ({item.performedByRole})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <div className="text-[11px] text-gray-500">
            Citizen Contact: {complaint.citizenName} {complaint.citizenPhone ? `(${complaint.citizenPhone})` : ''}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-semibold rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
