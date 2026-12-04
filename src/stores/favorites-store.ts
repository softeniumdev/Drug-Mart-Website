"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface FavoritesState {
  favoriteIds: string[];
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favoriteIds: [],
      toggleFavorite: (productId) =>
        set((state) => {
          const exists = state.favoriteIds.includes(productId);
          return {
            favoriteIds: exists
              ? state.favoriteIds.filter((id) => id !== productId)
              : [...state.favoriteIds, productId],
          };
        }),
      isFavorite: (productId) => get().favoriteIds.includes(productId),
    }),
    {
      name: "drugmart_website_favorites",
    }
  )
);
