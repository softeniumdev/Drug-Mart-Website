/**
 * Centralized API Endpoints for Drug Mart Website.
 * Mirrors `drug_mart_pharmac_Mobile/lib/core/network/api_endpoints.dart`.
 */
export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    signup: "/auth/signup",
    googleAuth: "/auth/google-auth",
    appleAuth: "/auth/apple-auth",
    phoneAuth: "/auth/phone-auth",
    forgotPassword: "/auth/forgot-password",
    me: "/auth/me",
    profile: "/auth/profile",
    logout: "/auth/logout",
    deleteAccount: "/auth/account",
  },
  catalog: {
    banners: "/banners",
    homeBundle: "/products/home-bundle",
    products: "/products",
    featured: "/products/featured",
    bestSelling: "/products/best-selling",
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
  delivery: {
    config: "/delivery/config",
  },
  prescriptions: {
    upload: "/prescriptions",
    myPrescriptions: "/prescriptions/my-prescriptions",
  },
  addresses: {
    list: "/user/addresses",
    create: "/user/addresses",
    setDefault: (id: string) => `/user/addresses/${encodeURIComponent(id)}/default`,
    delete: (id: string) => `/user/addresses/${encodeURIComponent(id)}`,
  },
} as const;
