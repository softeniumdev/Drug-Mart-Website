"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ROUTES, formatPKR } from "@/lib/constants";
import { TEXT_STYLES } from "@/lib/theme";
import { fetchCategories } from "@/services/api/catalog";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import type { CategoryModel } from "@/models/category.model";

const NAV_ITEMS = [
  { label: "Home", href: ROUTES.home, icon: "/icons/home.svg" },
  { label: "About Us", href: ROUTES.about, icon: "/icons/info.svg" },
  { label: "Offers", href: ROUTES.offers, icon: "/icons/offers.svg" },
  {
    label: "Prescription Order",
    href: ROUTES.prescriptions,
    icon: "/icons/prescription.svg",
  },
  { label: "Orders", href: ROUTES.orders, icon: "/icons/orders.svg" },
  { label: "Contact", href: ROUTES.contact, icon: "/icons/contact.svg" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryModel[]>([]);

  const items = useCartStore((s) => s.items);
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  useEffect(() => {
    fetchCategories()
      .then((list) => setCategories(list))
      .catch(() => {});
  }, []);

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
      {/* ── Top White Header Bar ── */}
      <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6 lg:px-10">
        {/* Left: Mobile Hamburger + Official Drug Mart Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E7E7] text-[#212121] transition hover:border-[#186139] md:hidden"
            aria-label="Toggle Menu"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/menu.svg" alt="" className="h-5 w-5" />
          </button>

          <Link href={ROUTES.home} className="flex items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/drug-mart-logo.png"
              alt="Drug Mart"
              className="h-9 w-auto object-contain sm:h-11"
            />
          </Link>
        </div>

        {/* Center: Desktop Search Bar */}
        <form
          onSubmit={handleSearch}
          className="hidden flex-1 max-w-xl md:flex items-center"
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
              className="w-full rounded-full bg-[#F2F3F5] py-2.5 pl-11 pr-5 text-sm text-[#212121] placeholder-[#767A7D] outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-[#186139]"
            />
          </div>
        </form>

        {/* Right: Login / Register + Cart SVG with Badge & Live Total */}
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Login / Register Dropdown */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setAuthMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 text-sm font-semibold text-[#212121] transition hover:text-[#186139] cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/user.svg" alt="" className="h-5 w-5 opacity-80" />
              <span>{user ? user.name.split(" ")[0] : "Login / Register"}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/chevron-down.svg"
                alt=""
                className="h-4 w-4 opacity-70"
              />
            </button>

            {authMenuOpen ? (
              <div
                onMouseLeave={() => setAuthMenuOpen(false)}
                className="absolute right-0 mt-2 w-48 rounded-2xl border border-[#EDEDED] bg-white py-2 shadow-lg z-50"
              >
                {user ? (
                  <>
                    <Link
                      href={ROUTES.profile}
                      onClick={() => setAuthMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-[#212121] hover:bg-[#EBF9E6] hover:text-[#186139]"
                    >
                      My Profile
                    </Link>
                    <Link
                      href={ROUTES.orders}
                      onClick={() => setAuthMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-[#212121] hover:bg-[#EBF9E6] hover:text-[#186139]"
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
                  </>
                ) : (
                  <>
                    <Link
                      href={ROUTES.login}
                      onClick={() => setAuthMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-semibold text-[#212121] hover:bg-[#EBF9E6] hover:text-[#186139]"
                    >
                      Login
                    </Link>
                    <Link
                      href={ROUTES.signup}
                      onClick={() => setAuthMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-semibold text-[#186139] hover:bg-[#EBF9E6]"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {/* Cart SVG with Count Badge + Rs. Total */}
          <Link
            href={ROUTES.cart}
            className="flex items-center gap-2 rounded-xl px-2 py-1 transition hover:bg-[#F7F6F4]"
            aria-label="Shopping Cart"
          >
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/cart.svg" alt="Cart" className="h-6 w-6" />
              <span className="absolute -right-2 -top-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#186139] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </div>
            <span className="text-xs font-bold text-[#212121] sm:text-sm">
              {formatPKR(cartTotal)}
            </span>
          </Link>
        </div>
      </div>

      {/* ── Mobile Search Bar Row ── */}
      <div className="border-t border-[#F4F4F4] px-4 py-2.5 md:hidden">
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
      </div>

      {/* ── Desktop Secondary Green Navigation Bar ── */}
      <div className="hidden bg-[#186139] text-white md:block">
        <div className="flex w-full items-center justify-between px-4 sm:px-6 lg:px-10">
          {/* Left: All Categories Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              className="flex items-center gap-2.5 bg-[#124B2C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E3B22] cursor-pointer"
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

          {/* Center Nav Links */}
          <nav className="flex flex-1 items-center justify-center gap-1 lg:gap-3">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === ROUTES.home
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 px-3.5 py-3 ${TEXT_STYLES.navLink} ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "hover:bg-white/10"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.icon}
                    alt=""
                    className="h-4 w-4 brightness-0 invert"
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {isActive ? (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-white" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Right spacer for balanced alignment */}
          <div className="hidden w-24 lg:block" />
        </div>
      </div>

      {/* ── Mobile Slide-down Navigation Drawer ── */}
      {mobileMenuOpen ? (
        <div className="border-t border-[#E7E7E7] bg-[#186139] px-4 py-3 text-white md:hidden">
          <div className="space-y-1">
            <Link
              href={ROUTES.categories}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl bg-[#124B2C] px-3.5 py-2.5 text-sm font-semibold"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/menu.svg"
                alt=""
                className="h-4 w-4 brightness-0 invert"
              />
              <span>All Categories</span>
            </Link>

            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === ROUTES.home
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive ? "bg-white/20" : "hover:bg-white/10"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.icon}
                    alt=""
                    className="h-4 w-4 brightness-0 invert"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="mt-2 border-t border-white/15 pt-2">
              {user ? (
                <Link
                  href={ROUTES.profile}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold hover:bg-white/10"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/user.svg"
                    alt=""
                    className="h-4 w-4 brightness-0 invert"
                  />
                  <span>{user.name} (Profile)</span>
                </Link>
              ) : (
                <Link
                  href={ROUTES.login}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 text-sm font-bold text-[#186139]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icons/user.svg" alt="" className="h-4 w-4" />
                  <span>Login / Register</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
