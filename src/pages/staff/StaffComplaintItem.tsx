import React from 'react';
import {
  MapPin,
  Calendar,
  Eye,
  FileCheck,
  Play,
  CheckCircle2,
  Navigation,
  ExternalLink,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { Complaint } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { getGoogleMapsUrl } from '../../services/mapsConfig';

interface StaffComplaintItemProps {
  complaint: Complaint;
  activeWard: string;
  isAssignedToMe: boolean;
  onOpenDetails: (c: Complaint) => void;
  onStartWork?: (c: Complaint) => void;
  onResolve?: (c: Complaint) => void;
  onClaim?: (c: Complaint) => void;
}

export const StaffComplaintItem: React.FC<StaffComplaintItemProps> = ({
  complaint: c,
  activeWard,
  isAssignedToMe,
  onOpenDetails,
  onStartWork,
  onResolve,
  onClaim,
}) => {
  const isMyArea = c.ward === activeWard;
  const isUnassigned = !c.assignedStaffId || c.status === 'Pending';

  return (
    <div
      key={c.id}
      className={`p-4 transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        isMyArea ? 'bg-white hover:bg-blue-50/20' : 'bg-gray-50/50 hover:bg-gray-100/50'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 mb-1.5">
          <span className="font-mono text-xs font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
            {c.complaintId}
          </span>
          <StatusBadge status={c.status} />
          <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
            {c.category}
          </span>
          {c.otherIssue && (
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
              Specified Issue: {c.otherIssue}
            </span>
          )}

          {/* Area Match Tag */}
          {isMyArea ? (
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-600" />
              <span>Your Area: {c.ward}</span>
            </span>
          ) : (
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded flex items-center gap-1">
              <MapPin className="w-3 h-3 text-gray-400" />
              <span>{c.ward}</span>
            </span>
          )}

          {/* Assignment Indicator */}
          {isAssignedToMe ? (
            <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 flex items-center gap-1">
              <Check className="w-3 h-3 text-indigo-600" />
              <span>Assigned to You</span>
            </span>
          ) : c.assignedStaffName ? (
            <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
              Officer: {c.assignedStaffName}
            </span>
          ) : (
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Unassigned
            </span>
          )}
        </div>

        <p className="text-xs font-medium text-gray-800 line-clamp-2">
          {c.description}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500 mt-2">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-emerald-600" />
            {c.address}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3 text-gray-400" />
            Reported: {new Date(c.createdAt).toLocaleDateString()}
          </span>
          <span>
            Citizen: {c.citizenName} {c.citizenPhone ? `(${c.citizenPhone})` : ''}
          </span>
        </div>
      </div>

      {/* Workflow Actions for Staff */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          id={`btn-staff-maps-${c.complaintId}`}
          href={getGoogleMapsUrl(
            c.location?.latitude || c.latitude,
            c.location?.longitude || c.longitude,
            c.location?.placeId
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition"
          title="Open in Google Maps"
        >
          <Navigation className="w-3.5 h-3.5 text-emerald-600" />
          <span>Maps</span>
          <ExternalLink className="w-2.5 h-2.5 text-emerald-600" />
        </a>

        <button
          id={`btn-staff-view-${c.complaintId}`}
          type="button"
          onClick={() => onOpenDetails(c)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Details</span>
        </button>

        {/* Claim / Map to Me button if unassigned or in this area */}
        {(isUnassigned || !isAssignedToMe) && onClaim && (
          <button
            id={`btn-claim-${c.complaintId}`}
            type="button"
            onClick={() => onClaim(c)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 rounded-lg transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Map to Me</span>
          </button>
        )}

        {/* Start Work Action (Assigned -> In Progress) */}
        {(c.status === 'Assigned' || c.status === 'Pending') && isAssignedToMe && onStartWork && (
          <button
            id={`btn-start-work-${c.complaintId}`}
            type="button"
            onClick={() => onStartWork(c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs transition"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Start Work</span>
          </button>
        )}

        {/* Resolve Action */}
        {(c.status === 'In Progress' || c.status === 'Assigned') && isAssignedToMe && onResolve && (
          <button
            id={`btn-resolve-issue-${c.complaintId}`}
            type="button"
            onClick={() => onResolve(c)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg shadow-xs transition"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Resolve Issue</span>
          </button>
        )}

        {c.status === 'Resolved' && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Closed
          </span>
        )}
      </div>
    </div>
  );
};
