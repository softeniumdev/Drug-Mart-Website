import { NextResponse } from "next/server";

interface GeocodePayload {
  fullAddress: string;
  area: string;
  city: string;
}

function extractGoogleDetails(
  results: Array<{
    formatted_address?: string;
    types?: string[];
    address_components?: Array<{
      long_name: string;
      types: string[];
    }>;
  }>
): GeocodePayload | null {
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
    results.find((r) => r.types?.some((t) => preferredTypes.includes(t))) ||
    results[0];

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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const queryParam = searchParams.get("q");

  // Forward search mode (?q=...)
  if (queryParam && queryParam.trim().length >= 3) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(queryParam.trim())}&addressdetails=1&limit=5&countrycodes=pk&accept-language=en`,
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "DrugMartWebsite/1.0 (https://drug-mart-website.vercel.app)",
          },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          display_name: string;
          lat: string;
          lon: string;
          address?: {
            suburb?: string;
            neighbourhood?: string;
            city?: string;
            town?: string;
            state?: string;
          };
        }>;
        return NextResponse.json({
          success: true,
          suggestions: rows.map((r) => ({
            displayName: r.display_name,
            latitude: Number(r.lat),
            longitude: Number(r.lon),
            city: r.address?.city || r.address?.town || r.address?.state || "",
            area: r.address?.neighbourhood || r.address?.suburb || "",
          })),
        });
      }
    } catch {
      // Fall through
    }
    return NextResponse.json({ success: true, suggestions: [] });
  }

  const lat = Number(latParam);
  const lng = Number(lngParam);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { success: false, message: "Valid lat and lng are required." },
      { status: 400 }
    );
  }

  const googleKey =
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    "";

  // 1. Try Google Maps Geocoding REST API
  if (googleKey) {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${encodeURIComponent(googleKey)}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          status?: string;
          results?: Array<{
            formatted_address?: string;
            types?: string[];
            address_components?: Array<{
              long_name: string;
              types: string[];
            }>;
          }>;
        };
        if (data.status === "OK" && data.results) {
          const extracted = extractGoogleDetails(data.results);
          if (extracted) {
            return NextResponse.json({
              success: true,
              provider: "google",
              ...extracted,
            });
          }
        }
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  // 2. Try OpenStreetMap Nominatim (server-side with required User-Agent)
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "DrugMartWebsite/1.0 (https://drug-mart-website.vercel.app)",
        },
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: {
          neighbourhood?: string;
          suburb?: string;
          road?: string;
          residential?: string;
          city?: string;
          town?: string;
          village?: string;
          state?: string;
        };
      };
      if (data.display_name) {
        const segments = data.display_name
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const fullAddress = segments.slice(0, 4).join(", ");
        const a = data.address;
        const city = a?.city || a?.town || a?.village || a?.state || "";
        const area =
          a?.neighbourhood || a?.suburb || a?.road || a?.residential || "";
        if (fullAddress) {
          return NextResponse.json({
            success: true,
            provider: "nominatim",
            fullAddress,
            area,
            city,
          });
        }
      }
    }
  } catch {
    // Fall through to BigDataCloud
  }

  // 3. Fallback: BigDataCloud
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
      };
      const city = data.city || data.principalSubdivision || "";
      const area = data.locality && data.locality !== city ? data.locality : "";
      const fullAddress = [area, city].filter(Boolean).join(", ");
      if (fullAddress) {
        return NextResponse.json({
          success: true,
          provider: "bigdatacloud",
          fullAddress,
          area,
          city,
        });
      }
    }
  } catch {
    // Ignore
  }

  return NextResponse.json({
    success: false,
    fullAddress: "",
    area: "",
    city: "",
  });
}
