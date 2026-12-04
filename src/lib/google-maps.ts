"use client";

export const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

let loadPromise: Promise<typeof google> | null = null;

/**
 * Loads the official Google Maps JavaScript API once per browser session.
 */
export function loadGoogleMaps(): Promise<typeof google> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only load in browser."));
  }

  if (window.google?.maps?.Map) {
    return Promise.resolve(window.google);
  }

  if (loadPromise) {
    return loadPromise;
  }

  if (!GOOGLE_MAPS_API_KEY) {
    return Promise.reject(new Error("Missing NEXT_PUBLIC_GOOGLE_MAPS_API_KEY."));
  }

  loadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-google-maps-sdk="true"]'
    );
    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (window.google?.maps) resolve(window.google);
        else reject(new Error("Google Maps failed to initialize."));
      });
      existingScript.addEventListener("error", () =>
        reject(new Error("Failed to load Google Maps script."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&libraries=places&v=weekly`;
    script.async = true;
    script.defer = true;
    script.dataset.googleMapsSdk = "true";

    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        loadPromise = null;
        reject(new Error("Google Maps SDK loaded without google.maps."));
      }
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error("Could not load Google Maps JavaScript API."));
    };

    document.head.appendChild(script);
  });

  return loadPromise;
}
