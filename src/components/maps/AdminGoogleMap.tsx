import React, { useState, useEffect } from 'react';
import {
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  User,
  Calendar,
  Layers,
  ExternalLink,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { DEFAULT_MAP_ID, DEFAULT_MUNICIPAL_CENTER, getGoogleMapsUrl } from '../../services/mapsConfig';
import { Complaint, ComplaintStatus } from '../../types';
import { StatusBadge } from '../StatusBadge';

interface AdminGoogleMapProps {
  complaints: Complaint[];
  onSelectComplaint: (complaint: Complaint) => void;
  heightClass?: string;
}

export const AdminGoogleMap: React.FC<AdminGoogleMapProps> = ({
  complaints,
  onSelectComplaint,
  heightClass = 'h-96',
}) => {
  const map = useMap();
  const apiStatus = useApiLoadingStatus();

  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');

  // Filter complaints based on status filter
  const filteredComplaints = complaints.filter((c) => {
    // Only display complaints with valid coordinates
    const lat = c.location?.latitude || c.latitude;
    const lng = c.location?.longitude || c.longitude;
    const hasValidCoords = typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng);
    if (!hasValidCoords) return false;

    if (statusFilter === 'All') return true;
    return c.status === statusFilter;
  });

  // Fit bounds when complaints change
  useEffect(() => {
    if (!map || filteredComplaints.length === 0 || typeof window === 'undefined' || !(window as any).google?.maps?.LatLngBounds) {
      return;
    }

    try {
      const bounds = new (window as any).google.maps.LatLngBounds();
      filteredComplaints.forEach((c) => {
        const lat = c.location?.latitude || c.latitude;
        const lng = c.location?.longitude || c.longitude;
        bounds.extend({ lat, lng });
      });
      map.fitBounds(bounds, { top: 40, right: 40, bottom: 40, left: 40 });
    } catch (err) {
      console.warn('Map bounds fit warning:', err);
    }
  }, [map, filteredComplaints.length, statusFilter]);

  const getMarkerPinTheme = (status: ComplaintStatus) => {
    switch (status) {
      case 'Resolved':
        return { background: '#059669', borderColor: '#064e3b', glyphColor: '#ffffff' };
      case 'In Progress':
        return { background: '#6366f1', borderColor: '#3730a3', glyphColor: '#ffffff' };
      case 'Assigned':
        return { background: '#2563eb', borderColor: '#1e40af', glyphColor: '#ffffff' };
      case 'Rejected':
        return { background: '#e11d48', borderColor: '#881337', glyphColor: '#ffffff' };
      case 'Pending':
      default:
        return { background: '#d97706', borderColor: '#92400e', glyphColor: '#ffffff' };
    }
  };

  const getCoordinates = (c: Complaint) => ({
    lat: c.location?.latitude || c.latitude,
    lng: c.location?.longitude || c.longitude,
  });

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-2">
        <p className="font-bold text-amber-900 text-sm">Google Maps GIS is temporarily unavailable.</p>
        <p className="text-xs text-amber-800">
          Complaint tabular management and analytical reporting are fully active below.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Map Control Bar & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          <Filter className="w-3.5 h-3.5 text-gray-500 mr-1" />
          {(['All', 'Pending', 'Assigned', 'In Progress', 'Resolved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              {st}
              <span className="ml-1 opacity-70">
                ({st === 'All' ? complaints.length : complaints.filter((c) => c.status === st).length})
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-gray-600 font-medium">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Pending
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Assigned
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> In Progress
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Resolved
          </span>
        </div>
      </div>

      {/* Real Google Map Container */}
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-slate-100`}
      >
        <Map
          mapId={DEFAULT_MAP_ID}
          defaultCenter={DEFAULT_MUNICIPAL_CENTER}
          defaultZoom={12}
          gestureHandling="greedy"
          disableDefaultUI={false}
          className="w-full h-full"
        >
          {filteredComplaints.map((complaint) => {
            const pos = getCoordinates(complaint);
            const theme = getMarkerPinTheme(complaint.status);
            return (
              <AdvancedMarker
                key={complaint.id || complaint.complaintId}
                position={pos}
                title={`${complaint.complaintId} - ${complaint.category}`}
                onClick={() => setSelectedComplaint(complaint)}
              >
                <Pin
                  background={theme.background}
                  borderColor={theme.borderColor}
                  glyphColor={theme.glyphColor}
                  scale={selectedComplaint?.id === complaint.id ? 1.3 : 1.05}
                />
              </AdvancedMarker>
            );
          })}

          {selectedComplaint && (
            <InfoWindow
              position={getCoordinates(selectedComplaint)}
              onCloseClick={() => setSelectedComplaint(null)}
              maxWidth={320}
            >
              <div className="p-1 space-y-2 text-gray-800">
                <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-1.5">
                  <span className="font-mono font-bold text-xs text-emerald-900">
                    {selectedComplaint.complaintId}
                  </span>
                  <StatusBadge status={selectedComplaint.status} />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="font-bold text-xs text-gray-900 leading-snug">
                      {selectedComplaint.category}
                    </h4>
                    {selectedComplaint.otherIssue && (
                      <span className="text-[10px] font-semibold text-emerald-900 bg-emerald-100 px-1.5 py-0.5 rounded">
                        Issue: {selectedComplaint.otherIssue}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
                    {selectedComplaint.description}
                  </p>
                </div>

                <div className="space-y-1 text-[11px] text-gray-600 border-t border-gray-100 pt-1.5">
                  <div className="flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">
                      {selectedComplaint.location?.address || selectedComplaint.address}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-gray-500">
                    <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Staff: </span>
                    <strong className="text-gray-700">
                      {selectedComplaint.assignedStaffName || 'Unassigned'}
                    </strong>
                  </div>

                  <div className="flex items-center gap-1 text-gray-400">
                    <Calendar className="w-3 h-3 shrink-0" />
                    <span>{new Date(selectedComplaint.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2 border-t border-gray-100">
                  <a
                    href={getGoogleMapsUrl(
                      getCoordinates(selectedComplaint).lat,
                      getCoordinates(selectedComplaint).lng,
                      selectedComplaint.location?.placeId
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-gray-500 hover:text-emerald-700 flex items-center gap-1"
                  >
                    <span>Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onSelectComplaint(selectedComplaint)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg transition shadow-xs"
                  >
                    <span>View Complaint</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </InfoWindow>
          )}
        </Map>
      </div>
    </div>
  );
};
