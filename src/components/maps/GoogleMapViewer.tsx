import React from 'react';
import {
  Map,
  AdvancedMarker,
  Pin,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink, Navigation, AlertCircle } from 'lucide-react';
import { DEFAULT_MAP_ID, getGoogleMapsUrl } from '../../services/mapsConfig';
import { ComplaintStatus } from '../../types';

interface GoogleMapViewerProps {
  latitude: number;
  longitude: number;
  address?: string;
  placeId?: string;
  status?: ComplaintStatus | string;
  complaintId?: string;
  category?: string;
  heightClass?: string;
  zoom?: number;
}

export const GoogleMapViewer: React.FC<GoogleMapViewerProps> = ({
  latitude,
  longitude,
  address,
  placeId,
  status = 'Pending',
  complaintId,
  category,
  heightClass = 'h-56',
  zoom = 15,
}) => {
  const apiStatus = useApiLoadingStatus();
  const position = { lat: latitude, lng: longitude };

  // Status-colored pin theme
  const getPinTheme = () => {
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

  const pinTheme = getPinTheme();
  const mapsUrl = getGoogleMapsUrl(latitude, longitude, placeId);

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="p-4 bg-slate-50 border border-gray-200 rounded-xl space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>Incident Location</span>
          </span>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <p className="text-xs text-gray-800 font-medium">{address || 'No address text available'}</p>
        <p className="text-[11px] text-gray-500 font-mono">
          {latitude.toFixed(6)}° N, {longitude.toFixed(6)}° E
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-slate-100`}
      >
        <Map
          mapId={DEFAULT_MAP_ID}
          defaultCenter={position}
          center={position}
          defaultZoom={zoom}
          gestureHandling="greedy"
          disableDefaultUI={false}
          className="w-full h-full"
        >
          <AdvancedMarker position={position}>
            <Pin
              background={pinTheme.background}
              borderColor={pinTheme.borderColor}
              glyphColor={pinTheme.glyphColor}
              scale={1.2}
            />
          </AdvancedMarker>
        </Map>

        {/* Floating Open in Google Maps button */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <a
            id="btn-open-google-maps"
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/95 hover:bg-white text-gray-800 hover:text-emerald-800 text-xs font-bold rounded-xl shadow-md border border-gray-200 transition backdrop-blur-xs"
          >
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            <span>Open in Google Maps</span>
            <ExternalLink className="w-3 h-3 text-gray-400" />
          </a>
        </div>
      </div>

      {/* Address & Coordinate Details Card */}
      {address && (
        <div className="p-3 bg-slate-50 border border-gray-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-gray-900 block leading-tight">{address}</span>
              <span className="text-[11px] text-gray-500 font-mono mt-0.5 block">
                Coordinates: {latitude.toFixed(6)}° N, {longitude.toFixed(6)}° E
              </span>
            </div>
          </div>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 shrink-0 self-end sm:self-auto"
          >
            <span>Navigate</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
};
