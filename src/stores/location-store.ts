"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const COORD_PATTERN = /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/;

export function isCoordinateString(value: string): boolean {
  return COORD_PATTERN.test(value.trim());
}

export interface GeocodedDetails {
  fullAddress: string;
  area: string;
  city: string;
}

export interface PlaceSuggestion {
  displayName: string;
  latitude: number;
  longitude: number;
  city: string;
  area: string;
}

function extractBestGoogleResult(
  results: google.maps.GeocoderResult[]
): GeocodedDetails | null {
  if (!results || results.length === 0) return null;

  const preferredTypes = [
    "street_address",
    "premise",
    "subpremise",
    "point_of_interest",
    "establishment",
    "route",
    "neighborhood",
  ];
  const best =
    results.find((r) =>
      r.types?.some((t) => preferredTypes.includes(t))
    ) || results[0];

  if (!best?.formatted_address) return null;

  const components = best.address_components || [];
  const findComp = (types: string[]) =>
    components.find((c) => types.some((t) => c.types.includes(t)))
      ?.long_name || "";

  const city =
    findComp(["locality", "administrative_area_level_2"]) ||
    findComp(["administrative_area_level_1"]);
  const area = findComp([
    "sublocality_level_2",
    "sublocality_level_1",
    "sublocality",
    "neighborhood",
    "route",
  ]);

  return {
    fullAddress: best.formatted_address,
    area,
    city,
  };
}

export async function reverseGeocodeDetailed(
  lat: number,
  lng: number
): Promise<GeocodedDetails> {
  // 1. Primary: Official Google Maps JS SDK Geocoder (if loaded in browser)
  if (typeof window !== "undefined" && window.google?.maps?.Geocoder) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      const extracted = extractBestGoogleResult(response.results);
      if (extracted) return extracted;
    } catch {
      // Fall through to server-side /api/geocode
    }
  }

  // 2. Reliable Server-Side Proxy: /api/geocode (Google Geocoding -> Nominatim with User-Agent -> BigDataCloud)
  try {
    const res = await fetch(
      `/api/geocode?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        fullAddress?: string;
        area?: string;
        city?: string;
      };
      if (data.fullAddress) {
        return {
          fullAddress: data.fullAddress,
          area: data.area || "",
          city: data.city || "",
        };
      }
    }
  } catch {
    // Ignore
  }

  return { fullAddress: "", area: "", city: "" };
}

export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      suggestions?: PlaceSuggestion[];
    };
    return data.suggestions ?? [];
  } catch {
    return [];
  }
}

function getBestCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    let bestPosition: GeolocationPosition | null = null;
    let settled = false;

    const finish = (pos: GeolocationPosition) => {
      if (settled) return;
      settled = true;
      navigator.geolocation.clearWatch(watchId);
      window.clearTimeout(timer);
      resolve(pos);
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (
          !bestPosition ||
          pos.coords.accuracy < bestPosition.coords.accuracy
        ) {
          bestPosition = pos;
        }
        // If we get an accurate fix (<= 60m), finish immediately
        if (pos.coords.accuracy <= 60) {
          finish(pos);
        }
      },
      (err) => {
        if (settled) return;
        if (bestPosition) {
          finish(bestPosition);
        } else {
          settled = true;
          navigator.geolocation.clearWatch(watchId);
          window.clearTimeout(timer);
          reject(err);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // Wait up to 3.5s for a tighter GPS/Wi-Fi fix, then return best available
    const timer = window.setTimeout(() => {
      if (settled) return;
      if (bestPosition) {
        finish(bestPosition);
      } else {
        navigator.geolocation.getCurrentPosition(
          (pos) => finish(pos),
          (err) => {
            if (settled) return;
            settled = true;
            navigator.geolocation.clearWatch(watchId);
            reject(err);
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
        );
      }
    }, 3500);
  });
}

interface LocationState {
  address: string;
  city: string;
  label: string;
  latitude: number | null;
  longitude: number | null;
  isDetecting: boolean;
  error: string | null;
  hasAttemptedAutoDetect: boolean;
  setLocation: (params: {
    address: string;
    city?: string;
    label?: string;
    latitude?: number | null;
    longitude?: number | null;
  }) => void;
  setAddress: (address: string) => void;
  detectCurrentLocation: () => Promise<GeocodedDetails | null>;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      address: "",
      city: "",
      label: "Home",
      latitude: null,
      longitude: null,
      isDetecting: false,
      error: null,
      hasAttemptedAutoDetect: false,
      setAddress: (address) => set({ address: address.trim(), error: null }),
      setLocation: ({ address, city, label, latitude, longitude }) =>
        set((state) => ({
          address: address.trim(),
          city: city !== undefined ? city : state.city,
          label: label !== undefined ? label : state.label,
          latitude: latitude !== undefined ? latitude : state.latitude,
          longitude: longitude !== undefined ? longitude : state.longitude,
          error: null,
        })),
      detectCurrentLocation: async () => {
        if (typeof window === "undefined" || !("geolocation" in navigator)) {
          set({
            error: "Geolocation is not supported in your browser.",
            isDetecting: false,
          });
          return null;
        }

        set({ isDetecting: true, error: null, hasAttemptedAutoDetect: true });

        try {
          const position = await getBestCurrentPosition();
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const details = await reverseGeocodeDetailed(lat, lng);

          if (!details.fullAddress) {
            set({
              latitude: lat,
              longitude: lng,
              address: "",
              isDetecting: false,
              error:
                "Could not resolve street name. Please search or enter your address.",
            });
            return null;
          }

          set({
            latitude: lat,
            longitude: lng,
            address: details.fullAddress,
            city: details.city,
            isDetecting: false,
            error: null,
          });
          return details;
        } catch (err) {
          const message =
            err instanceof GeolocationPositionError && err.code === 1
              ? "Location permission denied. Please search or enter your address."
              : "Could not detect current location.";
          set({ isDetecting: false, error: message });
          return null;
        }
      },
    }),
    {
      name: "drugmart_website_location",
      partialize: (state) => ({
        address: isCoordinateString(state.address) ? "" : state.address,
        city: state.city,
        label: state.label,
        latitude: state.latitude,
        longitude: state.longitude,
        hasAttemptedAutoDetect: state.hasAttemptedAutoDetect,
      }),
    }
  )
);
