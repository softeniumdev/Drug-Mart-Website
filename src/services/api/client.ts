import { API_BASE_URL } from "@/lib/constants";

type RequestOptions = {
  headers?: Record<string, string>;
  token?: string | null;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
  /** Set false for public endpoints (catalog) so no Authorization header is sent. */
  auth?: boolean;
};

function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("drugmart_website_auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token ?? null;
  } catch {
    return null;
  }
}

export const AUTH_UNAUTHORIZED_EVENT = "drugmart:unauthorized";
export const AUTH_TOKEN_REFRESHED_EVENT = "drugmart:token-refreshed";

function isAuthFailure(status: number, message: string) {
  return (
    status === 401 ||
    (status === 403 && /invalid or expired token/i.test(message))
  );
}

let refreshInFlight: Promise<string | null> | null = null;

/** Exchanges an expired (but validly signed) JWT for a fresh one. */
async function refreshToken(expiredToken: string): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: expiredToken }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          data?: { token?: string };
        };
        const fresh = data.token || data.data?.token || null;
        if (res.ok && fresh && typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent(AUTH_TOKEN_REFRESHED_EVENT, { detail: fresh })
          );
        }
        return res.ok ? fresh : null;
      } catch {
        return null;
      } finally {
        setTimeout(() => {
          refreshInFlight = null;
        }, 0);
      }
    })();
  }
  return refreshInFlight;
}

async function request<T>(
  method: string,
  endpoint: string,
  body?: unknown,
  options: RequestOptions = {},
  isRetry = false
): Promise<T> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const token = options.auth === false ? null : options.token ?? getStoredToken();
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  // Only send a JSON content type when there is a JSON body: a bodiless GET then stays a
  // "simple" CORS request and skips the extra OPTIONS preflight for logged-out visitors.
  const hasJsonBody = body !== undefined && !isFormData;
  const headers: Record<string, string> = {
    ...(hasJsonBody ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(url, {
    method,
    headers,
    body: isFormData
      ? (body as FormData)
      : body !== undefined
        ? JSON.stringify(body)
        : undefined,
    cache: options.cache,
    next: options.next,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as { message?: string })?.message ||
      `Request failed with status ${res.status}`;

    // Session expired: refresh once and retry, otherwise sign the user out locally.
    const isBrowser = typeof window !== "undefined";
    if (isBrowser && token && isAuthFailure(res.status, message)) {
      if (!isRetry) {
        const fresh = await refreshToken(token);
        if (fresh) {
          return request<T>(method, endpoint, body, { ...options, token: fresh }, true);
        }
      }
      window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
      throw new Error("Your session has expired. Please log in again.");
    }

    throw new Error(message);
  }

  return data as T;
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>("GET", endpoint, undefined, options),
  post: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", endpoint, body, options),
  put: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", endpoint, body, options),
  patch: <T>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", endpoint, body, options),
  delete: <T>(endpoint: string, options?: RequestOptions) =>
    request<T>("DELETE", endpoint, undefined, options),
};
