import React from 'react';
import {
  APIProvider,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { GOOGLE_MAPS_API_KEY, MAPS_LIBRARIES } from '../../services/mapsConfig';

interface GoogleMapsProviderProps {
  children: React.ReactNode;
}

export const GoogleMapsProvider: React.FC<GoogleMapsProviderProps> = ({ children }) => {
  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      libraries={MAPS_LIBRARIES}
      solutionChannel="GMP_aistudio_byteclean_v1"
    >
      <GoogleMapsStatusGuard>{children}</GoogleMapsStatusGuard>
    </APIProvider>
  );
};

const GoogleMapsStatusGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-rose-900">Map service is temporarily unavailable.</p>
          <p className="text-[11px] text-rose-700 mt-0.5">
            Unable to connect to Google Maps. Please verify your internet connection or Google Cloud API configuration.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export const GoogleMapsLoadingIndicator: React.FC<{ message?: string }> = ({
  message = 'Loading Google Maps...',
}) => (
  <div className="w-full h-full min-h-[160px] flex flex-col items-center justify-center p-6 bg-slate-50 text-gray-500 rounded-xl border border-gray-200">
    <Loader2 className="w-6 h-6 animate-spin text-emerald-700 mb-2" />
    <span className="text-xs font-semibold text-gray-700">{message}</span>
  </div>
);
