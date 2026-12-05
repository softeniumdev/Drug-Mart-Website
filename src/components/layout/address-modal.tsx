"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  MapPin,
  Search,
  Trash2,
  X,
  Loader2,
  Check,
} from "lucide-react";
import {
  addUserAddress,
  deleteUserAddress,
  fetchUserAddresses,
  setDefaultUserAddress,
} from "@/services/api/addresses";
import { formatAddressParts, type AddressDto } from "@/models/address.model";
import { useAuthStore } from "@/stores/auth-store";
import {
  reverseGeocodeDetailed,
  searchPlaces,
  useLocationStore,
  type PlaceSuggestion,
} from "@/stores/location-store";
import { loadGoogleMaps } from "@/lib/google-maps";
import { BRAND_COLORS } from "@/lib/theme";

interface AddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Show the saved-address list above the form. Checkout hides it (it lists them itself). */
  showSavedAddresses?: boolean;
}

const LABELS = ["Home", "Work", "Other"] as const;

const CITIES = [
  "Rawalpindi",
  "Islamabad",
  "Lahore",
  "Karachi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Sialkot",
  "Gujranwala",
];

const DEFAULT_LAT = 33.6844;
const DEFAULT_LNG = 73.0479;

export function AddressModal({
  isOpen,
  onClose,
  showSavedAddresses = true,
}: AddressModalProps) {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const currentAddress = useLocationStore((s) => s.address);
  const currentLat = useLocationStore((s) => s.latitude);
  const currentLng = useLocationStore((s) => s.longitude);
  const currentCity = useLocationStore((s) => s.city);
  const isDetecting = useLocationStore((s) => s.isDetecting);
  const locationError = useLocationStore((s) => s.error);
  const detectCurrentLocation = useLocationStore(
    (s) => s.detectCurrentLocation
  );
  const setLocation = useLocationStore((s) => s.setLocation);

  const [savedAddresses, setSavedAddresses] = useState<AddressDto[]>([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);

  const [searchQuery, setSearchQuery] = useState(currentAddress || "");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [mapLat, setMapLat] = useState<number>(currentLat ?? DEFAULT_LAT);
  const [mapLng, setMapLng] = useState<number>(currentLng ?? DEFAULT_LNG);
  const [mapReady, setMapReady] = useState(false);
  const [useEmbedFallback, setUseEmbedFallback] = useState(false);

  const [label, setLabel] = useState<string>("Home");
  const [houseNo, setHouseNo] = useState("");
  const [building, setBuilding] = useState("");
  const [city, setCity] = useState(currentCity || "");

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerInstanceRef = useRef<google.maps.Marker | null>(null);

  const loadSavedAddresses = useCallback(async () => {
    if (!token || !showSavedAddresses) {
      setSavedAddresses([]);
      return;
    }
    setIsLoadingSaved(true);
    try {
      const list = await fetchUserAddresses();
      setSavedAddresses(list.map((a) => a.toDto()));
    } catch {
      setSavedAddresses([]);
    } finally {
      setIsLoadingSaved(false);
    }
  }, [token, showSavedAddresses]);

  const handlePinMoved = useCallback(async (lat: number, lng: number) => {
    setMapLat(lat);
    setMapLng(lng);
    const details = await reverseGeocodeDetailed(lat, lng);
    if (details.fullAddress) {
      setSearchQuery(details.fullAddress);
      if (details.area) setBuilding(details.area);
      if (details.city) setCity(details.city);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setSearchQuery(currentAddress || "");
    if (currentLat && currentLng) {
      setMapLat(currentLat);
      setMapLng(currentLng);
    }
    if (currentCity && !city) {
      setCity(currentCity);
    }
    loadSavedAddresses();
  }, [
    isOpen,
    currentAddress,
    currentLat,
    currentLng,
    currentCity,
    city,
    loadSavedAddresses,
  ]);

  // Initialize official Google Maps JS API when modal opens (with automatic Embed fallback)
  useEffect(() => {
    if (!isOpen) {
      mapInstanceRef.current = null;
      markerInstanceRef.current = null;
      setMapReady(false);
      setUseEmbedFallback(false);
      return;
    }

    let cancelled = false;
    setUseEmbedFallback(false);
    loadGoogleMaps()
      .then((g) => {
        if (cancelled || !mapContainerRef.current) return;
        const center = { lat: mapLat, lng: mapLng };
        const map = new g.maps.Map(mapContainerRef.current, {
          center,
          zoom: 17,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: false,
          gestureHandling: "greedy",
        });

        const marker = new g.maps.Marker({
          position: center,
          map,
          draggable: true,
          animation: g.maps.Animation.DROP,
          title: "Delivery Location (Drag or click map)",
        });

        marker.addListener("dragend", () => {
          const pos = marker.getPosition();
          if (pos) handlePinMoved(pos.lat(), pos.lng());
        });

        map.addListener("click", (e: google.maps.MapMouseEvent) => {
          if (e.latLng) {
            marker.setPosition(e.latLng);
            map.panTo(e.latLng);
            handlePinMoved(e.latLng.lat(), e.latLng.lng());
          }
        });

        mapInstanceRef.current = map;
        markerInstanceRef.current = marker;
        setMapReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setMapReady(false);
          setUseEmbedFallback(true);
        }
      });

    return () => {
      cancelled = true;
    };
    // Only re-init when modal opens/closes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Pan & move marker when coordinates change via GPS or search
  useEffect(() => {
    if (!isOpen || !mapInstanceRef.current || !markerInstanceRef.current) return;
    const pos = { lat: mapLat, lng: mapLng };
    markerInstanceRef.current.setPosition(pos);
    mapInstanceRef.current.panTo(pos);
    mapInstanceRef.current.setZoom(17);
  }, [isOpen, mapLat, mapLng]);

  // Debounced place search
  useEffect(() => {
    if (!isOpen) return;
    const q = searchQuery.trim();
    if (q.length < 3 || q === currentAddress) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const results = await searchPlaces(q);
      setSuggestions(results);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchQuery, isOpen, currentAddress]);

  if (!isOpen) return null;

  async function handleDetectLocation() {
    setFormError(null);
    const details = await detectCurrentLocation();
    const state = useLocationStore.getState();
    if (state.latitude && state.longitude) {
      setMapLat(state.latitude);
      setMapLng(state.longitude);
    }
    if (details?.fullAddress) {
      setSearchQuery(details.fullAddress);
      if (details.area) setBuilding(details.area);
      if (details.city) setCity(details.city);
    }
  }

  function handleSelectSuggestion(item: PlaceSuggestion) {
    setSearchQuery(item.displayName);
    setMapLat(item.latitude);
    setMapLng(item.longitude);
    if (item.area) setBuilding(item.area);
    if (item.city) setCity(item.city);
    setSuggestions([]);
  }

  async function handleSelectSaved(addr: AddressDto) {
    setLocation({
      address: addr.formattedSummary || addr.addressLine1,
      city: addr.city,
      label: addr.label,
      latitude: addr.latitude,
      longitude: addr.longitude,
    });
    if (token && !addr.isDefault) {
      try {
        await setDefaultUserAddress(addr.id);
      } catch {
        // Non-blocking
      }
    }
    onClose();
  }

  async function handleDeleteSaved(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await deleteUserAddress(id);
      setSavedAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch {
      // Ignore
    }
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!houseNo.trim() || !building.trim() || !city.trim()) {
      setFormError("Please fill House/Flat Number, Building/Society, and City.");
      return;
    }

    const line1 = `${houseNo.trim()}, ${building.trim()}`;
    const line2 = searchQuery.trim();
    const fullSummary = formatAddressParts([line1, line2, city.trim()]);

    setIsSaving(true);
    setFormError(null);

    try {
      if (token) {
        await addUserAddress({
          label,
          address_line1: line1,
          address_line2: line2 || undefined,
          city: city.trim(),
          phone: user?.phone || undefined,
          latitude: mapLat,
          longitude: mapLng,
          is_default: true,
        });
      }

      setLocation({
        address: fullSummary,
        city: city.trim(),
        label,
        latitude: mapLat,
        longitude: mapLng,
      });

      setHouseNo("");
      setBuilding("");
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save address."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-4 pt-10"
      onClick={onClose}
    >
      <div
        className="relative my-auto w-full max-w-2xl rounded-[26px] border-2 bg-white px-6 pb-6 pt-10 shadow-2xl sm:px-8"
        style={{ borderColor: BRAND_COLORS.primaryGreen }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Overlapping Emblem */}
        <div
          className="absolute -top-7 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 bg-white shadow-md"
          style={{ borderColor: BRAND_COLORS.primaryGreen }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/drug-mart-logo.png"
            alt="Drug Mart"
            className="h-8 w-8 object-contain"
          />
        </div>

        {/* Close X Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-[#212121] transition hover:bg-[#F4F4F4]"
        >
          <X className="h-5 w-5" strokeWidth={2.4} />
        </button>

        <div className="max-h-[85vh] space-y-4 overflow-y-auto pr-0.5">
          {/* Saved Addresses from Mobile / Backend */}
          {showSavedAddresses && token && (isLoadingSaved || savedAddresses.length > 0) && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#186139]">
                Saved Addresses
              </p>
              {isLoadingSaved ? (
                <div className="h-12 animate-pulse rounded-xl bg-[#F4F6F4]" />
              ) : (
                <div className="max-h-28 space-y-1.5 overflow-y-auto">
                  {savedAddresses.map((addr) => {
                    const isSelected =
                      currentAddress === addr.formattedSummary ||
                      addr.isDefault;
                    return (
                      <div
                        key={addr.id}
                        onClick={() => handleSelectSaved(addr)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                          isSelected
                            ? "border-[#186139] bg-[#EBF9E6]/60"
                            : "border-[#E5E7EB] bg-white hover:border-[#186139]/50"
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#186139]" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded bg-[#186139] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {addr.label}
                              </span>
                              {addr.isDefault && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#186139]">
                                  <Check className="h-3 w-3" /> Default
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs font-medium text-[#212121]">
                              {addr.formattedSummary}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteSaved(addr.id, e)}
                          aria-label="Delete saved address"
                          className="rounded-lg p-1 text-[#9CA3AF] hover:bg-red-50 hover:text-[#D32F2F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Add New Address Title */}
          <h2 className="text-lg font-extrabold text-[#212121]">
            Add New Address
          </h2>

          {/* Search Address Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#186139]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search street, colony, or landmark..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pl-9 pr-8 text-xs font-medium text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSuggestions([]);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#186139] hover:opacity-75"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-40 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-lg">
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="flex w-full items-start gap-2 border-b border-[#F3F4F6] px-3 py-2 text-left text-xs text-[#212121] last:border-b-0 hover:bg-[#EBF9E6]"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#186139]" />
                    <span className="line-clamp-2">{item.displayName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Official Google Maps JS API Container + Embed Fallback + Floating Current Location Button */}
          <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F6F4] sm:h-72">
            {useEmbedFallback ? (
              <iframe
                title="Google Map Delivery Location"
                src={`https://maps.google.com/maps?q=${mapLat},${mapLng}&z=17&output=embed`}
                className="h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <>
                <div ref={mapContainerRef} className="h-full w-full" />
                {!mapReady && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#F4F6F4] text-xs font-medium text-[#767A7D]">
                    Loading Google Map...
                  </div>
                )}
              </>
            )}
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={isDetecting}
              title="Detect Current Location"
              aria-label="Detect Current Location"
              className="absolute bottom-2.5 right-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105 active:scale-95 disabled:opacity-70"
              style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
            >
              {isDetecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
            </button>
          </div>

          {locationError && (
            <p className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-medium text-[#D32F2F]">
              {locationError}
            </p>
          )}

          {/* Select Label: Home | Work | Other */}
          <div>
            <p className="mb-1.5 text-xs font-extrabold text-[#212121]">
              Select Label
            </p>
            <div className="flex items-center gap-2">
              {LABELS.map((item) => {
                const active = label === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setLabel(item)}
                    className={`rounded-lg px-3.5 py-1 text-xs font-bold transition ${
                      active
                        ? "bg-[#186139] text-white"
                        : "border border-[#186139]/50 bg-white text-[#212121] hover:border-[#186139]"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Address Form Fields */}
          <form onSubmit={handleSaveAddress} className="space-y-2.5">
            <input
              type="text"
              value={houseNo}
              onChange={(e) => setHouseNo(e.target.value)}
              placeholder="House/Flat Number*"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] sm:text-sm"
              required
            />

            <input
              type="text"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              placeholder="Building/Society Name*"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs text-[#212121] outline-none placeholder:text-[#9CA3AF] focus:border-[#186139] sm:text-sm"
              required
            />

            <div>
              <select
                value={CITIES.includes(city) ? city : city ? "__custom__" : ""}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== "__custom__") setCity(val);
                }}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs text-[#212121] outline-none focus:border-[#186139] sm:text-sm"
                required={!city}
              >
                <option value="" disabled>
                  Select City*
                </option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                {city && !CITIES.includes(city) && (
                  <option value="__custom__">{city}</option>
                )}
              </select>
            </div>

            {formError && (
              <p className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#D32F2F]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="w-full rounded-xl py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
              style={{ backgroundColor: BRAND_COLORS.primaryGreen }}
            >
              {isSaving ? "Saving Address..." : "Save Address"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
