"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { useLocationStore } from "@/stores/location-store";
import { createOrder } from "@/services/api/orders";
import { formatPKR, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const savedLocationAddress = useLocationStore((s) => s.address);
  const savedLat = useLocationStore((s) => s.latitude);
  const savedLng = useLocationStore((s) => s.longitude);

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(savedLocationAddress || "");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderCode, setPlacedOrderCode] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
  }, [user, customerName, customerPhone]);

  useEffect(() => {
    if (savedLocationAddress && !address) {
      setAddress(savedLocationAddress);
    }
  }, [savedLocationAddress, address]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!customerPhone.trim()) {
      setError("Please enter your phone number.");
      return;
    }
    if (!address.trim()) {
      setError("Please enter your delivery address.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await createOrder({
        customer_id: user?.id,
        customer_name: customerName.trim(),
        customer_email: user?.email || undefined,
        customer_phone: customerPhone.trim(),
        items: items.map((item) => ({
          product_id: item.productId,
          name: item.name,
          type: item.selectedUnit,
          quantity: item.quantity,
          price: item.unitPrice,
        })),
        delivery_address: address.trim(),
        delivery_latitude: savedLat,
        delivery_longitude: savedLng,
        payment_method: paymentMethod,
        notes: notes.trim() || undefined,
      });
      const code = res.order?.orderCode || res.order?.id || "Confirmed";
      setPlacedOrderCode(code);
      clearCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not place order. Please ensure you are logged in."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (placedOrderCode) {
    return (
      <div className="flex min-h-[75vh] w-full items-center justify-center bg-[#F7F6F4] px-4 py-10">
        <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_4px_20px_rgba(0,0,0,0.05)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/order-success.png"
            alt="Order Placed"
            className="mx-auto h-40 w-40 object-contain"
          />
          <h1 className="mt-4 text-2xl font-extrabold text-[#212121]">
            Order Placed Successfully!
          </h1>
          <p className="mt-2 text-sm text-[#666666]">
            Order{" "}
            <span className="font-bold text-[#186139]">
              #{placedOrderCode}
            </span>{" "}
            has been received and is being prepared.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href={ROUTES.orders}
              className="rounded-full bg-[#186139] py-3 text-sm font-bold text-white transition hover:opacity-95"
            >
              View Order History
            </Link>
            <Link
              href={ROUTES.home}
              className="rounded-full border border-[#186139] py-3 text-sm font-bold text-[#186139] transition hover:bg-[#EBF9E6]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-4xl space-y-6">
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
          <h1 className="text-lg font-extrabold tracking-wide text-[#212121] sm:text-xl">
            CHECKOUT
          </h1>
        </div>

        {!token && !user && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#186139]/25 bg-[#EBF9E6] px-4 py-3 text-sm text-[#186139]">
            <span className="font-semibold">
              Please login to place your order and track it in Order History.
            </span>
            <Link
              href={`${ROUTES.login}?redirect=${encodeURIComponent(ROUTES.checkout)}`}
              className="rounded-full bg-[#186139] px-4 py-1.5 text-xs font-bold text-white"
            >
              Login
            </Link>
          </div>
        )}

        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 gap-6 md:grid-cols-12"
        >
          <div className="space-y-4 rounded-[24px] bg-white p-6 shadow-xs md:col-span-7">
            <h2 className="text-base font-bold text-[#212121]">
              Customer &amp; Delivery Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#666666]">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] p-3 text-sm text-[#212121] outline-none focus:border-[#186139]"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#666666]">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] p-3 text-sm text-[#212121] outline-none focus:border-[#186139]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#666666]">
                Delivery Address *
              </label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Street / Area / City"
                className="w-full rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] p-3 text-sm text-[#212121] outline-none focus:border-[#186139]"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#666666]">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] p-3 text-sm text-[#212121] outline-none focus:border-[#186139]"
              >
                <option value="COD">Cash on Delivery (COD)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#666666]">
                Order Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any instructions for delivery rider"
                className="w-full rounded-xl border border-[#E7E7E7] bg-[#FAFAFA] p-3 text-sm text-[#212121] outline-none focus:border-[#186139]"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-[#D32F2F]">
                {error}
              </p>
            )}
          </div>

          <div className="h-fit space-y-4 rounded-[24px] bg-white p-6 shadow-xs md:col-span-5">
            <h2 className="text-base font-bold text-[#212121]">
              Order Summary ({items.length})
            </h2>
            <div className="max-h-48 space-y-2 overflow-y-auto text-xs">
              {items.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex items-center justify-between gap-2 text-[#4B5563]"
                >
                  <span className="line-clamp-1">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="shrink-0 font-semibold text-[#212121]">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-[#F0F0F0] pt-3">
              <span className="text-sm font-bold text-[#212121]">Total</span>
              <span
                className="text-xl font-extrabold"
                style={{ color: BRAND_COLORS.primaryGreen }}
              >
                {formatPKR(subtotal)}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || items.length === 0}
              className="w-full rounded-full bg-[#186139] py-3.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              {isSubmitting ? "Placing Order..." : "Confirm & Place Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
