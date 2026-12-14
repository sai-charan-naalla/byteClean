import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  User,
  Mail,
  Phone,
  Building,
  Briefcase,
  Calendar,
  AlertCircle,
  RefreshCw,
  Eye,
} from 'lucide-react';
import {
  subscribeAdminRequests,
  approveAdminRequest,
  rejectAdminRequest,
} from '../../services/adminRequestService';
import { AdminRegistrationRequest } from '../../types';
import { useAuth } from '../../context/AuthContext';

export const AdminRequestsView: React.FC = () => {
  const { user, profile } = useAuth();
  const [requests, setRequests] = useState<AdminRegistrationRequest[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Rejection modal state
  const [rejectModalReq, setRejectModalReq] = useState<AdminRegistrationRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Details modal state
  const [selectedReq, setSelectedReq] = useState<AdminRegistrationRequest | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeAdminRequests((list) => {
      setRequests(list);
    });
    return () => unsubscribe();
  }, []);

  const handleApprove = async (req: AdminRegistrationRequest) => {
    if (!user) return;
    setIsProcessing(req.id);
    setFeedback(null);
    try {
      await approveAdminRequest(
        req.id,
        user.uid,
        profile?.name || user.displayName || 'Administrator'
      );
      setFeedback({
        type: 'success',
        message: `Admin access approved for ${req.name}. Their account is now activated as an Administrator.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to approve request. It may have already been reviewed.',
      });
    } finally {
      setIsProcessing(null);
    }
  };

  const handleOpenRejectModal = (req: AdminRegistrationRequest) => {
    setRejectModalReq(req);
    setRejectionReason('');
  };

  const handleConfirmReject = async () => {
    if (!rejectModalReq || !user) return;
    setIsProcessing(rejectModalReq.id);
    setFeedback(null);
    try {
      await rejectAdminRequest(
        rejectModalReq.id,
        user.uid,
        profile?.name || user.displayName || 'Administrator',
        rejectionReason
      );
      setFeedback({
        type: 'success',
        message: `Admin registration request for ${rejectModalReq.name} has been rejected.`,
      });
      setRejectModalReq(null);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to reject request. It may have already been reviewed.',
      });
    } finally {
      setIsProcessing(null);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const matchesFilter = filter === 'all' ? true : r.status === filter;
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (r?.name && r.name.toLowerCase().includes(q)) ||
      (r?.email && r.email.toLowerCase().includes(q)) ||
      (r?.department && r.department.toLowerCase().includes(q)) ||
      (r?.designation && r.designation.toLowerCase().includes(q));
    return matchesFilter && matchesSearch;
  });

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-xl bg-purple-100 text-purple-700">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-gray-900">Admin Registration Requests</h1>
          </div>
          <p className="text-sm text-gray-500">
            Review and authorize administrative credential requests submitted during registration.
          </p>
        </div>

        {/* Status Tab Counters */}
        <div className="flex items-center gap-2 bg-gray-100 p-1.5 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filter === 'pending'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('approved')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filter === 'approved'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            Approved ({approvedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('rejected')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filter === 'rejected'
                ? 'bg-white text-rose-700 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <XCircle className="w-3.5 h-3.5 text-rose-500" />
            Rejected ({rejectedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            All ({requests.length})
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between gap-3 text-sm animate-fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline hover:opacity-75"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-xs">
        <Search className="w-4 h-4 text-gray-400 ml-2 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by applicant name, email, department or designation..."
          className="w-full text-sm bg-transparent border-none outline-none text-gray-800 placeholder-gray-400"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1"
          >
            Clear
          </button>
        )}
      </div>

      {/* Requests Grid / Table */}
      {filteredRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 mx-auto mb-3">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-gray-900 mb-1">No requests found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {filter === 'pending'
              ? 'There are currently no pending administrator registration requests awaiting review.'
              : 'No administrator requests matched your search criteria.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRequests.map((req) => {
            const isPending = req.status === 'pending';
            const isApproved = req.status === 'approved';
            const isRejected = req.status === 'rejected';

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between hover:border-purple-200 transition-colors"
              >
                <div>
                  {/* Status header */}
                  <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-100">
                    <span className="text-[11px] font-mono text-gray-400">
                      {req.requestId || req.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isPending
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : isApproved
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {isPending && <Clock className="w-3 h-3" />}
                      {isApproved && <CheckCircle2 className="w-3 h-3" />}
                      {isRejected && <XCircle className="w-3 h-3" />}
                      {req.status ? req.status.toUpperCase() : 'PENDING'}
                    </span>
                  </div>

                  {/* Applicant Details */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        {(req.name || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 leading-tight">{req.name}</h4>
                        <p className="text-xs text-gray-500 font-mono mt-0.5">{req.email}</p>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs text-gray-600 mt-2">
                      <div className="flex items-center gap-2">
                        <Building className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{req.department || 'Solid Waste Management'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{req.designation || 'Administrative Officer'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>{req.phone || 'Not provided'}</span>
                      </div>
                      <div className="flex items-center gap-2 pt-1 border-t border-gray-200/60 text-[11px] text-gray-400">
                        <Calendar className="w-3 h-3 text-gray-400 shrink-0" />
                        <span>Submitted {new Date(req.createdAt).toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Reviewer Note */}
                    {(isApproved || isRejected) && (
                      <div
                        className={`text-[11px] p-2.5 rounded-lg mt-2 ${
                          isApproved
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        <p className="font-semibold">
                          Reviewed by: {req.reviewedByName || 'Admin'}
                        </p>
                        {req.reviewedAt && (
                          <p className="text-[10px] opacity-75">
                            {new Date(req.reviewedAt).toLocaleString()}
                          </p>
                        )}
                        {req.rejectionReason && (
                          <p className="mt-1 italic">"{req.rejectionReason}"</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApprove(req)}
                        disabled={isProcessing === req.id}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isProcessing === req.id ? 'Approving...' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRejectModal(req)}
                        disabled={isProcessing === req.id}
                        className="flex-1 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedReq(req)}
                      className="w-full py-2 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Details
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Confirmation Dialog */}
      {rejectModalReq && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-scale-in">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Decline Admin Registration</h3>
                <p className="text-xs text-gray-500">Applicant: {rejectModalReq.name}</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Reason for Rejection (Visible to Applicant)
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="E.g., Municipal authorization verification could not be confirmed..."
                rows={3}
                className="w-full p-3 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectModalReq(null)}
                className="py-2.5 px-4 rounded-xl border border-gray-300 text-gray-700 text-xs font-medium hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={isProcessing === rejectModalReq.id}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                {isProcessing === rejectModalReq.id ? 'Declining...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">Request Details</h3>
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="text-gray-400 hover:text-gray-600 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Applicant:</span>
                <span className="font-semibold text-gray-900">{selectedReq.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Email:</span>
                <span className="font-mono text-gray-900">{selectedReq.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Department:</span>
                <span className="text-gray-900">{selectedReq.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Designation:</span>
                <span className="text-gray-900">{selectedReq.designation}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Phone:</span>
                <span className="text-gray-900">{selectedReq.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Address:</span>
                <span className="text-gray-900">{selectedReq.address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status:</span>
                <span className="font-bold uppercase text-purple-700">{selectedReq.status}</span>
              </div>
              {selectedReq.reviewedByName && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Reviewed By:</span>
                  <span className="text-gray-900">{selectedReq.reviewedByName}</span>
                </div>
              )}
              {selectedReq.rejectionReason && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
                  <span className="font-bold block mb-1">Rejection Reason:</span>
                  <span>{selectedReq.rejectionReason}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedReq(null)}
              className="mt-6 w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
