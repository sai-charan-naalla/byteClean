import React from 'react';
import { GoogleMapLocationPicker, LocationPickerValue } from './maps/GoogleMapLocationPicker';
import { GoogleMapViewer } from './maps/GoogleMapViewer';
import { AdminGoogleMap } from './maps/AdminGoogleMap';
import { Complaint, ComplaintStatus } from '../types';

interface InteractiveMapPickerProps {
  latitude: number;
  longitude: number;
  onChange?: (coords: { lat: number; lng: number }) => void;
  interactive?: boolean;
  address?: string;
  ward?: string;
  markers?: Array<{
    id: string;
    complaintId: string;
    category: string;
    status: string;
    latitude: number;
    longitude: number;
    ward?: string;
    address?: string;
  }>;
  onMarkerClick?: (marker: any) => void;
  heightClass?: string;
}

/**
 * Universal Map Component bridging legacy InteractiveMapPicker props to real Google Maps Platform components.
 */
export const InteractiveMapPicker: React.FC<InteractiveMapPickerProps> = ({
  latitude,
  longitude,
  onChange,
  interactive = true,
  address = '',
  ward,
  markers = [],
  onMarkerClick,
  heightClass = 'h-72',
}) => {
  // If multiple markers provided (e.g. Admin Dashboard), render AdminGoogleMap
  if (markers.length > 0 && onMarkerClick) {
    const syntheticComplaints: Complaint[] = markers.map((m) => ({
      id: m.id,
      complaintId: m.complaintId,
      category: m.category as any,
      status: m.status as ComplaintStatus,
      latitude: m.latitude,
      longitude: m.longitude,
      address: m.address || '',
      ward: m.ward || '',
      citizenId: '',
      citizenName: '',
      citizenPhone: '',
      description: '',
      citizenEvidence: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }));

    return (
      <AdminGoogleMap
        complaints={syntheticComplaints}
        onSelectComplaint={(c) => {
          const original = markers.find((m) => m.id === c.id || m.complaintId === c.complaintId);
          onMarkerClick(original || c);
        }}
        heightClass={heightClass}
      />
    );
  }

  // If interactive mode (Citizen location selection)
  if (interactive) {
    return (
      <GoogleMapLocationPicker
        latitude={latitude}
        longitude={longitude}
        address={address}
        onChange={(val: LocationPickerValue) => {
          if (onChange) {
            onChange({ lat: val.latitude, lng: val.longitude });
          }
        }}
        heightClass={heightClass}
      />
    );
  }

  // Display mode (single complaint / incident viewer)
  return (
    <GoogleMapViewer
      latitude={latitude}
      longitude={longitude}
      address={address}
      heightClass={heightClass}
    />
  );
};
