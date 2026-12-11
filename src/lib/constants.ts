export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://drugmartbackend.vercel.app/api";

export const ORIGIN_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "https://drugmartbackend.vercel.app";

export const PRIVACY_POLICY_URL =
  "https://www.freeprivacypolicy.com/live/d17cbf3e-d741-4847-93ad-f330b6bb43b5";

/** Public site URL, used for SEO (canonical URLs, sitemap, Open Graph). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://drugmart.store"
).replace(/\/+$/, "");

export const SITE_NAME = "Drug Mart";

/**
 * Last known contact details. Only used when the backend is unreachable;
 * the live values come from `getContactInfo()` (Super Admin settings).
 */
export const FALLBACK_CONTACT_INFO = {
  ceo: "M. Basit Ali (C.E.O)",
  address:
    "Shaheen Center, Ground Floor, Bostan Khan Road Chaklala Scheme-III Rwp.",
  phones: [
    { display: "+92 304 1222636", tel: "+923041222636" },
    { display: "+92 312 1322636", tel: "+923121322636" },
  ],
  email: "drugmart.pharmacyscheme3@gmail.com",
} as const;

export const ROUTES = {
  home: "/",
  about: "/about",
  offers: "/offers",
  products: "/products",
  productDetail: (id: string) => `/products/${id}`,
  categories: "/categories",
  favorites: "/favorites",
  cart: "/cart",
  checkout: "/checkout",
  prescriptions: "/prescriptions",
  orders: "/orders",
  contact: "/contact",
  login: "/login",
  signup: "/signup",
  profile: "/profile",
} as const;

export function formatPKR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "Rs. 0";
  return Number.isInteger(num)
    ? `Rs. ${num.toLocaleString("en-PK")}`
    : `Rs. ${num.toFixed(2)}`;
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url || !url.trim()) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed
      .replace("http://localhost:5001", ORIGIN_URL)
      .replace("http://127.0.0.1:5001", ORIGIN_URL);
  }
  if (trimmed.startsWith("/")) return `${ORIGIN_URL}${trimmed}`;
  return `${ORIGIN_URL}/${trimmed}`;
}
