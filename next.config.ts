import type { NextConfig } from "next";

// Firebase Auth runs its sign-in handler on the "auth domain". Proxying it
// through our own domain lets Google show "drugmart.store" instead of
// "drug-mart-pharmacy.firebaseapp.com" on the account chooser.
const FIREBASE_AUTH_ORIGIN = "https://drug-mart-pharmacy.firebaseapp.com";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/__/auth/:path*", destination: `${FIREBASE_AUTH_ORIGIN}/__/auth/:path*` },
      { source: "/__/firebase/:path*", destination: `${FIREBASE_AUTH_ORIGIN}/__/firebase/:path*` },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
