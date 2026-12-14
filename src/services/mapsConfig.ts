/**
 * Google Maps Platform configuration and helper utilities for ByteClean
 * Required APIs enabled:
 * 1. Maps JavaScript API (interactive vector/raster maps, AdvancedMarkerElement)
 * 2. Places API (New) / Places Autocomplete (location search & place resolution)
 * 3. Geocoding API (reverse-geocoding coordinates to real formatted street addresses)
 */

export const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) ||
  'AIzaSyDQnfDJjC3MezED3sxFS2UERcKmMqfJRCk';

export const MAPS_LIBRARIES: ('places' | 'marker' | 'geocoding')[] = [
  'places',
  'marker',
  'geocoding',
];

export const DEFAULT_MAP_ID = 'DEMO_MAP_ID';

// Default initial viewport center (Greater Municipal Corporation center)
export const DEFAULT_MUNICIPAL_CENTER = {
  lat: 17.385044,
  lng: 78.486671,
};

/**
 * Reverse geocode latitude and longitude to a real formatted address using Google Geocoding API
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ address: string; placeId?: string }> {
  if (typeof window === 'undefined' || !(window as any).google?.maps?.Geocoder) {
    // If google maps is still initializing, construct fallback query
    return {
      address: `Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
    };
  }

  const geocoder = new (window as any).google.maps.Geocoder();
  return new Promise((resolve) => {
    geocoder.geocode(
      { location: { lat, lng } },
      (
        results: google.maps.GeocoderResult[] | null,
        status: google.maps.GeocoderStatus
      ) => {
        if (status === 'OK' && results && results[0]) {
          resolve({
            address: results[0].formatted_address,
            placeId: results[0].place_id,
          });
        } else {
          resolve({
            address: `Location (${lat.toFixed(6)}, ${lng.toFixed(6)})`,
          });
        }
      }
    );
  });
}

/**
 * Compute real geographic distance in kilometers between two lat/lng points using Haversine formula
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

/**
 * Generate standard web link to open specific coordinates in Google Maps
 */
export function getGoogleMapsUrl(lat: number, lng: number, placeId?: string): string {
  if (placeId) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=${placeId}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
