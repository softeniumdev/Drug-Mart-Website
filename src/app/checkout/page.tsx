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
  LocateFixed,
  MapPin,
  Phone,
  Plus,
  ShoppingBag,
  Tag,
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
  fetchUserAddresses,
  setDefaultUserAddress,
} from "@/services/api/addresses";
import type { AddressDto } from "@/models/address.model";
import { AddressModal } from "@/components/layout/address-modal";
import { formatPKR, ROUTES } from "@/lib/constants";
import { BRAND_COLORS } from "@/lib/theme";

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

  const savedLocationAddress = useLocationStore((s) => s.address);
  const savedLocationLabel = useLocationStore((s) => s.label);
  const savedLat = useLocationStore((s) => s.latitude);
  const savedLng = useLocationStore((s) => s.longitude);
  const isDetectingLocation = useLocationStore((s) => s.isDetecting);
  const detectCurrentLocation = useLocationStore(
    (s) => s.detectCurrentLocation
  );
  const setLocation = useLocationStore((s) => s.setLocation);

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(savedLocationAddress || "");
  const [deliveryLat, setDeliveryLat] = useState<number | null>(savedLat);
  const [deliveryLng, setDeliveryLng] = useState<number | null>(savedLng);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("current");
  const [savedAddresses, setSavedAddresses] = useState<AddressDto[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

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

  useEffect(() => {
    if (savedLocationAddress && !address) {
      setAddress(savedLocationAddress);
      setDeliveryLat(savedLat);
      setDeliveryLng(savedLng);
    }
  }, [savedLocationAddress, savedLat, savedLng, address]);

  const loadSavedAddresses = useCallback(async () => {
    if (!token) {
      setSavedAddresses([]);
      return;
    }
    setIsLoadingAddresses(true);
    try {
      const list = await fetchUserAddresses();
      setSavedAddresses(list);
      // Match current location or pick default if address is empty
      const matched = list.find(
        (a) =>
          (savedLocationAddress &&
            a.formattedSummary === savedLocationAddress) ||
          a.isDefault
      );
      if (matched && !address) {
        setSelectedAddressId(matched.id);
        setAddress(matched.formattedSummary || matched.addressLine1);
        setDeliveryLat(matched.latitude ?? savedLat);
        setDeliveryLng(matched.longitude ?? savedLng);
      }
    } catch {
      // Non-blocking
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [token, savedLocationAddress, savedLat, savedLng, address]);

  useEffect(() => {
    void loadSavedAddresses();
  }, [loadSavedAddresses]);

  function handleSelectSavedAddress(addr: AddressDto) {
    const fullText = addr.formattedSummary || addr.addressLine1;
    setSelectedAddressId(addr.id);
    setAddress(fullText);
    setDeliveryLat(addr.latitude);
    setDeliveryLng(addr.longitude);
    setLocation({
      address: fullText,
      city: addr.city,
      label: addr.label,
      latitude: addr.latitude,
      longitude: addr.longitude,
    });
    if (token && !addr.isDefault) {
      void setDefaultUserAddress(addr.id).catch(() => undefined);
    }
  }

  async function handleUseCurrentLocation() {
    setSelectedAddressId("current");
    const details = await detectCurrentLocation();
    if (details?.fullAddress) {
      setAddress(details.fullAddress);
      const state = useLocationStore.getState();
      setDeliveryLat(state.latitude);
      setDeliveryLng(state.longitude);
    } else if (savedLocationAddress) {
      setAddress(savedLocationAddress);
      setDeliveryLat(savedLat);
      setDeliveryLng(savedLng);
    }
  }

  function handleCloseAddressModal() {
    setAddressModalOpen(false);
    const latest = useLocationStore.getState();
    if (latest.address) {
      setAddress(latest.address);
      setDeliveryLat(latest.latitude);
      setDeliveryLng(latest.longitude);
    }
    void loadSavedAddresses();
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
    if (!address.trim()) {
      setError("Please select or enter your delivery address.");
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
      const res = await createOrder({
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
        delivery_address: address.trim(),
        delivery_latitude: deliveryLat,
        delivery_longitude: deliveryLng,
        payment_method: paymentMethod,
        pharmacy_id: pharmacyId || undefined,
        coupon_code: appliedCoupon?.code,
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
                CHECKOUT
              </h1>
              <p className="text-xs font-medium text-[#666666]">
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
            <div className="rounded-[24px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#F2F5F2] pb-3.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                  <User className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#1B1A1F] sm:text-base">
                    Contact Information
                  </h2>
                  <p className="text-xs text-[#666666]">
                    Rider will contact you on this number
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5563]">
                    Full Name <span className="text-[#D32F2F]">*</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C938E]" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className="h-12 w-full rounded-xl border border-[#E2E8E2] bg-[#FAFBF9] pl-10 pr-3.5 text-sm font-medium text-[#212121] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5563]">
                    Phone Number <span className="text-[#D32F2F]">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C938E]" />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="03XX-XXXXXXX"
                      className="h-12 w-full rounded-xl border border-[#E2E8E2] bg-[#FAFBF9] pl-10 pr-3.5 text-sm font-medium text-[#212121] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Delivery Address + Saved Addresses */}
            <div className="rounded-[24px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F2F5F2] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                    <MapPin className="h-4 w-4" strokeWidth={2.2} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#1B1A1F] sm:text-base">
                      Delivery Address
                    </h2>
                    <p className="text-xs text-[#666666]">
                      Choose a saved address or add a new one
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isDetectingLocation}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCEADC] bg-[#F4FAF3] px-3 py-1.5 text-xs font-bold text-[#186139] transition hover:bg-[#EBF9E6] disabled:opacity-60"
                  >
                    {isDetectingLocation ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LocateFixed className="h-3.5 w-3.5" />
                    )}
                    <span>Current GPS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddressModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#186139] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                    <span>Add New Address</span>
                  </button>
                </div>
              </div>

              {/* Saved Addresses Grid */}
              {token && (
                <div className="mb-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#666666]">
                    Saved Addresses
                  </p>

                  {isLoadingAddresses ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="h-20 animate-pulse rounded-2xl bg-[#F4F6F4]" />
                      <div className="h-20 animate-pulse rounded-2xl bg-[#F4F6F4]" />
                    </div>
                  ) : savedAddresses.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {savedAddresses.map((addr) => {
                        const fullText =
                          addr.formattedSummary || addr.addressLine1;
                        const isSelected =
                          selectedAddressId === addr.id ||
                          address.trim() === fullText.trim();
                        const LabelIcon = getAddressLabelIcon(addr.label);

                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => handleSelectSavedAddress(addr)}
                            className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3.5 text-left transition ${
                              isSelected
                                ? "border-[#186139] bg-[#F4FAF3] ring-1 ring-[#186139]"
                                : "border-[#E5E7EB] bg-[#FAFBF9] hover:border-[#186139]/50 hover:bg-white"
                            }`}
                          >
                            <div className="flex min-w-0 items-start gap-2.5">
                              <div
                                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                  isSelected
                                    ? "bg-[#186139] text-white"
                                    : "bg-white text-[#186139] shadow-2xs"
                                }`}
                              >
                                <LabelIcon className="h-4 w-4" />
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-[#1B1A1F]">
                                    {addr.label}
                                  </span>
                                  {addr.isDefault && (
                                    <span className="rounded-md bg-[#EBF9E6] px-1.5 py-0.5 text-[10px] font-bold text-[#186139]">
                                      Default
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#555555]">
                                  {fullText}
                                </p>
                              </div>
                            </div>

                            {isSelected && (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#186139]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-2xl border border-dashed border-[#D1D5DB] bg-[#FAFBF9] px-4 py-3 text-xs text-[#666666]">
                      <span>
                        No saved addresses yet. Save Home or Office for faster
                        checkout.
                      </span>
                      <button
                        type="button"
                        onClick={() => setAddressModalOpen(true)}
                        className="shrink-0 font-bold text-[#186139] hover:underline"
                      >
                        + Save Address
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Current Address Pill when not logged in or using GPS */}
              {savedLocationAddress && (
                <div className="mb-3 flex items-center justify-between rounded-xl border border-[#E7EFE6] bg-[#FAFBF9] px-3.5 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <LocateFixed className="h-3.5 w-3.5 shrink-0 text-[#186139]" />
                    <span className="truncate font-medium text-[#4B5563]">
                      <strong className="text-[#1B1A1F]">
                        {savedLocationLabel || "Selected"}:
                      </strong>{" "}
                      {savedLocationAddress}
                    </span>
                  </div>
                  {address.trim() !== savedLocationAddress.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId("current");
                        setAddress(savedLocationAddress);
                        setDeliveryLat(savedLat);
                        setDeliveryLng(savedLng);
                      }}
                      className="ml-2 shrink-0 font-bold text-[#186139] hover:underline"
                    >
                      Use This
                    </button>
                  )}
                </div>
              )}

              {/* Editable Full Delivery Address */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#4B5563]">
                  Full Delivery Address <span className="text-[#D32F2F]">*</span>
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat No, Street, Sector / Area, City"
                  className="w-full rounded-xl border border-[#E2E8E2] bg-[#FAFBF9] p-3.5 text-sm font-medium text-[#212121] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                  required
                />
              </div>
            </div>

            {/* Section 3: Payment Method & Order Notes */}
            <div className="rounded-[24px] border border-[#EAEFEA] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-6">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#F2F5F2] pb-3.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF9E6] text-[#186139]">
                  <Banknote className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#1B1A1F] sm:text-base">
                    Payment &amp; Instructions
                  </h2>
                  <p className="text-xs text-[#666666]">
                    Select payment option &amp; optional rider notes
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#4B5563]">
                    Payment Method
                  </label>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("COD")}
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                      paymentMethod === "COD"
                        ? "border-[#186139] bg-[#F4FAF3] ring-1 ring-[#186139]"
                        : "border-[#E5E7EB] bg-[#FAFBF9]"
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
                        <p className="text-xs text-[#666666]">
                          Pay in cash when your medicines arrive at your door
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#186139]" />
                  </button>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#4B5563]">
                    Order Notes (Optional)
                  </label>
                  <div className="relative">
                    <FileText className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C938E]" />
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any instructions for delivery rider (e.g. ring bell, call on arrival)"
                      className="h-12 w-full rounded-xl border border-[#E2E8E2] bg-[#FAFBF9] pl-10 pr-3.5 text-sm font-medium text-[#212121] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
                  {error}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Spacious Order Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="overflow-hidden rounded-[24px] border border-[#DCEADC] bg-white shadow-[0_6px_24px_rgba(24,97,57,0.08)]">
              <div className="flex items-center justify-between border-b border-[#F2F5F2] bg-[#F4FAF3] px-6 py-4">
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
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#F3F5F3] bg-[#FAFBF9] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#1B1A1F]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#666666]">
                          {item.selectedUnit} × {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-[#186139]">
                        {formatPKR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 border-t border-[#F0F0F0] pt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#666666]">
                    <Tag className="h-3.5 w-3.5" /> Coupon Code
                  </p>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-xl border border-[#186139]/30 bg-[#F4FAF3] px-3.5 py-2.5">
                      <span className="text-sm font-bold text-[#186139]">
                        {appliedCoupon.code}
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        aria-label="Remove coupon"
                        className="flex items-center gap-1 text-xs font-bold text-[#D32F2F] hover:underline"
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
                        className="h-11 min-w-0 flex-1 rounded-xl border border-[#E2E8E2] bg-[#FAFBF9] px-3.5 text-sm font-semibold uppercase text-[#212121] outline-none transition focus:border-[#186139] focus:bg-white focus:ring-2 focus:ring-[#186139]/15"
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
                        couponMessage.isError ? "text-[#D32F2F]" : "text-[#186139]"
                      }`}
                    >
                      {couponMessage.text}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[#F0F0F0] pt-4 text-sm">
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
                  {discount > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between text-[#666666]">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span className="font-semibold text-[#186139]">
                        − {formatPKR(discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-dashed border-[#E5E7EB] pt-3">
                    <span className="text-base font-bold text-[#212121]">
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

      <AddressModal
        isOpen={addressModalOpen}
        onClose={handleCloseAddressModal}
      />
    </div>
  );
}
