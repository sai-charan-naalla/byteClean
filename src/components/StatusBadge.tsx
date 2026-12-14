import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  UserCheck,
} from 'lucide-react';
import { ComplaintStatus } from '../types';

export const StatusBadge: React.FC<{ status?: ComplaintStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const safeId = (status || 'unknown').toLowerCase().replace(/\s+/g, '-');
  switch (status) {
    case 'Pending':
      return (
        <span
          id={`badge-status-${safeId}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-500" />
          Pending
        </span>
      );
    case 'Assigned':
      return (
        <span
          id={`badge-status-${safeId}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 ${className}`}
        >
          <UserCheck className="w-3.5 h-3.5 text-blue-500" />
          Assigned
        </span>
      );
    case 'In Progress':
      return (
        <span
          id={`badge-status-${safeId}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 animate-pulse ${className}`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-indigo-500" />
          In Progress
        </span>
      );
    case 'Resolved':
      return (
        <span
          id={`badge-status-${safeId}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          Resolved
        </span>
      );
    case 'Rejected':
      return (
        <span
          id={`badge-status-${safeId}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 ${className}`}
        >
          <XCircle className="w-3.5 h-3.5 text-rose-500" />
          Rejected
        </span>
      );
    default:
      return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 ${className}`}>
          {status || 'Unknown'}
        </span>
      );
  }
};
