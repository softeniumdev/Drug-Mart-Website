"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";
import {
  AUTH_TOKEN_REFRESHED_EVENT,
  AUTH_UNAUTHORIZED_EVENT,
} from "@/services/api/client";

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  updateUser: (user: User) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      updateUser: (user) => set({ user }),
      clearAuth: () => set({ user: null, token: null }),
    }),
    {
      name: "drugmart_website_auth",
    }
  )
);

// Keep the store in sync with the API client's session handling.
if (typeof window !== "undefined") {
  window.addEventListener(AUTH_UNAUTHORIZED_EVENT, () => {
    useAuthStore.getState().clearAuth();
  });
  window.addEventListener(AUTH_TOKEN_REFRESHED_EVENT, (event) => {
    const fresh = (event as CustomEvent<string>).detail;
    const { user } = useAuthStore.getState();
    if (fresh && user) useAuthStore.getState().setAuth(user, fresh);
  });
}
