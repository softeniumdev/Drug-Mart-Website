"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/cart-store";
import { formatPKR, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";
import { useDeliveryFee } from "@/hooks/use-delivery-fee";
import { ProceedToCheckoutButton } from "@/components/cart/proceed-to-checkout-button";

export default function CartPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const { deliveryFee, amountForFreeDelivery, isLoading: isLoadingDelivery } =
    useDeliveryFee(items, subtotal);
  const totalAmount = subtotal + deliveryFee;

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] py-6">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-xs transition hover:bg-[#EBF9E6]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/back-arrow.svg" alt="" className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold tracking-wide text-[#212121] sm:text-xl">
                MY CART
              </h1>
              <p className="text-xs font-medium text-[#666666]">
                {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"} in
                your cart
              </p>
            </div>
          </div>

          <Link
            href={ROUTES.orders}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#186139] shadow-xs transition hover:bg-[#EBF9E6] sm:text-sm"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/drawer-orders.svg" alt="" className="h-4 w-4" />
            <span>Order History</span>
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-[0_2px_9px_rgba(224,224,224,0.3)]">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EBF9E6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/mobile-cart.svg" alt="" className="h-9 w-9" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#212121]">
              Your cart is empty
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#666666]">
              Add medicines or healthcare essentials from any category to start
              your order.
            </p>
            <Link
              href={ROUTES.categories}
              className="mt-6 rounded-full bg-[#186139] px-7 py-3 text-sm font-bold text-white transition hover:opacity-95"
            >
              Browse Categories
            </Link>
          </div>
        ) : (
          <div className="space-y-6 pb-4 tabular-nums">
            {/* Cart Item Cards */}
            <div className="space-y-3.5">
              {items.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex min-h-[120px] overflow-hidden rounded-[18px] bg-white shadow-[0_2px_9px_rgba(224,224,224,0.3)]"
                >
                  {/* Left Image Box (#E6F4E2 at 80% opacity matching Mobile) */}
                  <Link
                    href={ROUTES.productDetail(item.productId)}
                    className="flex w-28 shrink-0 items-center justify-center bg-[#E6F4E2]/80 p-3 sm:w-32"
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-24 w-24 object-contain"
                      />
                    ) : (
                      <span className="text-xs text-[#767A7D]">No Image</span>
                    )}
                  </Link>

                  {/* Right Content */}
                  <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={ROUTES.productDetail(item.productId)}
                          className="line-clamp-1 text-sm font-semibold text-[#1B1A1F] hover:text-[#186139] sm:text-base"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-semibold text-[#666666]">
                            {item.selectedUnit}
                          </span>
                          {item.requiresPrescription && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#EBF9E6] px-2 py-0.5 text-[11px] font-semibold text-[#186139]">
                              Rx Required
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-1.5 transition hover:bg-red-50"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/icons/delete-red.svg"
                          alt=""
                          className="h-4 w-4"
                        />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span
                        className="text-base font-bold sm:text-lg"
                        style={{ color: BRAND_COLORS.primaryGreen }}
                      >
                        {formatPKR(item.unitPrice * item.quantity)}
                      </span>

                      {/* Quantity Pill */}
                      <div className="flex h-9 items-center gap-2 rounded-full border border-[#F0F0F0] bg-[#FAFAFA] px-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-base font-semibold text-[#666666] shadow-xs"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                        </button>
                        <span className="min-w-5 text-center text-sm font-bold text-[#212121]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-base font-semibold text-[#186139] shadow-xs"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Sticky Bottom Order Summary Card */}
            <div className="sticky bottom-3 z-20 overflow-hidden rounded-[22px] border border-[#DCEADC] bg-white shadow-[0_-8px_28px_rgba(24,97,57,0.12)]">
              <div className="flex items-center justify-between border-b border-[#F2F5F2] bg-[#F4FAF3] px-5 py-3 sm:px-6">
                <h2 className="text-sm font-bold text-[#1B1A1F] sm:text-base">
                  Order Summary
                </h2>
                <span className="rounded-full bg-[#EBF9E6] px-3 py-1 text-xs font-bold text-[#186139]">
                  {totalItemsCount} {totalItemsCount === 1 ? "Item" : "Items"}
                </span>
              </div>

              <div className="space-y-2.5 p-4 text-sm sm:p-5">
                <div className="flex items-center justify-between text-[#666666]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#212121]">
                    {formatPKR(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[#666666]">
                  <div className="flex items-center gap-2">
                    <span>Delivery Fee</span>
                    {!isLoadingDelivery && deliveryFee === 0 && (
                      <span className="rounded-md bg-[#EBF9E6] px-2 py-0.5 text-[10px] font-bold text-[#186139]">
                        FREE
                      </span>
                    )}
                  </div>
                  {isLoadingDelivery ? (
                    <span className="h-4 w-14 animate-pulse rounded bg-[#EEF2EE]" />
                  ) : (
                    <span
                      className={`font-semibold ${
                        deliveryFee === 0 ? "text-[#186139]" : "text-[#212121]"
                      }`}
                    >
                      {formatPKR(deliveryFee)}
                    </span>
                  )}
                </div>
                {amountForFreeDelivery > 0 && (
                  <p className="rounded-lg bg-[#F4FAF3] px-3 py-2 text-xs font-medium text-[#186139]">
                    Add {formatPKR(amountForFreeDelivery)} more to get free
                    delivery.
                  </p>
                )}
                <p className="text-[11px] text-[#6B716D]">
                  Have a coupon? Apply it at checkout.
                </p>

                <div className="flex flex-col gap-3 border-t border-dashed border-[#E5E7EB] pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#767A7D]">
                      Total Payable
                    </p>
                    <p
                      className="text-2xl font-extrabold"
                      style={{ color: BRAND_COLORS.primaryGreen }}
                    >
                      {formatPKR(totalAmount)}
                    </p>
                  </div>

                  <ProceedToCheckoutButton className="px-8 py-3.5" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
