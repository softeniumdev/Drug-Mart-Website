"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import QRCode from "react-qr-code";
import {
  MapPin,
  ChevronRight,
  QrCode,
  User as UserIcon,
  Heart,
  ShoppingCart,
} from "lucide-react";
import { ROUTES } from "@/lib/constants";
import { formatPhoneDisplay } from "@/lib/phone";
import { TEXT_STYLES } from "@/lib/theme";
import { fetchCategories } from "@/services/api/catalog";
import { fetchUserAddresses } from "@/services/api/addresses";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import {
  isCoordinateString,
  useLocationStore,
} from "@/stores/location-store";
import { AddressModal } from "@/components/layout/address-modal";
import { LoginPromptModal } from "@/components/auth/login-prompt-modal";
import type { CategoryModel } from "@/models/category.model";

const NAV_ITEMS = [
  { label: "Home", href: ROUTES.home, icon: "/icons/home.svg" },
  { label: "Offers", href: ROUTES.offers, icon: "/icons/offers.svg" },
  {
    label: "Prescription Order",
    href: ROUTES.prescriptions,
    icon: "/icons/prescription.svg",
  },
  { label: "Orders", href: ROUTES.orders, icon: "/icons/orders.svg" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [appNoticeOpen, setAppNoticeOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryModel[]>([]);

  const items = useCartStore((s) => s.items);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const address = useLocationStore((s) => s.address);
  const isDetecting = useLocationStore((s) => s.isDetecting);
  const hasAttemptedAutoDetect = useLocationStore(
    (s) => s.hasAttemptedAutoDetect
  );
  const detectCurrentLocation = useLocationStore(
    (s) => s.detectCurrentLocation
  );
  const setAddress = useLocationStore((s) => s.setAddress);
  const setLocation = useLocationStore((s) => s.setLocation);

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    fetchCategories()
      .then((list) => setCategories(list))
      .catch(() => {});
  }, []);

  // When logged in: load user's saved default address from backend (e.g. saved on Mobile),
  // otherwise auto-detect current GPS location once.
  useEffect(() => {
    if (address && isCoordinateString(address)) {
      setAddress("");
      detectCurrentLocation();
      return;
    }

    if (!user || !token) return;

    let cancelled = false;
    fetchUserAddresses()
      .then((list) => {
        if (cancelled) return;
        const defaultAddr = list.find((a) => a.isDefault) ?? list[0];
        if (defaultAddr && !useLocationStore.getState().address) {
          setLocation({
            address: defaultAddr.formattedSummary || defaultAddr.addressLine1,
            city: defaultAddr.city,
            label: defaultAddr.label,
            latitude: defaultAddr.latitude,
            longitude: defaultAddr.longitude,
          });
        } else if (!useLocationStore.getState().address && !hasAttemptedAutoDetect) {
          detectCurrentLocation();
        }
      })
      .catch(() => {
        if (!cancelled && !useLocationStore.getState().address && !hasAttemptedAutoDetect) {
          detectCurrentLocation();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, token, address, hasAttemptedAutoDetect, detectCurrentLocation, setAddress, setLocation]);

  function handleNavTabClick(href: string) {
    setMobileMenuOpen(false);
    const isCurrentRoute =
      href === ROUTES.home ? pathname === ROUTES.home : pathname.startsWith(href);
    if (isCurrentRoute && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    setMobileMenuOpen(false);
    router.push(
      q ? `${ROUTES.products}?search=${encodeURIComponent(q)}` : ROUTES.products
    );
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-sm">
      {/* ── Top White Header Bar (Centered Container) ── */}
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Hamburger + Official Drug Mart Logo */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E7E7] text-[#212121] transition hover:border-[#186139] md:hidden"
            aria-label="Toggle Menu"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/menu.svg" alt="" className="h-5 w-5" />
          </button>

          <Link
            href={ROUTES.home}
            onClick={() => handleNavTabClick(ROUTES.home)}
            className="flex shrink-0 items-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/drug-mart-logo.png"
              alt="Drug Mart"
              className="h-9 w-auto object-contain sm:h-11"
            />
          </Link>
        </div>

        {/* Center-Left: Desktop Search Bar */}
        <form
          onSubmit={handleSearch}
          className="hidden max-w-md flex-1 items-center md:flex"
        >
          <div className="relative w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/search.svg"
              alt=""
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for medicines..."
              className="w-full rounded-full border border-[#E5E7EB] bg-[#F8F9FA] py-2.5 pl-11 pr-4 text-sm text-[#212121] placeholder-[#767A7D] outline-none transition focus:border-[#186139] focus:bg-white"
            />
          </div>
        </form>

        {/* Center-Right: Current Location / Address Pill */}
        <button
          type="button"
          onClick={() => setLocationModalOpen(true)}
          className="hidden max-w-[230px] items-center justify-between gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-left transition hover:border-[#186139] lg:flex"
          title={address || "Select delivery location"}
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#186139]" />
            <span className="truncate text-xs font-semibold text-[#212121]">
              {isDetecting
                ? "Detecting location..."
                : address || "No Address Selected"}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#186139]" />
        </button>

        {/* Right: Download the App Button + Grouped Green Pill (Profile, Favorites, Cart) */}
        <div className="flex shrink-0 items-center gap-2.5">
          {/* Download the App Button */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setAppNoticeOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#186139] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#145230] cursor-pointer"
            >
              <QrCode className="h-4 w-4 shrink-0" />
              <span>Download the App</span>
            </button>

            {appNoticeOpen && (
              <div
                onMouseLeave={() => setAppNoticeOpen(false)}
                className="absolute right-0 top-full z-50 mt-2 w-[300px] rounded-2xl border border-[#E8EDE8] bg-white shadow-[0_12px_40px_rgba(24,97,57,0.14)] overflow-hidden"
                style={{ animation: "dm-card-in 260ms cubic-bezier(.2,.9,.3,1.1) both" }}
              >
                {/* Green header */}
                <div className="bg-[#186139] px-4 py-3">
                  <p className="text-sm font-extrabold text-white leading-tight">
                    Download the Drug Mart App
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/75">
                    Scan QR code or tap a store button
                  </p>
                </div>

                {/* QR + badges */}
                <div className="flex items-center gap-4 px-4 py-4">
                  {/* QR code */}
                  <div className="shrink-0 rounded-xl border border-[#E8EDE8] bg-white p-2 shadow-xs">
                    <QRCode
                      value="https://play.google.com/store/apps/details?id=com.drugmart.pharmacy"
                      size={96}
                      fgColor="#186139"
                      bgColor="#ffffff"
                      style={{ display: "block" }}
                    />
                  </div>

                  {/* Store badges */}
                  <div className="flex flex-col gap-2.5 min-w-0">
                    <a
                      href="https://play.google.com/store/apps/details?id=com.drugmart.pharmacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-xl bg-[#1B1B1B] px-3 py-2 transition hover:bg-[#333]"
                    >
                      {/* Google Play icon */}
                      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none">
                        <path d="M3.18 1.07A1 1 0 0 0 2 2v20a1 1 0 0 0 1.52.86l17-10a1 1 0 0 0 0-1.72l-17-10A1 1 0 0 0 3.18 1.07Z" fill="#34A853"/>
                        <path d="M2 22V12L13.09 12z" fill="#FBBC05"/>
                        <path d="M2 2v10L13.09 12z" fill="#EA4335"/>
                        <path d="M13.09 12 3.52 23.14A1 1 0 0 0 4 23l16-9.4z" fill="#4285F4"/>
                        <path d="M13.09 12 20 2.6 4 1a1 1 0 0 0-.48.14z" fill="#34A853"/>
                      </svg>
                      <div>
                        <p className="text-[9px] font-medium text-white/70 leading-none">GET IT ON</p>
                        <p className="text-[13px] font-bold text-white leading-tight">Google Play</p>
                      </div>
                    </a>

                    <a
                      href="#"
                      className="flex items-center gap-2 rounded-xl bg-[#1B1B1B] px-3 py-2 opacity-50 cursor-not-allowed"
                      onClick={(e) => e.preventDefault()}
                      title="Coming soon"
                    >
                      {/* Apple icon */}
                      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="white">
                        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                      </svg>
                      <div>
                        <p className="text-[9px] font-medium text-white/70 leading-none">DOWNLOAD ON THE</p>
                        <p className="text-[13px] font-bold text-white leading-tight">App Store</p>
                      </div>
                    </a>
                  </div>
                </div>

                {/* footer note */}
                <p className="border-t border-[#F0F4F0] px-4 py-2.5 text-[10px] text-[#8F9A8F]">
                  App Store version coming soon
                </p>
              </div>
            )}
          </div>

          {/* Grouped Green Action Pill: (Profile when signed in) + Favorites + Cart */}
          <div className="relative flex items-center gap-3 rounded-xl bg-[#186139] px-3.5 py-2.5 text-white shadow-xs">
            {/* Profile Icon / Auth Menu (shown when authenticated) */}
            {user && (
              <button
                type="button"
                onClick={() => setAuthMenuOpen((prev) => !prev)}
                aria-label="Profile & Account"
                className="relative flex items-center justify-center transition hover:opacity-85 cursor-pointer"
                title={user.name || "Account"}
              >
                <UserIcon className="h-5 w-5" strokeWidth={2} />
              </button>
            )}

            {/* Favorites Heart Icon */}
            <Link
              href={ROUTES.favorites}
              aria-label="Favorites"
              className="relative flex items-center justify-center transition hover:opacity-85"
              title="Favorites"
            >
              <Heart className="h-5 w-5" strokeWidth={2} />
            </Link>

            {/* Cart Icon */}
            <Link
              href={ROUTES.cart}
              aria-label="Shopping Cart"
              data-cart-icon
              className="relative flex items-center justify-center transition hover:opacity-85"
              title="My Cart"
            >
              <ShoppingCart className="h-5 w-5" strokeWidth={2} />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 tabular-nums items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-[#186139]">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Profile Dropdown (authenticated users) */}
            {authMenuOpen && user && (
              <div
                onMouseLeave={() => setAuthMenuOpen(false)}
                className="absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-[#EDEDED] bg-white py-2 text-[#212121] shadow-xl"
              >
                <div className="border-b border-[#F2F2F2] px-4 py-2">
                  <p className="truncate text-xs font-bold text-[#186139]">
                    {user.name && user.name !== "Customer"
                      ? user.name
                      : formatPhoneDisplay(user.phone) || "Customer"}
                  </p>
                  <p className="truncate text-[11px] text-[#767A7D]">
                    {user.email || formatPhoneDisplay(user.phone)}
                  </p>
                </div>
                <Link
                  href={ROUTES.orders}
                  onClick={() => setAuthMenuOpen(false)}
                  className="block px-4 py-2 text-sm font-medium hover:bg-[#EBF9E6] hover:text-[#186139]"
                >
                  My Orders
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    clearAuth();
                    setAuthMenuOpen(false);
                  }}
                  className="block w-full px-4 py-2 text-left text-sm font-medium text-[#D32F2F] hover:bg-red-50"
                >
                  Log Out
                </button>
              </div>
            )}
          </div>

          {/* Wide LOGIN Button (matches KFC-style header CTA when logged out) */}
          {!user && !token && (
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#186139] px-5 text-xs font-extrabold tracking-wider text-white uppercase shadow-xs transition hover:bg-[#145230] cursor-pointer sm:px-6"
            >
              LOGIN
            </button>
          )}
        </div>
      </div>

      {/* ── Mobile Search + Location Row ── */}
      <div className="space-y-2 border-t border-[#F4F4F4] px-4 py-2.5 md:hidden">
        <form onSubmit={handleSearch} className="relative w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/search.svg"
            alt=""
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for medicines..."
            className="w-full rounded-full bg-[#F2F3F5] py-2 pl-10 pr-4 text-sm text-[#212121] placeholder-[#767A7D] outline-none focus:bg-white focus:ring-1 focus:ring-[#186139]"
          />
        </form>

        <button
          type="button"
          onClick={() => setLocationModalOpen(true)}
          className="flex w-full items-center justify-between rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-left"
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#186139]" />
            <span className="truncate text-xs font-semibold text-[#212121]">
              {isDetecting
                ? "Detecting location..."
                : address || "No Address Selected"}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#186139]" />
        </button>
      </div>

      {/* ── Desktop Secondary Green Navigation Bar (Centered Container) ── */}
      <div className="hidden bg-[#186139] text-white md:block">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: All Categories Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              className="flex cursor-pointer items-center gap-2.5 bg-[#124B2C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E3B22]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/menu.svg"
                alt=""
                className="h-4 w-4 brightness-0 invert"
              />
              <span>All Categories</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/chevron-down.svg"
                alt=""
                className="h-4 w-4 brightness-0 invert"
              />
            </button>

            {categoriesOpen ? (
              <div
                onMouseLeave={() => setCategoriesOpen(false)}
                className="absolute left-0 top-full z-50 max-h-96 w-64 overflow-y-auto rounded-b-2xl border border-[#EDEDED] bg-white py-2 text-[#212121] shadow-xl"
              >
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    onClick={() => setCategoriesOpen(false)}
                    className="block px-4 py-2 text-sm font-medium text-[#212121] hover:bg-[#EBF9E6] hover:text-[#186139]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {/* Center-Left Navigation Links */}
          <nav className="flex items-center gap-1 lg:gap-2">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => handleNavTabClick(item.href)}
                  className={`flex items-center gap-2 border-b-2 px-3 py-3 transition ${
                    active
                      ? "border-white bg-white/10 text-white"
                      : "border-transparent text-white/90 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.icon}
                    alt=""
                    className="h-4 w-4 brightness-0 invert"
                  />
                  <span className={TEXT_STYLES.navLink}>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:block lg:w-6" />
        </div>
      </div>

      {/* ── Mobile Slide-down Menu ── */}
      {mobileMenuOpen ? (
        <div className="border-t border-[#EDEDED] bg-white px-4 py-4 shadow-md md:hidden">
          <nav className="flex flex-col gap-1">
            <Link
              href={ROUTES.categories}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-[#186139] hover:bg-[#EBF9E6]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/menu.svg" alt="" className="h-4 w-4" />
              <span>All Categories</span>
            </Link>

            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => handleNavTabClick(item.href)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    active
                      ? "bg-[#EBF9E6] text-[#186139]"
                      : "text-[#212121] hover:bg-[#F7F6F4]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.icon} alt="" className="h-4 w-4 opacity-80" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="mt-3 flex gap-2 border-t border-[#F4F4F4] pt-3">
              {user ? (
                <>
                  <Link
                    href={ROUTES.orders}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 rounded-xl bg-[#EBF9E6] py-2.5 text-center text-sm font-bold text-[#186139]"
                  >
                    {user.name && user.name !== "Customer"
                      ? `${user.name} · Orders`
                      : "My Orders"}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      clearAuth();
                      setMobileMenuOpen(false);
                    }}
                    className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-[#D32F2F]"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className="flex-1 rounded-xl bg-[#186139] py-2.5 text-center text-sm font-extrabold tracking-wider text-white uppercase"
                >
                  LOGIN
                </button>
              )}
            </div>
          </nav>
        </div>
      ) : null}

      {/* ── Location / Add New Address Modal (with Google Map & Saved Addresses) ── */}
      <AddressModal
        isOpen={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
      />

      {/* ── Phone OTP Login Modal ── */}
      <LoginPromptModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </header>
  );
}
