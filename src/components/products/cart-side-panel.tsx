"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useCartStore } from "@/stores/cart-store";
import { formatPKR, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";
import { useDeliveryFee } from "@/hooks/use-delivery-fee";
import { ProceedToCheckoutButton } from "@/components/cart/proceed-to-checkout-button";

export function CartSidePanel() {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const { deliveryFee, isLoading: isLoadingDelivery } = useDeliveryFee(
    items,
    subtotal
  );

  if (items.length === 0) return null;

  return (
    <aside className="w-full shrink-0 tabular-nums lg:sticky lg:top-[130px] lg:self-start lg:w-[360px] xl:w-[400px]">
      <div className="flex flex-col overflow-hidden rounded-[24px] border border-[#E7EFE6] bg-white shadow-[0_6px_24px_rgba(24,97,57,0.08)] lg:max-h-[calc(100vh-150px)]">
        {/* Top Summary Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#F2F5F2] bg-[#F4FAF3] px-5 py-4">
          <div>
            <p
              className="text-xl font-extrabold leading-tight"
              style={{ color: BRAND_COLORS.primaryGreen }}
            >
              {formatPKR(subtotal)}
            </p>
            <p className="text-xs font-semibold text-[#666666]">
              Items in Cart ({totalItemsCount})
            </p>
          </div>
          <Link
            href={ROUTES.cart}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#186139] shadow-2xs transition hover:bg-[#EBF9E6]"
          >
            View Cart
          </Link>
        </div>

        {/* Cart Items List */}
        <div className="max-h-72 min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 lg:max-h-none">
          {items.map((item) => (
            <div
              key={item.cartKey}
              className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#F2F4F2] bg-[#FAFBF9] p-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#1B1A1F] sm:text-sm">
                  {item.name}
                </p>
                <p className="text-[11px] font-medium text-[#666666]">
                  {item.selectedUnit} • {formatPKR(item.unitPrice * item.quantity)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <div className="flex h-7 items-center gap-1 rounded-full border border-[#E7E7E7] bg-white px-1">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-[#666666] hover:bg-[#F4F4F4]"
                  >
                    <Minus className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  </button>
                  <span className="min-w-4 text-center text-xs font-bold text-[#212121]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-[#186139] hover:bg-[#EBF9E6]"
                  >
                    <Plus className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.cartKey)}
                  aria-label={`Remove ${item.name}`}
                  className="rounded-lg p-1 transition hover:bg-red-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/delete-red.svg"
                    alt=""
                    className="h-3.5 w-3.5"
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Details Summary */}
        <div className="shrink-0 space-y-2.5 border-t border-[#F0F0F0] px-5 py-4 text-xs sm:text-sm">
          <div className="flex items-center justify-between text-[#666666]">
            <span>Subtotal</span>
            <span className="font-semibold text-[#212121]">
              {formatPKR(subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#666666]">
            <span>Delivery Fee</span>
            <span
              className={`font-bold ${
                deliveryFee === 0 ? "text-[#186139]" : "text-[#212121]"
              }`}
            >
              {isLoadingDelivery
                ? "…"
                : deliveryFee === 0
                  ? "FREE"
                  : formatPKR(deliveryFee)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-dashed border-[#E5E7EB] pt-2.5">
            <span className="font-bold text-[#212121]">Amount Payable</span>
            <span
              className="text-lg font-extrabold"
              style={{ color: BRAND_COLORS.primaryGreen }}
            >
              {formatPKR(subtotal + deliveryFee)}
            </span>
          </div>

          <ProceedToCheckoutButton className="mt-2 flex w-full py-3" />
        </div>
      </div>
    </aside>
  );
}
