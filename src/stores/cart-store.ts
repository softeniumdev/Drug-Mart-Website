"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product, PurchaseUnit } from "@/types";
import { resolveMediaUrl } from "@/lib/constants";

interface CartState {
  items: CartItem[];
  addItem: (
    product: Product,
    options?: { quantity?: number; selectedUnit?: PurchaseUnit }
  ) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
}

export function computeEffectivePrice(
  product: Product,
  selectedUnit?: PurchaseUnit
): number {
  const basePrice = Number(product.sale_price ?? product.price ?? 0);
  const stripsPerBox = Number(product.strips_per_box ?? 0);
  const isBoxProduct = (product.unit || "").toLowerCase() === "box";
  const isStripSelected = (selectedUnit || "").toLowerCase() === "strip";

  if (isBoxProduct && stripsPerBox > 1 && isStripSelected) {
    return basePrice / stripsPerBox;
  }
  return basePrice;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (product, options) =>
        set((state) => {
          const quantity = options?.quantity ?? 1;
          if (quantity <= 0) return state;

          const selectedUnit =
            options?.selectedUnit || product.unit || "Unit";
          const cartKey = `${product.id}_${selectedUnit.toLowerCase()}`;
          const unitPrice = computeEffectivePrice(product, selectedUnit);

          const existing = state.items.find((i) => i.cartKey === cartKey);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.cartKey === cartKey
                  ? { ...i, quantity: i.quantity + quantity }
                  : i
              ),
            };
          }

          const newItem: CartItem = {
            cartKey,
            productId: product.id,
            name: product.name,
            imageUrl: resolveMediaUrl(product.image_url),
            selectedUnit,
            unitPrice,
            quantity,
            requiresPrescription: Boolean(product.requires_prescription),
            pharmacyId: product.pharmacy_id ?? null,
          };
          return { items: [...state.items, newItem] };
        }),

      updateQuantity: (cartKey, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.cartKey !== cartKey)
              : state.items.map((i) =>
                  i.cartKey === cartKey ? { ...i, quantity } : i
                ),
        })),

      removeItem: (cartKey) =>
        set((state) => ({
          items: state.items.filter((i) => i.cartKey !== cartKey),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "drugmart_website_cart",
    }
  )
);
