"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/cart-store";
import { validateCoupon } from "@/services/api/orders";
import { formatPKR, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

export default function CartPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const [couponCode, setCouponCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const deliveryFee = 0;
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponCode.trim();
    if (!code) return;

    setIsValidatingCoupon(true);
    setCouponError(null);
    setCouponMessage(null);
    try {
      const res = await validateCoupon(code, subtotal);
      if (res.success) {
        setDiscountAmount(Number(res.discount_amount ?? 0));
        setAppliedCoupon(code.toUpperCase());
        setCouponMessage(res.message || "Coupon applied successfully!");
      } else {
        setCouponError(res.message || "Invalid coupon code.");
      }
    } catch (err) {
      setCouponError(
        err instanceof Error ? err.message : "Could not validate coupon."
      );
    } finally {
      setIsValidatingCoupon(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-6xl space-y-6">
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
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Cart Item Cards (matching Mobile CartItemCard) */}
            <div className="space-y-3.5 lg:col-span-7">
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
                          −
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
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Column: Coupon + Order Summary (matching Mobile CartOrderSummaryCard) */}
            <div className="space-y-4 lg:col-span-5">
              {/* Coupon Card */}
              <form
                onSubmit={handleApplyCoupon}
                className="rounded-[18px] border border-[#F4F4F4] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
              >
                <p className="mb-2.5 text-sm font-semibold text-[#1B1A1F]">
                  Apply Coupon Code
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter promo code"
                    className="flex-1 rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#212121] outline-none focus:border-[#186139]"
                  />
                  <button
                    type="submit"
                    disabled={isValidatingCoupon || !couponCode.trim()}
                    className="rounded-xl bg-[#186139] px-4 py-2 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50 sm:text-sm"
                  >
                    {isValidatingCoupon ? "Checking..." : "Apply"}
                  </button>
                </div>
                {couponMessage && (
                  <p className="mt-2 text-xs font-semibold text-[#186139]">
                    {couponMessage}
                  </p>
                )}
                {couponError && (
                  <p className="mt-2 text-xs font-semibold text-[#D32F2F]">
                    {couponError}
                  </p>
                )}
              </form>

              {/* Order Summary Card */}
              <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
                <h2 className="text-base font-semibold text-[#1B1A1F]">
                  Order Summary
                </h2>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[#747272]">
                    <span>Subtotal ({totalItemsCount} items)</span>
                    <span className="font-semibold text-[#212121]">
                      {formatPKR(subtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[#747272]">
                    <div className="flex items-center gap-2">
                      <span>Delivery Fee</span>
                      <span className="rounded-md bg-[#EBF9E6] px-2 py-0.5 text-[10px] font-bold text-[#186139]">
                        FREE
                      </span>
                    </div>
                    <span className="font-semibold text-[#186139]">Rs. 0</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-[#186139]">
                      <span>Discount ({appliedCoupon})</span>
                      <span className="font-semibold">
                        − {formatPKR(discountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="border-t border-[#F0F0F0] pt-3 flex items-center justify-between">
                    <span className="text-base font-bold text-[#1B1A1F]">
                      Total
                    </span>
                    <span
                      className="text-xl font-extrabold"
                      style={{ color: BRAND_COLORS.primaryGreen }}
                    >
                      {formatPKR(totalAmount)}
                    </span>
                  </div>
                </div>

                <Link
                  href={
                    appliedCoupon
                      ? `${ROUTES.checkout}?coupon=${encodeURIComponent(appliedCoupon)}`
                      : ROUTES.checkout
                  }
                  className="mt-5 flex w-full items-center justify-center rounded-full bg-[#186139] py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
                >
                  Proceed to Checkout
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
