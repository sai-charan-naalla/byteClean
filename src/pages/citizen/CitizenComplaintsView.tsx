import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Search,
  Filter,
  PlusCircle,
  MapPin,
  Calendar,
  Clock,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  Navigation,
  ExternalLink,
  ShieldCheck,
  ImageIcon,
  Loader2,
  ChevronRight,
  Info,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { Complaint, ComplaintHistoryItem, EvidenceFile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { ComplaintDetailsModal } from '../../components/ComplaintDetailsModal';
import { getComplaintHistory } from '../../services/complaintService';
import { getGoogleMapsUrl } from '../../services/mapsConfig';

interface CitizenComplaintsViewProps {
  onNavigateToRaise: () => void;
}

export const CitizenComplaintsView: React.FC<CitizenComplaintsViewProps> = ({
  onNavigateToRaise,
}) => {
  const { profile, user, isDemoSession } = useAuth();
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Details Modal
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<ComplaintHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Image Preview Modal
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const currentUid = profile?.uid || user?.uid || '';
  const currentEmail = (profile?.email || user?.email || '').toLowerCase().trim();

  // Listen to Firestore complaints in real time
  useEffect(() => {
    const complaintsRef = collection(db, 'complaints');
    const unsubscribe = onSnapshot(
      complaintsRef,
      (snapshot) => {
        const list = snapshot.docs.map((doc) => {
          const data = doc.data() as Complaint;
          return { ...data, id: doc.id };
        });
        // Sort newest first
        list.sort((a, b) => b.createdAt - a.createdAt);
        setAllComplaints(list);
        setLoading(false);
      },
      (err) => {
        console.warn('Complaints subscription error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Strict citizen filtering:
  // Must ONLY show complaints filed by the currently logged-in citizen
  const citizenComplaints = allComplaints.filter((c) => {
    if (!c) return false;
    const cCitizenId = (c.citizenId || '').trim();
    const cEmail = ((c as any).citizenEmail || '').toLowerCase().trim();

    // 1. Match by UID
    if (currentUid && cCitizenId && cCitizenId === currentUid) {
      return true;
    }

    // 2. Match by Email
    if (currentEmail && cEmail && cEmail === currentEmail) {
      return true;
    }

    // 3. Demo mode citizen session check
    if (
      isDemoSession &&
      (cCitizenId === 'demo-citizen-uid' ||
        c.citizenName === 'Sai Charan (Citizen Demo)' ||
        (currentEmail === 'citizen@example.com' && c.citizenName?.toLowerCase().includes('citizen demo')))
    ) {
      return true;
    }

    return false;
  });

  // Filter by user search & status filter
  const filtered = citizenComplaints.filter((c) => {
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c?.complaintId || '').toLowerCase().includes(q) ||
      (c?.category || '').toLowerCase().includes(q) ||
      (c?.otherIssue || '').toLowerCase().includes(q) ||
      (c?.description || '').toLowerCase().includes(q) ||
      (c?.ward || '').toLowerCase().includes(q) ||
      (c?.address || '').toLowerCase().includes(q) ||
      ((c as any).title || '').toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenDetails = async (c: Complaint) => {
    setSelectedComplaint(c);
    setLoadingHistory(true);
    try {
      const history = await getComplaintHistory(c.complaintId);
      setSelectedHistory(history);
    } catch (err) {
      console.warn('Failed to load complaint history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Metrics for citizen overview
  const totalCount = citizenComplaints.length;
  const pendingCount = citizenComplaints.filter((c) => c.status === 'Pending').length;
  const inProgressCount = citizenComplaints.filter(
    (c) => c.status === 'In Progress' || c.status === 'Assigned'
  ).length;
  const resolvedCount = citizenComplaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
              Citizen Grievance Records
            </span>
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              Account: {profile?.name || user?.displayName || 'Citizen'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">
            My Filed Complaints
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Complete records and real-time remediation status of all grievances submitted under your account
          </p>
        </div>

        <button
          id="btn-raise-from-ledger"
          type="button"
          onClick={onNavigateToRaise}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs transition shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>+ Raise New Complaint</span>
        </button>
      </div>

      {/* Summary KPI Strip for Citizen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Total Filed</span>
          <p className="text-2xl font-black text-gray-900 mt-1">{totalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs bg-amber-50/20">
          <span className="text-xs font-semibold text-amber-700">Pending Review</span>
          <p className="text-2xl font-black text-amber-800 mt-1">{pendingCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-xs bg-indigo-50/20">
          <span className="text-xs font-semibold text-indigo-700">Under Action</span>
          <p className="text-2xl font-black text-indigo-800 mt-1">{inProgressCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs bg-emerald-50/20">
          <span className="text-xs font-semibold text-emerald-700">Resolved</span>
          <p className="text-2xl font-black text-emerald-800 mt-1">{resolvedCount}</p>
        </div>
      </div>

      {/* Complaints Ledger Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Filter Controls Header */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-gray-900">Complaints Register</h2>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              {citizenComplaints.length} Records
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative w-full sm:w-60">
              <input
                id="input-citizen-complaints-search"
                type="text"
                placeholder="Search by ID, category, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Status Filter */}
            <select
              id="select-citizen-complaints-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white font-medium focus:ring-2 focus:ring-emerald-600"
            >
              <option value="ALL">All Status ({citizenComplaints.length})</option>
              <option value="Pending">Pending</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Complaints Listing */}
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
            <span>Loading your complaints...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileSpreadsheet className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No Complaints Found</p>
            <p className="text-xs text-gray-500 mt-0.5 max-w-md mx-auto">
              {citizenComplaints.length === 0
                ? "You haven't filed any municipal sanitation complaints yet. Use the button below to report an issue in your locality."
                : 'No complaints match your current search and filter criteria.'}
            </p>
            {citizenComplaints.length === 0 && (
              <button
                type="button"
                onClick={onNavigateToRaise}
                className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-emerald-800 transition"
              >
                + Lodge First Grievance
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((c) => {
              const mapsUrl = getGoogleMapsUrl(
                c.location?.latitude || c.latitude,
                c.location?.longitude || c.longitude,
                c.location?.placeId
              );

              // Title or Subject
              const titleOrSubject =
                (c as any).title ||
                (c as any).subject ||
                (c.otherIssue ? `${c.category} (${c.otherIssue}) - ${c.ward}` : `${c.category} - ${c.ward}`);

              // Priority (if present)
              const priority = (c as any).priority;

              // Uploaded Citizen Evidence
              const citizenEvidence = c.citizenEvidence || [];
              const resolutionEvidence = c.resolutionEvidence || [];

              return (
                <article
                  key={c.id}
                  className="p-5 hover:bg-slate-50/70 transition space-y-3.5"
                >
                  {/* Top Bar: IDs, Status, Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-gray-900 bg-gray-100 px-2.5 py-0.5 rounded border border-gray-200">
                        {c.complaintId}
                      </span>
                      <StatusBadge status={c.status} />
                      <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                        {c.category}
                      </span>
                      {c.otherIssue && (
                        <span className="text-xs font-semibold text-emerald-900 bg-emerald-100/80 px-2.5 py-0.5 rounded border border-emerald-300">
                          Specified Issue: {c.otherIssue}
                        </span>
                      )}
                      {priority && (
                        <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Priority: {priority}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition"
                        title="View Location on Google Maps"
                      >
                        <Navigation className="w-3 h-3 text-emerald-600" />
                        <span>Google Maps</span>
                        <ExternalLink className="w-2.5 h-2.5 text-emerald-600" />
                      </a>

                      <button
                        type="button"
                        onClick={() => handleOpenDetails(c)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>
                    </div>
                  </div>

                  {/* Title / Subject */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {titleOrSubject}
                    </h3>
                    <p className="text-xs text-gray-700 mt-1 leading-relaxed whitespace-pre-wrap">
                      {c.description}
                    </p>
                  </div>

                  {/* Metadata Grid (Location, Dates, Assigned Staff) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-gray-200 text-xs">
                    {/* Location */}
                    <div>
                      <span className="text-gray-400 font-medium block text-[11px]">Location</span>
                      <span className="font-semibold text-gray-800 flex items-start gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{c.ward} • {c.address}</span>
                      </span>
                    </div>

                    {/* Submitted Date */}
                    <div>
                      <span className="text-gray-400 font-medium block text-[11px]">Date Submitted</span>
                      <span className="font-semibold text-gray-800 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>{new Date(c.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                      </span>
                    </div>

                    {/* Assigned Staff */}
                    <div>
                      <span className="text-gray-400 font-medium block text-[11px]">Assigned Staff</span>
                      <span className="font-semibold text-gray-800 flex items-center gap-1 mt-0.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        {c.assignedStaffName ? (
                          <span className="text-blue-900">{c.assignedStaffName}</span>
                        ) : (
                          <span className="text-gray-500 font-normal italic">Pending Assignment</span>
                        )}
                      </span>
                    </div>

                    {/* Last Updated */}
                    <div>
                      <span className="text-gray-400 font-medium block text-[11px]">Last Updated</span>
                      <span className="font-semibold text-gray-800 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>{new Date(c.updatedAt || c.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                      </span>
                    </div>
                  </div>

                  {/* Citizen Uploaded Evidence Attachments */}
                  {citizenEvidence.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-emerald-600" />
                        Uploaded Attachments ({citizenEvidence.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {citizenEvidence.map((f: EvidenceFile, idx: number) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                url: f.downloadURL,
                                title: `${c.complaintId} - Citizen Evidence ${idx + 1}`,
                              })
                            }
                            className="group relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 bg-gray-100 hover:border-emerald-500 transition shrink-0"
                          >
                            <img
                              src={f.downloadURL}
                              alt={f.fileName || `Citizen evidence ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center">
                              <Eye className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Resolution Details (if resolved) */}
                  {c.status === 'Resolved' && (
                    <div className="p-3.5 rounded-xl border bg-emerald-50/70 border-emerald-200 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Resolution Confirmation & Closure</span>
                        </div>
                        {c.resolvedAt && (
                          <span className="text-[11px] text-emerald-800 font-medium">
                            Closed: {new Date(c.resolvedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                          </span>
                        )}
                      </div>

                      <p className="text-emerald-950 leading-relaxed font-medium">
                        {c.resolutionDescription || 'Grievance inspected, remediated, and verified by municipal field sanitation unit.'}
                      </p>

                      {/* Resolution Proof Photos */}
                      {resolutionEvidence.length > 0 && (
                        <div className="pt-1">
                          <span className="text-[11px] font-bold text-emerald-900 block mb-1">
                            Field Officer Verification Proof:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {resolutionEvidence.map((f: EvidenceFile, idx: number) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setPreviewImage({
                                    url: f.downloadURL,
                                    title: `${c.complaintId} - Resolution Verification Proof`,
                                  })
                                }
                                className="group relative w-16 h-16 rounded-lg overflow-hidden border border-emerald-300 bg-white hover:border-emerald-600 transition shrink-0"
                              >
                                <img
                                  src={f.downloadURL}
                                  alt={f.fileName || 'Resolution evidence'}
                                  className="w-full h-full object-cover group-hover:scale-105 transition"
                                />
                                <div className="absolute inset-0 bg-emerald-900/0 group-hover:bg-emerald-900/20 transition flex items-center justify-center">
                                  <Eye className="w-3.5 h-3.5 text-white opacity-0 group-hover:opacity-100 transition" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Rejection notice if rejected */}
                  {c.status === 'Rejected' && c.rejectionReason && (
                    <div className="p-3 rounded-xl border bg-rose-50 border-rose-200 text-xs text-rose-900">
                      <span className="font-bold flex items-center gap-1 mb-0.5">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                        Rejection Reason:
                      </span>
                      <span>{c.rejectionReason}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Complaint Full Details Modal */}
      {selectedComplaint && (
        <ComplaintDetailsModal
          complaint={selectedComplaint}
          history={selectedHistory}
          onClose={() => setSelectedComplaint(null)}
        />
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-800">{previewImage.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center max-h-[70vh] overflow-hidden">
              <img
                src={previewImage.url}
                alt="Enlarged evidence preview"
                className="max-h-[65vh] w-auto object-contain rounded-lg shadow-lg"
              />
            </div>
            <div className="p-3 bg-gray-50 text-right">
              <a
                href={previewImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
              >
                <span>Open Full Size</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
