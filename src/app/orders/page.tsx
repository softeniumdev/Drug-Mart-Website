"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, X } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { fetchMyOrders, trackOrder } from "@/services/api/orders";
import type { OrderDto } from "@/models/order.model";
import { ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

function getStatusBadgeStyle(status: string): { bg: string; text: string } {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complet")) {
    return { bg: "#EBF9E6", text: "#186139" };
  }
  if (s.includes("cancel") || s.includes("reject")) {
    return { bg: "#FDECEC", text: "#D32F2F" };
  }
  if (s.includes("dispatch") || s.includes("ship") || s.includes("way")) {
    return { bg: "#E8F4FD", text: "#0277BD" };
  }
  return { bg: "#FFF8E1", text: "#B26A00" };
}

export default function OrdersPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);

  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);

  const loadOrders = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const models = await fetchMyOrders();
      setOrders(models.map((o) => o.toDto()));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load order history."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleSelectOrder(order: OrderDto) {
    setSelectedOrder(order);
    try {
      const fresh = await trackOrder(order.id);
      if (fresh) {
        setSelectedOrder(fresh.toDto());
      }
    } catch {
      // Keep existing order details if tracking refresh fails
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-5xl space-y-6">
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
                ORDER HISTORY
              </h1>
              <p className="text-xs font-medium text-[#666666]">
                Track your current &amp; past pharmacy orders
              </p>
            </div>
          </div>

          {token && (
            <button
              type="button"
              onClick={loadOrders}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#186139] shadow-xs transition hover:bg-[#EBF9E6]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {/* Unauthenticated State */}
        {!token ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-[0_2px_9px_rgba(224,224,224,0.3)]">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EBF9E6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/drawer-orders.svg" alt="" className="h-9 w-9" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#212121]">
              Login to View Order History
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#666666]">
              Sign in to see your placed orders, live delivery status, and order
              invoices.
            </p>
            <Link
              href={ROUTES.login}
              className="mt-6 rounded-full bg-[#186139] px-7 py-3 text-sm font-bold text-white transition hover:opacity-95"
            >
              Login / Register
            </Link>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-[18px] bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[24px] bg-white p-8 text-center shadow-xs">
            <p className="text-sm font-semibold text-[#D32F2F]">{error}</p>
            <button
              type="button"
              onClick={loadOrders}
              className="mt-4 rounded-full bg-[#186139] px-5 py-2 text-xs font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-[0_2px_9px_rgba(224,224,224,0.3)]">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EBF9E6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/drawer-orders.svg" alt="" className="h-9 w-9" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#212121]">
              No Orders Yet
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#666666]">
              You haven&apos;t placed any orders yet. Start browsing medicines
              or upload a prescription.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={ROUTES.categories}
                className="rounded-full bg-[#186139] px-6 py-2.5 text-sm font-bold text-white"
              >
                Browse Medicines
              </Link>
              <Link
                href={ROUTES.prescriptions}
                className="rounded-full border border-[#186139] px-6 py-2.5 text-sm font-bold text-[#186139]"
              >
                Upload Prescription
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {orders.map((order) => {
              const badge = getStatusBadgeStyle(order.status);
              const imgSrc =
                order.primaryImageUrl ||
                (order.isPrescription
                  ? "/images/prescription-clipboard.png"
                  : "");

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => handleSelectOrder(order)}
                  className="flex min-h-[120px] w-full overflow-hidden rounded-[18px] bg-white text-left shadow-[0_2px_9px_rgba(224,224,224,0.3)] transition hover:ring-1 hover:ring-[#186139]/35"
                >
                  {/* Left Image Container (matching Mobile OrderHistoryItemCard) */}
                  <div className="flex w-28 shrink-0 items-center justify-center bg-[#E6F4E2]/80 p-3 sm:w-32">
                    {imgSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgSrc}
                        alt={order.displayOrderTitle}
                        className="h-20 w-20 object-contain"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src="/icons/capsule.svg"
                        alt=""
                        className="h-10 w-10 opacity-70"
                      />
                    )}
                  </div>

                  {/* Right Info Area */}
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-1 text-sm font-semibold text-[#1B1A1F] sm:text-base">
                        {order.displayOrderTitle}
                      </span>
                      <span
                        className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: badge.bg,
                          color: badge.text,
                        }}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-1 text-xs text-[#666666]">
                      {order.items.length > 0
                        ? `${order.items.length} ${order.items.length === 1 ? "item" : "items"} • ${order.items[0].name}`
                        : order.pharmacyName}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        className="text-base font-bold"
                        style={{ color: BRAND_COLORS.primaryGreen }}
                      >
                        {order.formattedTotal}
                      </span>
                      {order.formattedDate && (
                        <span className="text-[11px] font-medium text-[#767A7D]">
                          {order.formattedDate}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail / Tracking Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[24px] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#212121]">
                  {selectedOrder.displayOrderTitle}
                </h3>
                <p className="text-xs text-[#666666]">
                  {selectedOrder.formattedDate} • {selectedOrder.paymentMethod}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full p-1.5 hover:bg-[#F4F4F4]"
              >
                <X className="h-5 w-5 text-[#666666]" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-[#EBF9E6] px-4 py-2.5">
                <span className="font-semibold text-[#186139]">Status</span>
                <span className="font-bold text-[#186139]">
                  {selectedOrder.status}
                </span>
              </div>

              {selectedOrder.deliveryAddress && (
                <div>
                  <p className="text-xs font-bold uppercase text-[#767A7D]">
                    Delivery Address
                  </p>
                  <p className="mt-1 text-sm text-[#212121]">
                    {selectedOrder.deliveryAddress}
                  </p>
                </div>
              )}

              {selectedOrder.items.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase text-[#767A7D]">
                    Items ({selectedOrder.items.length})
                  </p>
                  <div className="space-y-2 rounded-xl border border-[#F0F0F0] p-3">
                    {selectedOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <span className="text-[#212121]">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="font-bold text-[#186139]">
                          {item.formattedPrice}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#F0F0F0] pt-3">
                <span className="font-bold text-[#212121]">Total Amount</span>
                <span className="text-lg font-extrabold text-[#186139]">
                  {selectedOrder.formattedTotal}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
