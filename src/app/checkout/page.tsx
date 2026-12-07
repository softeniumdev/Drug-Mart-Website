"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, LocateFixed, Plus, ShieldCheck } from "lucide-react";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { useLocationStore } from "@/stores/location-store";
import { updateProfile } from "@/services/api/auth";
import { createOrder } from "@/services/api/orders";
import {
  fetchUserAddresses,
  setDefaultUserAddress,
} from "@/services/api/addresses";
import type { AddressDto } from "@/models/address.model";
import { PhoneAuthPanel } from "@/components/auth/phone-auth-panel";
import { AddressModal } from "@/components/layout/address-modal";
import { formatPKR, ROUTES } from "@/lib/constants";
import { formatPhoneDisplay } from "@/lib/phone";
import { BRAND_COLORS } from "@/lib/theme";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const updateUser = useAuthStore((s) => s.updateUser);

  const savedLocationAddress = useLocationStore((s) => s.address);
  const savedLat = useLocationStore((s) => s.latitude);
  const savedLng = useLocationStore((s) => s.longitude);
  const isDetectingLocation = useLocationStore((s) => s.isDetecting);
  const detectCurrentLocation = useLocationStore(
    (s) => s.detectCurrentLocation
  );
  const setLocation = useLocationStore((s) => s.setLocation);

  const [customerName, setCustomerName] = useState(
    user?.name && user.name !== "Customer" ? user.name : ""
  );
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(savedLocationAddress || "");
  const [deliveryLat, setDeliveryLat] = useState<number | null>(savedLat);
  const [deliveryLng, setDeliveryLng] = useState<number | null>(savedLng);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("current");
  const [savedAddresses, setSavedAddresses] = useState<AddressDto[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const [notes, setNotes] = useState("");
  const [paymentMethod] = useState("COD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderCode, setPlacedOrderCode] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name && user.name !== "Customer" && !customerName) {
      setCustomerName(user.name);
    }
    if (user?.phone && !customerPhone) {
      setCustomerPhone(user.phone);
    }
  }, [user, customerName, customerPhone]);

  useEffect(() => {
    if (savedLocationAddress && !address) {
      setAddress(savedLocationAddress);
      setDeliveryLat(savedLat);
      setDeliveryLng(savedLng);
      setSelectedAddressId("current");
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
      if (!address) {
        const defaultAddr = list.find((a) => a.isDefault) || list[0];
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
          setAddress(defaultAddr.formattedSummary || defaultAddr.addressLine1);
          setDeliveryLat(defaultAddr.latitude ?? savedLat);
          setDeliveryLng(defaultAddr.longitude ?? savedLng);
        }
      }
    } catch {
      // Non-blocking
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [token, savedLat, savedLng, address]);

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

  async function handleSelectCurrentLocation() {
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

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("Please verify your phone number above to place your order.");
      return;
    }
    if (!customerName.trim()) {
      setError("Please enter your full name before placing the order.");
      return;
    }
    const effectivePhone = (token && user?.phone ? user.phone : customerPhone).trim();
    if (!effectivePhone) {
      setError("Please enter your phone number.");
      return;
    }
    if (!address.trim()) {
      setError("Please select or enter your delivery address.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await createOrder({
        customer_id: user?.id,
        customer_name: customerName.trim(),
        customer_email: user?.email || undefined,
        customer_phone: effectivePhone,
        items: items.map((item) => ({
          product_id: item.productId,
          name: item.name,
          type: item.selectedUnit,
          quantity: item.quantity,
          price: item.unitPrice,
        })),
        delivery_address: address.trim(),
        delivery_latitude: deliveryLat,
        delivery_longitude: deliveryLng,
        payment_method: paymentMethod,
        notes: notes.trim() || undefined,
      });
      const code = res.order?.orderCode || res.order?.id || "Confirmed";
      if (user && (!user.name || user.name === "Customer") && customerName.trim()) {
        void updateProfile({ name: customerName.trim() })
          .then((profileRes) => {
            if (profileRes.success && profileRes.user) {
              updateUser(profileRes.user);
            }
          })
          .catch(() => undefined);
      }
      setPlacedOrderCode(code);
      clearCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not place order. Please verify your phone number first."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (placedOrderCode) {
    return (
      <div className="flex min-h-[75vh] w-full items-center justify-center bg-[#F7F6F4] px-4 py-10">
        <div className="w-full max-w-md rounded-[24px] border border-[#F4F4F4] bg-white p-8 text-center shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/order-success.png"
            alt="Order Placed"
            className="mx-auto h-40 w-40 object-contain"
          />
          <h1 className="mt-4 text-2xl font-extrabold text-[#1B1A1F]">
            Order Placed Successfully!
          </h1>
          <p className="mt-2 text-sm text-[#747272]">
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
            <h1 className="text-lg font-extrabold tracking-wide text-[#1B1A1F] sm:text-xl">
              CHECKOUT
            </h1>
          </div>

          <Link
            href={ROUTES.cart}
            className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#186139] shadow-xs transition hover:bg-[#EBF9E6] sm:text-sm"
          >
            Edit Cart ({totalItemsCount})
          </Link>
        </div>

        {!token && !user && (
          <div className="rounded-[22px] border-2 border-[#186139]/25 bg-white p-5 shadow-[0_4px_16px_rgba(24,97,57,0.06)] sm:p-6">
            <PhoneAuthPanel
              compact
              title="WELCOME!"
              subtitle="Sign in to your Drug Mart account for online delivery."
              onSuccess={(verifiedUser) => {
                if (verifiedUser.phone) {
                  setCustomerPhone(verifiedUser.phone);
                }
                if (verifiedUser.name && verifiedUser.name !== "Customer") {
                  setCustomerName(verifiedUser.name);
                }
                const latestLoc = useLocationStore.getState();
                if (latestLoc.address) {
                  setAddress(latestLoc.address);
                  setDeliveryLat(latestLoc.latitude);
                  setDeliveryLng(latestLoc.longitude);
                }
                void loadSavedAddresses();
              }}
            />
          </div>
        )}

        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Column */}
          <div className="space-y-5 lg:col-span-7">
            {/* Contact Details */}
            <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] sm:p-6">
              <h2 className="mb-4 text-[15px] font-semibold text-[#1B1A1F]">
                Contact Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#212121]">
                    Full Name <span className="text-[#D32F2F]">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="h-11 w-full rounded-[14px] border border-[#E7E7E7] bg-white px-3.5 text-sm font-medium text-[#212121] placeholder-[#CFCFCF] outline-none transition focus:border-[#186139]"
                    required
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#212121]">
                      Phone Number <span className="text-[#D32F2F]">*</span>
                    </label>
                    {token && user?.phone && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF9E6] px-2 py-0.5 text-[10px] font-bold text-[#186139]">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <input
                    type="tel"
                    value={
                      token && user?.phone
                        ? formatPhoneDisplay(customerPhone || user.phone)
                        : customerPhone
                    }
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    readOnly={Boolean(token && user?.phone)}
                    placeholder="03XX-XXXXXXX"
                    className={`h-11 w-full rounded-[14px] border border-[#E7E7E7] px-3.5 text-sm font-medium outline-none transition ${
                      token && user?.phone
                        ? "bg-[#F8FAF8] text-[#186139] font-semibold"
                        : "bg-white text-[#212121] placeholder-[#CFCFCF] focus:border-[#186139]"
                    }`}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address (Single Selection: Current OR Saved) */}
            <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[#1B1A1F]">
                  Delivery Address
                </h2>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectCurrentLocation}
                    disabled={isDetectingLocation}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E7E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#186139] transition hover:bg-[#EBF9E6] disabled:opacity-60"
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
                    className="inline-flex items-center gap-1 rounded-full bg-[#186139] px-3.5 py-1.5 text-xs font-bold text-white transition hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                    <span>Add New Address</span>
                  </button>
                </div>
              </div>

              {/* Mutually-exclusive Address Cards */}
              <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {savedLocationAddress && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId("current");
                      setAddress(savedLocationAddress);
                      setDeliveryLat(savedLat);
                      setDeliveryLng(savedLng);
                    }}
                    className={`flex items-start justify-between gap-2 rounded-[14px] border p-3.5 text-left transition ${
                      selectedAddressId === "current"
                        ? "border-[#186139] bg-[#EBF9E6]/60"
                        : "border-[#E7E7E7] bg-white hover:border-[#186139]/50"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#1B1A1F]">
                        Current Location
                      </span>
                      <p className="mt-1 line-clamp-2 text-xs text-[#747272]">
                        {savedLocationAddress}
                      </p>
                    </div>
                    {selectedAddressId === "current" && (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#186139]" />
                    )}
                  </button>
                )}

                {token &&
                  !isLoadingAddresses &&
                  savedAddresses.map((addr) => {
                    const fullText =
                      addr.formattedSummary || addr.addressLine1;
                    const isSelected = selectedAddressId === addr.id;

                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`flex items-start justify-between gap-2 rounded-[14px] border p-3.5 text-left transition ${
                          isSelected
                            ? "border-[#186139] bg-[#EBF9E6]/60"
                            : "border-[#E7E7E7] bg-white hover:border-[#186139]/50"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#1B1A1F]">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="rounded bg-[#EBF9E6] px-1.5 py-0.5 text-[10px] font-bold text-[#186139]">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-[#747272]">
                            {fullText}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#186139]" />
                        )}
                      </button>
                    );
                  })}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#212121]">
                  Full Delivery Address <span className="text-[#D32F2F]">*</span>
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat No, Street, Area, City"
                  className="w-full rounded-[14px] border border-[#E7E7E7] bg-white p-3.5 text-sm font-medium text-[#212121] placeholder-[#CFCFCF] outline-none transition focus:border-[#186139]"
                  required
                />
              </div>
            </div>

            {/* Payment Method & Order Notes */}
            <div className="rounded-[18px] border border-[#F4F4F4] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] sm:p-6">
              <h2 className="mb-3 text-[15px] font-semibold text-[#1B1A1F]">
                Payment Method
              </h2>

              <div className="flex items-center justify-between rounded-[14px] border border-[#186139] bg-[#EBF9E6]/50 px-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#1B1A1F]">
                    Cash on Delivery (COD)
                  </p>
                  <p className="mt-0.5 text-xs text-[#747272]">
                    Pay in cash when your medicines arrive
                  </p>
                </div>
                <Check className="h-4 w-4 shrink-0 text-[#186139]" />
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-[#212121]">
                  Order Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any instructions for delivery rider"
                  className="h-11 w-full rounded-[14px] border border-[#E7E7E7] bg-white px-3.5 text-sm font-medium text-[#212121] placeholder-[#CFCFCF] outline-none transition focus:border-[#186139]"
                />
              </div>

              {error && (
                <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#D32F2F]">
                  {error}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Spacious Order Summary */}
          <div className="tabular-nums lg:col-span-5 lg:sticky lg:top-[130px]">
            <div className="overflow-hidden rounded-[22px] border border-[#F4F4F4] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between border-b border-[#F2F5F2] bg-[#EBF9E6]/60 px-6 py-4">
                <h2 className="text-[15px] font-bold text-[#1B1A1F]">
                  Order Summary
                </h2>
                <span className="rounded-full bg-[#186139] px-3 py-1 text-xs font-bold text-white">
                  {totalItemsCount}{" "}
                  {totalItemsCount === 1 ? "Item" : "Items"}
                </span>
              </div>

              <div className="p-6">
                <div className="space-y-3 lg:max-h-[calc(100vh-380px)] lg:overflow-y-auto lg:pr-1">
                  {items.map((item) => (
                    <div
                      key={item.cartKey}
                      className="flex items-start justify-between gap-3 border-b border-[#F4F4F4] pb-2.5 last:border-b-0 last:pb-0"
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

                <div className="mt-5 space-y-2.5 border-t border-[#F0F0F0] pt-4 text-sm">
                  <div className="flex items-center justify-between text-[#747272]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#212121]">
                      {formatPKR(subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#747272]">
                    <span>Delivery Fee</span>
                    <span className="font-bold text-[#186139]">FREE</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F0F0F0] pt-3">
                    <span className="text-base font-bold text-[#1B1A1F]">
                      Total Payable
                    </span>
                    <span
                      className="text-2xl font-extrabold"
                      style={{ color: BRAND_COLORS.primaryGreen }}
                    >
                      {formatPKR(subtotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || items.length === 0}
                  className="mt-5 flex w-full items-center justify-center rounded-full bg-[#186139] py-3.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Placing Order..."
                    : "Confirm & Place Order"}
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
