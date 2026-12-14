import React, { useEffect, useRef, useState } from 'react';
import {
  Map,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Search,
  Crosshair,
  MapPin,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Info,
} from 'lucide-react';
import {
  DEFAULT_MAP_ID,
  DEFAULT_MUNICIPAL_CENTER,
  reverseGeocode,
  getGoogleMapsUrl,
} from '../../services/mapsConfig';

export interface LocationPickerValue {
  latitude: number;
  longitude: number;
  address: string;
  placeId?: string;
}

interface GoogleMapLocationPickerProps {
  latitude: number;
  longitude: number;
  address?: string;
  placeId?: string;
  onChange: (val: LocationPickerValue) => void;
  heightClass?: string;
  disabled?: boolean;
}

export const GoogleMapLocationPicker: React.FC<GoogleMapLocationPickerProps> = ({
  latitude,
  longitude,
  address = '',
  placeId,
  onChange,
  heightClass = 'h-72',
  disabled = false,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const geocodingLib = useMapsLibrary('geocoding');
  const apiStatus = useApiLoadingStatus();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [permissionDeniedMsg, setPermissionDeniedMsg] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState(address);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number }>({
    lat: latitude || DEFAULT_MUNICIPAL_CENTER.lat,
    lng: longitude || DEFAULT_MUNICIPAL_CENTER.lng,
  });

  // Keep internal coordinates synced with external props
  useEffect(() => {
    if (latitude && longitude) {
      setSelectedCoords({ lat: latitude, lng: longitude });
    }
  }, [latitude, longitude]);

  useEffect(() => {
    setAddressInput(address);
  }, [address]);

  // Initialize Places Autocomplete when places library and input element are ready
  useEffect(() => {
    if (!placesLib || !searchInputRef.current) return;

    try {
      const autocomplete = new placesLib.Autocomplete(searchInputRef.current, {
        fields: ['geometry', 'formatted_address', 'name', 'place_id'],
      });

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (!place.geometry?.location) return;

        const newLat = place.geometry.location.lat();
        const newLng = place.geometry.location.lng();
        const newAddress = place.formatted_address || place.name || '';
        const newPlaceId = place.place_id || undefined;

        setSelectedCoords({ lat: newLat, lng: newLng });
        setAddressInput(newAddress);
        setPermissionDeniedMsg(null);

        onChange({
          latitude: newLat,
          longitude: newLng,
          address: newAddress,
          placeId: newPlaceId,
        });

        if (map) {
          map.panTo({ lat: newLat, lng: newLng });
          map.setZoom(16);
        }
      });

      autocompleteRef.current = autocomplete;
    } catch (err) {
      console.warn('Google Places Autocomplete init warning:', err);
    }
  }, [placesLib, map, onChange]);

  // Option 2: Use My Current Location
  const handleUseCurrentLocation = () => {
    if (disabled) return;
    setPermissionDeniedMsg(null);

    if (!navigator.geolocation) {
      setPermissionDeniedMsg('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setLocating(false);
        const newLat = parseFloat(position.coords.latitude.toFixed(6));
        const newLng = parseFloat(position.coords.longitude.toFixed(6));

        setSelectedCoords({ lat: newLat, lng: newLng });
        if (map) {
          map.panTo({ lat: newLat, lng: newLng });
          map.setZoom(17);
        }

        // Reverse-geocode to obtain real street address
        setGeocoding(true);
        try {
          const geoResult = await reverseGeocode(newLat, newLng);
          setAddressInput(geoResult.address);
          onChange({
            latitude: newLat,
            longitude: newLng,
            address: geoResult.address,
            placeId: geoResult.placeId,
          });
        } catch (err) {
          console.warn('Reverse geocode note:', err);
        } finally {
          setGeocoding(false);
        }
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setPermissionDeniedMsg(
            'Location permission was denied. You can search for your location or select it manually on the map.'
          );
        } else {
          setPermissionDeniedMsg(
            'Unable to retrieve current location. Please search for an address or click on the map.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Option 3: Select Directly on Map
  const handleMapClick = async (e: any) => {
    if (disabled) return;
    const clickedLat = e.detail?.latLng?.lat;
    const clickedLng = e.detail?.latLng?.lng;

    if (typeof clickedLat !== 'number' || typeof clickedLng !== 'number') return;

    const newLat = parseFloat(clickedLat.toFixed(6));
    const newLng = parseFloat(clickedLng.toFixed(6));

    setSelectedCoords({ lat: newLat, lng: newLng });
    setPermissionDeniedMsg(null);

    // Reverse-geocode selected point
    setGeocoding(true);
    try {
      const geoResult = await reverseGeocode(newLat, newLng);
      setAddressInput(geoResult.address);
      onChange({
        latitude: newLat,
        longitude: newLng,
        address: geoResult.address,
        placeId: geoResult.placeId,
      });
    } catch (err) {
      console.warn('Reverse geocoding point note:', err);
    } finally {
      setGeocoding(false);
    }
  };

  // Handle manual address text edits without losing selected coordinates
  const handleAddressTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setAddressInput(val);
    onChange({
      latitude: selectedCoords.lat,
      longitude: selectedCoords.lng,
      address: val,
      placeId,
    });
  };

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
        <div className="flex items-center gap-2 font-bold">
          <AlertCircle className="w-4 h-4 text-amber-600" />
          <span>Map service is temporarily unavailable.</span>
        </div>
        <p className="text-[11px] text-amber-800">
          You can still manually enter your street address and municipal landmark below to submit your complaint.
        </p>
        <input
          type="text"
          value={addressInput}
          onChange={handleAddressTextChange}
          placeholder="Enter address manually"
          className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-xs"
        />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Search & Actions Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        {/* Option 1: Search Places Autocomplete */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            disabled={disabled}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
              }
            }}
            placeholder="Search location (e.g. Anurag University, Hyderabad)..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none shadow-xs disabled:opacity-50"
          />
        </div>

        {/* Option 2: Use Current Location */}
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating || disabled}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition disabled:opacity-50 whitespace-nowrap"
        >
          <Crosshair className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
          <span>{locating ? 'Acquiring GPS...' : 'Use My Current Location'}</span>
        </button>
      </div>

      {/* Geolocation Permission Denied Notice */}
      {permissionDeniedMsg && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start gap-2 animate-in fade-in">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-snug">
            <span className="font-semibold block">{permissionDeniedMsg}</span>
          </div>
        </div>
      )}

      {/* Google Map Viewport */}
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-gray-200 shadow-xs bg-slate-100`}
      >
        <Map
          mapId={DEFAULT_MAP_ID}
          defaultCenter={selectedCoords}
          center={selectedCoords}
          defaultZoom={15}
          gestureHandling="greedy"
          disableDefaultUI={false}
          onClick={handleMapClick}
          className="w-full h-full"
        >
          <AdvancedMarker position={selectedCoords}>
            <Pin
              background="#047857"
              borderColor="#064e3b"
              glyphColor="#ffffff"
              scale={1.2}
            />
          </AdvancedMarker>
        </Map>

        {/* Floating status pill & Open in Google Maps */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
          {geocoding && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/95 backdrop-blur text-[11px] font-semibold text-emerald-800 rounded-lg shadow-xs border border-emerald-100">
              <Loader2 className="w-3 h-3 animate-spin text-emerald-600" />
              <span>Resolving address...</span>
            </span>
          )}
          <a
            href={getGoogleMapsUrl(selectedCoords.lat, selectedCoords.lng, placeId)}
            target="_blank"
            rel="noopener noreferrer"
            title="Open coordinates in Google Maps"
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/95 hover:bg-white backdrop-blur text-[11px] font-bold text-gray-700 hover:text-emerald-800 rounded-lg shadow-xs border border-gray-200 transition"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Google Maps</span>
          </a>
        </div>

        {/* Bottom Helper overlay */}
        <div className="absolute bottom-2 left-2 right-2 pointer-events-none">
          <div className="inline-block bg-slate-900/80 backdrop-blur text-white text-[11px] px-2.5 py-1 rounded-md shadow-xs">
            Click anywhere on the map to pin incident location
          </div>
        </div>
      </div>

      {/* Formatted Address Input & Geographic Coordinates Bar */}
      <div className="bg-slate-50 border border-gray-200 rounded-xl p-3 space-y-2">
        <div>
          <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              <span>Resolved Google Maps Address</span>
            </span>
            <span className="text-[10px] text-gray-400 font-normal lowercase">
              (auto-populated from map / editable)
            </span>
          </label>
          <input
            type="text"
            value={addressInput}
            onChange={handleAddressTextChange}
            placeholder="Address will be populated automatically from Google Maps"
            className="w-full px-3 py-1.5 text-xs font-medium text-gray-800 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-200/80 text-[11px] text-gray-600">
          <div className="flex items-center gap-3">
            <span className="font-mono">
              <strong className="text-gray-900">Lat:</strong> {selectedCoords.lat.toFixed(6)}°
            </span>
            <span className="font-mono">
              <strong className="text-gray-900">Lng:</strong> {selectedCoords.lng.toFixed(6)}°
            </span>
            {placeId && (
              <span className="text-[10px] text-gray-400 font-mono hidden md:inline">
                Place ID: {placeId.substring(0, 12)}...
              </span>
            )}
          </div>
          <span className="text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Verified Coordinates</span>
          </span>
        </div>
      </div>
    </div>
  );
};
