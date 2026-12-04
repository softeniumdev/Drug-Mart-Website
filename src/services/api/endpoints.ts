/**
 * Centralized API Endpoints for Drug Mart Website.
 * Mirrors `drug_mart_pharmac_Mobile/lib/core/network/api_endpoints.dart`.
 */
export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    signup: "/auth/signup",
    me: "/auth/me",
    logout: "/auth/logout",
    deleteAccount: "/auth/account",
  },
  catalog: {
    banners: "/banners",
    homeBundle: "/products/home-bundle",
    products: "/products",
    productById: (id: string) => `/products/${encodeURIComponent(id)}`,
    categories: "/categories",
    brands: "/brands",
  },
  orders: {
    create: "/orders",
    myOrders: "/orders/my-orders",
    track: (id: string) => `/orders/${encodeURIComponent(id)}/track`,
  },
  coupons: {
    validate: "/coupons/validate",
  },
  prescriptions: {
    upload: "/prescriptions",
    myPrescriptions: "/prescriptions/my-prescriptions",
  },
} as const;
