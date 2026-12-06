"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Briefcase,
  CheckCircle2,
  FileText,
  Home,
  Loader2,
  MapPin,
  Phone,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  TriangleAlert,
  User,
  X,
} from "lucide-react";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { useLocationStore } from "@/stores/location-store";
import { createOrder, validateCoupon } from "@/services/api/orders";
import { useDeliveryFee } from "@/hooks/use-delivery-fee";
import {
  deleteUserAddress,
  fetchUserAddresses,
  setDefaultUserAddress,
} from "@/services/api/addresses";
import { formatAddressParts, type AddressDto } from "@/models/address.model";
import { AddressModal } from "@/components/layout/address-modal";
import {
  OrderPlacingOverlay,
  SuccessBurst,
} from "@/components/checkout/order-placing-overlay";
import { formatPKR, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

/** Splits a saved address into the two display lines used on mobile, with no repeated pieces. */
function getAddressLines(addr: AddressDto) {
  const primary = formatAddressParts([addr.addressLine1]);
  const seen = new Set(primary.split(",").map((p) => p.trim().toLowerCase()));
  const secondary = formatAddressParts([addr.addressLine2, addr.city])
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && !seen.has(p.toLowerCase()))
    .join(", ");
  return { primary, secondary };
}

function pickPreferred(list: AddressDto[], keepId: string | null) {
  return (
    list.find((a) => a.id === keepId) ??
    list.find((a) => a.isDefault) ??
    list[0] ??
    null
  );
}

function getAddressLabelIcon(label: string) {
  const normalized = label.trim().toLowerCase();
  if (normalized === "home") return Home;
  if (normalized === "work" || normalized === "office") return Briefcase;
  return MapPin;
}

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);

  const setLocation = useLocationStore((s) => s.setLocation);

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<AddressDto[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderCode, setPlacedOrderCode] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [rxAcknowledged, setRxAcknowledged] = useState(false);

  const hasPrescriptionItems = items.some((i) => i.requiresPrescription);

  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
  }, [user, customerName, customerPhone]);

  // Only the selected saved address is used for delivery.
  const selectedAddress =
    savedAddresses.find((a) => a.id === selectedAddressId) ?? null;

  const loadSavedAddresses = useCallback(
    async (preferDefault = false) => {
      if (!token) {
        setSavedAddresses([]);
        setSelectedAddressId(null);
        return;
      }
      setIsLoadingAddresses(true);
      try {
        const list = await fetchUserAddresses();
        setSavedAddresses(list);
        setSelectedAddressId((current) => {
          const next = preferDefault
            ? pickPreferred(list, null)
            : pickPreferred(list, current);
          return next?.id ?? null;
        });
      } catch {
        // Non-blocking
      } finally {
        setIsLoadingAddresses(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void loadSavedAddresses();
  }, [loadSavedAddresses]);

  function handleSelectSavedAddress(addr: AddressDto) {
    setSelectedAddressId(addr.id);
    setConfirmDeleteId(null);
    setLocation({
      address: addr.formattedSummary,
      city: addr.city,
      label: addr.label,
      latitude: addr.latitude,
      longitude: addr.longitude,
    });
    if (token && !addr.isDefault) {
      setSavedAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === addr.id }))
      );
      void setDefaultUserAddress(addr.id).catch(() => undefined);
    }
  }

  async function handleDeleteAddress(id: string) {
    setDeletingId(id);
    try {
      await deleteUserAddress(id);
      const remaining = savedAddresses.filter((a) => a.id !== id);
      setSavedAddresses(remaining);
      if (selectedAddressId === id) {
        const next = pickPreferred(remaining, null);
        if (next) {
          handleSelectSavedAddress(next);
        } else {
          setSelectedAddressId(null);
          setLocation({ address: "", city: "", label: "", latitude: null, longitude: null });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete address.");
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  function handleCloseAddressModal() {
    setAddressModalOpen(false);
    // A newly saved address becomes the default, so select it.
    void loadSavedAddresses(true);
  }

  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  // All cart items come from one pharmacy branch; it is sent so the order reaches that branch.
  const {
    deliveryFee,
    amountForFreeDelivery,
    isLoading: isLoadingDelivery,
    pharmacyId,
  } = useDeliveryFee(items, subtotal);
  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const totalPayable = Math.max(subtotal + deliveryFee - discount, 0);

  // Re-check an applied coupon whenever the cart total changes (minimum order, % discounts).
  const appliedCouponCode = appliedCoupon?.code;
  useEffect(() => {
    if (!appliedCouponCode) return;
    let cancelled = false;
    validateCoupon(appliedCouponCode, subtotal, pharmacyId).then((result) => {
      if (cancelled) return;
      if (result.valid) {
        setAppliedCoupon({ code: result.code, discount: result.discountAmount });
      } else {
        setAppliedCoupon(null);
        setCouponMessage({ text: result.message, isError: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [appliedCouponCode, subtotal, pharmacyId]);

  async function handleApplyCoupon() {
    const code = couponInput.trim();
    if (!code) {
      setCouponMessage({ text: "Please enter a coupon code.", isError: true });
      return;
    }
    setIsApplyingCoupon(true);
    setCouponMessage(null);
    const result = await validateCoupon(code, subtotal, pharmacyId);
    setIsApplyingCoupon(false);
    if (result.valid) {
      setAppliedCoupon({ code: result.code, discount: result.discountAmount });
      setCouponInput("");
      setCouponMessage({
        text: `${result.code} applied — you save ${formatPKR(result.discountAmount)}.`,
        isError: false,
      });
    } else {
      setAppliedCoupon(null);
      setCouponMessage({ text: result.message, isError: true });
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponMessage(null);
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      router.push(
        `${ROUTES.login}?redirect=${encodeURIComponent(ROUTES.checkout)}`
      );
      return;
    }
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    if (!customerName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!customerPhone.trim()) {
      setError("Please enter your phone number.");
      return;
    }
    if (!selectedAddress) {
      setError("Please add or select a delivery address.");
      return;
    }
    if (hasPrescriptionItems && !rxAcknowledged) {
      setError(
        "Your cart has prescription medicines. Please confirm you will provide a valid prescription."
      );
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      // Keep the "placing order" animation on screen long enough to read.
      const minDelay = new Promise((resolve) => setTimeout(resolve, 2600));
      const orderRequest = createOrder({
        customer_id: user?.id,
        customer_name: customerName.trim(),
        customer_email: user?.email || undefined,
        customer_phone: customerPhone.trim(),
        items: items.map((item) => ({
          product_id: item.productId,
          name: item.name,
          type: item.selectedUnit,
          unit: item.selectedUnit,
          quantity: item.quantity,
          price: item.unitPrice,
        })),
        delivery_address: selectedAddress.formattedSummary,
        delivery_latitude: selectedAddress.latitude,
        delivery_longitude: selectedAddress.longitude,
        payment_method: paymentMethod,
        pharmacy_id: pharmacyId || undefined,
        coupon_code: appliedCoupon?.code,
        notes: notes.trim() || undefined,
      });
      const [res] = await Promise.all([orderRequest, minDelay]);
      const code = res.order?.orderCode || res.order?.id || "Confirmed";
      setPlacedOrderCode(code);
      clearCart();
      window.scrollTo({ top: 0, behavior: "smooth" });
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
        <div
          className="w-full max-w-md rounded-[28px] bg-white p-8 text-center shadow-[0_4px_20px_rgba(0,0,0,0.05)]"
          style={{ animation: "dm-card-in 420ms cubic-bezier(.2,.9,.3,1.1) both" }}
        >
          <div className="relative mx-auto h-40 w-40">
            <SuccessBurst />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/order-success.png"
              alt="Order Placed"
              className="relative h-40 w-40 object-contain"
              style={{ animation: "dm-pop 520ms cubic-bezier(.2,.9,.3,1.2) both" }}
            />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#1B1A1F]">
            Order Placed Successfully!
          </h1>
          <p className="mt-2 text-sm text-[#747272]">
            Order{" "}
            <span className="font-bold text-[#186139]">
              {placedOrderCode.startsWith("#") ? placedOrderCode : `#${placedOrderCode}`}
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
              <h1 className="text-lg font-extrabold tracking-wide text-[#1B1A1F] sm:text-xl">
                CHECKOUT
              </h1>
              <p className="text-xs font-medium text-[#747272]">
                Confirm your delivery address &amp; place your order
              </p>
            </div>
          </div>

          <Link
            href={ROUTES.cart}
            className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#186139] shadow-xs transition hover:bg-[#EBF9E6] sm:text-sm"
          >
            Edit Cart ({totalItemsCount})
          </Link>
        </div>

        {!token && !user && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#186139]/25 bg-[#EBF9E6] px-4 py-3 text-sm text-[#186139]">
            <span className="font-semibold">
              Please login to place your order and access your saved addresses.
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
          className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Column: Customer, Saved Addresses & Payment */}
          <div className="space-y-5 lg:col-span-7">
            {/* Section 1: Contact Information */}
            <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#F4F4F4] pb-3.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                  <User className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1B1A1F]">
                    Contact Information
                  </h2>
                  <p className="text-xs text-[#747272]">
                    Rider will contact you on this number
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#5A575D]">
                    Full Name <span className="text-[#F54F4F]">*</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767A7D]" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="h-12 w-full rounded-xl border border-[#E7E7E7] bg-[#F7F6F4] pl-10 pr-3.5 text-sm font-medium text-[#1B1A1F] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#5A575D]">
                    Phone Number <span className="text-[#F54F4F]">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767A7D]" />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="03XX-XXXXXXX"
                      className="h-12 w-full rounded-xl border border-[#E7E7E7] bg-[#F7F6F4] pl-10 pr-3.5 text-sm font-medium text-[#1B1A1F] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Delivery Address (saved addresses, mobile style) */}
            <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                    <MapPin className="h-4 w-4" strokeWidth={2.2} />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#1B1A1F]">
                      Delivery Address
                    </h2>
                    <p className="text-xs font-medium text-[#747272]">
                      Your order will be delivered to the selected address
                    </p>
                  </div>
                </div>

                {token && (
                  <button
                    type="button"
                    onClick={() => setAddressModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#186139] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                    <span>Add New Address</span>
                  </button>
                )}
              </div>

              {!token ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-dashed border-[#E7E7E7] bg-[#F7F6F4] px-5 py-4">
                  <p className="text-sm font-medium text-[#747272]">
                    Login to choose or add a delivery address.
                  </p>
                  <Link
                    href={`${ROUTES.login}?redirect=${encodeURIComponent(ROUTES.checkout)}`}
                    className="rounded-full bg-[#186139] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Login
                  </Link>
                </div>
              ) : isLoadingAddresses && savedAddresses.length === 0 ? (
                <div className="space-y-3">
                  <div className="h-28 animate-pulse rounded-[18px] bg-[#F4F4F4]" />
                  <div className="h-28 animate-pulse rounded-[18px] bg-[#F4F4F4]" />
                </div>
              ) : savedAddresses.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(true)}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-[#186139]/40 bg-[#F7F6F4] px-5 py-8 text-center transition hover:bg-[#EBF9E6]/60"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EBF9E6] text-[#186139]">
                    <Plus className="h-5 w-5" strokeWidth={2.4} />
                  </span>
                  <span className="text-base font-semibold text-[#1B1A1F]">
                    Add Delivery Address
                  </span>
                  <span className="text-sm font-medium text-[#747272]">
                    Save your Home or Work address for delivery
                  </span>
                </button>
              ) : (
                <div className="space-y-3">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    const { primary, secondary } = getAddressLines(addr);
                    const LabelIcon = getAddressLabelIcon(addr.label);
                    const isConfirming = confirmDeleteId === addr.id;
                    const isDeleting = deletingId === addr.id;

                    return (
                      <div
                        key={addr.id}
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onClick={() => handleSelectSavedAddress(addr)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelectSavedAddress(addr);
                          }
                        }}
                        className={`flex cursor-pointer flex-col rounded-[18px] border bg-white p-4 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-[#186139]/30 sm:p-5 ${
                          isSelected
                            ? "border-[#186139] shadow-[0_4px_14px_rgba(24,97,57,0.10)]"
                            : "border-[#F4F4F4] hover:border-[#186139]/40"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              isSelected
                                ? "bg-[#186139] text-white"
                                : "bg-[#EBF9E6] text-[#186139]"
                            }`}
                          >
                            <LabelIcon className="h-4 w-4" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-semibold text-[#1B1A1F]">
                                {addr.label}
                              </span>
                              {addr.isDefault && (
                                <span className="rounded-[10px] bg-[#EBF9E6] px-2.5 py-0.5 text-[10px] font-bold text-[#186139]">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-medium leading-snug text-[#747272]">
                              {primary}
                            </p>
                            {secondary && (
                              <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-[#747272]">
                                {secondary}
                              </p>
                            )}
                            {addr.phone && (
                              <p className="mt-1 text-sm font-medium text-[#747272]">
                                {addr.phone}
                              </p>
                            )}
                          </div>

                          {/* Radio, as on mobile */}
                          <span
                            aria-hidden
                            className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
                              isSelected ? "border-[#186139]" : "border-[#CFCFCF]"
                            }`}
                          >
                            {isSelected && (
                              <span className="h-3 w-3 rounded-full bg-[#186139]" />
                            )}
                          </span>
                        </div>

                        <div
                          className="mt-4 flex items-center justify-end gap-3 border-t border-[#F4F4F4] pt-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isConfirming ? (
                            <>
                              <span className="mr-auto text-xs font-medium text-[#747272]">
                                Delete this address?
                              </span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-full border border-[#E7E7E7] px-3 py-1 text-xs font-semibold text-[#1B1A1F] hover:bg-[#F7F6F4]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => void handleDeleteAddress(addr.id)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#F54F4F] px-3 py-1 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                              >
                                {isDeleting && (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                )}
                                Delete
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(addr.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F54F4F] hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section 3: Payment Method & Order Notes */}
            <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#F4F4F4] pb-3.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                  <Banknote className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1B1A1F]">
                    Payment &amp; Instructions
                  </h2>
                  <p className="text-xs text-[#747272]">
                    Select payment option &amp; optional rider notes
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#5A575D]">
                    Payment Method
                  </label>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                      paymentMethod === "COD"
                        ? "border-[#186139] bg-[#EBF9E6] ring-1 ring-[#186139]"
                        : "border-[#E7E7E7] bg-[#F7F6F4]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#186139] text-white">
                        <Banknote className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#1B1A1F]">
                          Cash on Delivery (COD)
                        </p>
                        <p className="text-xs text-[#747272]">
                          Pay in cash when your medicines arrive at your door
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#186139]" />
                  </button>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#5A575D]">
                    Order Notes (Optional)
                  </label>
                  <div className="relative">
                    <FileText className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767A7D]" />
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any instructions for delivery rider (e.g. ring bell, call on arrival)"
                      className="h-12 w-full rounded-xl border border-[#E7E7E7] bg-[#F7F6F4] pl-10 pr-3.5 text-sm font-medium text-[#1B1A1F] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#F54F4F]">
                  {error}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Spacious Order Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="overflow-hidden rounded-[18px] border border-[#F4F4F4] bg-white shadow-[0_6px_24px_rgba(24,97,57,0.08)]">
              <div className="flex items-center justify-between border-b border-[#F4F4F4] bg-[#EBF9E6] px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="h-5 w-5 text-[#186139]" />
                  <h2 className="text-base font-bold text-[#1B1A1F]">
                    Order Summary
                  </h2>
                </div>
                <span className="rounded-full bg-[#EBF9E6] px-3 py-1 text-xs font-bold text-[#186139]">
                  {totalItemsCount}{" "}
                  {totalItemsCount === 1 ? "Item" : "Items"}
                </span>
              </div>

              <div className="p-6">
                <div className="space-y-3 lg:max-h-[calc(100vh-380px)] lg:overflow-y-auto lg:pr-1">
                  {items.map((item) => (
                    <div
                      key={item.cartKey}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#F4F4F4] bg-[#F7F6F4] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#1B1A1F]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#747272]">
                          {item.selectedUnit} × {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-[#186139]">
                        {formatPKR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 border-t border-[#F4F4F4] pt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#747272]">
                    <Tag className="h-3.5 w-3.5" /> Coupon Code
                  </p>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-xl border border-[#186139]/30 bg-[#EBF9E6] px-3.5 py-2.5">
                      <span className="text-sm font-bold text-[#186139]">
                        {appliedCoupon.code}
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        aria-label="Remove coupon"
                        className="flex items-center gap-1 text-xs font-bold text-[#F54F4F] hover:underline"
                      >
                        <X className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleApplyCoupon();
                          }
                        }}
                        placeholder="Enter coupon code"
                        className="h-11 min-w-0 flex-1 rounded-xl border border-[#E7E7E7] bg-[#F7F6F4] px-3.5 text-sm font-semibold uppercase text-[#1B1A1F] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                      />
                      <button
                        type="button"
                        onClick={() => void handleApplyCoupon()}
                        disabled={isApplyingCoupon || items.length === 0}
                        className="h-11 shrink-0 rounded-xl bg-[#186139] px-4 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-50"
                      >
                        {isApplyingCoupon ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Apply"
                        )}
                      </button>
                    </div>
                  )}
                  {couponMessage && (
                    <p
                      className={`mt-2 text-xs font-semibold ${
                        couponMessage.isError ? "text-[#F54F4F]" : "text-[#186139]"
                      }`}
                    >
                      {couponMessage.text}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[#F4F4F4] pt-4 text-sm">
                  <div className="flex items-center justify-between text-[#747272]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#1B1A1F]">
                      {formatPKR(subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#747272]">
                    <div className="flex items-center gap-2">
                      <span>Delivery Fee</span>
                      {!isLoadingDelivery && deliveryFee === 0 && (
                        <span className="rounded-md bg-[#EBF9E6] px-2 py-0.5 text-[10px] font-bold text-[#186139]">
                          FREE
                        </span>
                      )}
                    </div>
                    {isLoadingDelivery ? (
                      <span className="h-4 w-14 animate-pulse rounded bg-[#F4F4F4]" />
                    ) : (
                      <span
                        className={`font-semibold ${
                          deliveryFee === 0 ? "text-[#186139]" : "text-[#1B1A1F]"
                        }`}
                      >
                        {formatPKR(deliveryFee)}
                      </span>
                    )}
                  </div>
                  {amountForFreeDelivery > 0 && (
                    <p className="rounded-lg bg-[#EBF9E6] px-3 py-2 text-xs font-medium text-[#186139]">
                      Add {formatPKR(amountForFreeDelivery)} more to get free
                      delivery.
                    </p>
                  )}
                  {discount > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between text-[#747272]">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span className="font-semibold text-[#186139]">
                        − {formatPKR(discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-dashed border-[#E7E7E7] pt-3">
                    <span className="text-base font-bold text-[#1B1A1F]">
                      Total Payable
                    </span>
                    <span
                      className="text-2xl font-extrabold"
                      style={{ color: BRAND_COLORS.primaryGreen }}
                    >
                      {formatPKR(totalPayable)}
                    </span>
                  </div>
                </div>

                {hasPrescriptionItems && (
                  <div className="mt-5 rounded-2xl border border-[#F5D58A] bg-[#FFF8E6] p-3.5 text-xs text-[#7A5600]">
                    <div className="flex items-start gap-2">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="space-y-2">
                        <p className="font-semibold">
                          Some medicines in your cart need a doctor&apos;s
                          prescription. A pharmacist will verify it before
                          dispatch.
                        </p>
                        <Link
                          href={ROUTES.prescriptions}
                          className="inline-block font-bold text-[#186139] underline"
                        >
                          Upload prescription
                        </Link>
                        <label className="flex cursor-pointer items-start gap-2 font-medium">
                          <input
                            type="checkbox"
                            checked={rxAcknowledged}
                            onChange={(e) => setRxAcknowledged(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#186139]"
                          />
                          <span>
                            I have uploaded or will show a valid prescription to
                            the rider.
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || items.length === 0}
                  className="mt-5 flex w-full items-center justify-center rounded-full bg-[#186139] py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Placing Order..."
                    : !token
                      ? "Login to Place Order"
                      : `Confirm & Place Order · ${formatPKR(totalPayable)}`}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      <OrderPlacingOverlay open={isSubmitting} />

      <AddressModal
        isOpen={addressModalOpen}
        onClose={handleCloseAddressModal}
        showSavedAddresses={false}
      />
    </div>
  );
}
