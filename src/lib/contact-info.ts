import { cacheLife, cacheTag } from "next/cache";
import { API_BASE_URL, FALLBACK_CONTACT_INFO } from "@/lib/constants";

export interface ContactPhone {
  display: string;
  tel: string;
}

export interface ContactInfo {
  ceo: string;
  address: string;
  phones: ContactPhone[];
  email: string;
}

interface ContactApiResponse {
  success?: boolean;
  data?: {
    address?: string;
    email?: string;
    contact_person?: string;
    phones?: { display?: string; tel?: string }[];
  };
}

function toTel(display: string): string {
  const digits = display.replace(/[^\d]/g, "");
  return display.trim().startsWith("+") ? `+${digits}` : digits;
}

/**
 * Store contact details, managed by the Super Admin in the admin panel
 * (Settings → General App Settings) and served by `GET /settings/contact`.
 * Cached for a few minutes; falls back to the last known details if the
 * API is unreachable so the footer never renders empty.
 */
export async function getContactInfo(): Promise<ContactInfo> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("contact-info");

  const fallback: ContactInfo = {
    ceo: FALLBACK_CONTACT_INFO.ceo,
    address: FALLBACK_CONTACT_INFO.address,
    email: FALLBACK_CONTACT_INFO.email,
    phones: FALLBACK_CONTACT_INFO.phones.map((p) => ({ ...p })),
  };

  try {
    const res = await fetch(`${API_BASE_URL}/settings/contact`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return fallback;

    const json = (await res.json()) as ContactApiResponse;
    const data = json?.data;
    if (!json?.success || !data) return fallback;

    const phones = (data.phones ?? [])
      .map((p) => {
        const display = (p.display ?? "").trim();
        return { display, tel: (p.tel ?? "").trim() || toTel(display) };
      })
      .filter((p) => p.display);

    return {
      ceo: (data.contact_person ?? "").trim(),
      address: (data.address ?? "").trim() || fallback.address,
      email: (data.email ?? "").trim() || fallback.email,
      phones: phones.length ? phones : fallback.phones,
    };
  } catch {
    return fallback;
  }
}
