"use client";

import { playAddToCartAnimation } from "@/lib/cart-fly-animation";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Grid2x2,
  Heart,
  ShoppingCart,
  Check,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  productDtoToCartProduct,
  type ProductDto,
} from "@/models/product.model";
import type { CategoryDto } from "@/models/category.model";
import { fetchProductsPaginated } from "@/services/api/catalog";
import { ProductCard } from "@/components/ui/product-card";
import { CartSidePanel } from "@/components/products/cart-side-panel";
import { LoginPromptModal } from "@/components/auth/login-prompt-modal";
import { useCartStore } from "@/stores/cart-store";
import { useFavoritesStore } from "@/stores/favorites-store";
import { useAuthStore } from "@/stores/auth-store";
import { BRAND_COLORS } from "@/lib/theme";
import { ROUTES } from "@/lib/constants";

interface CategoryProductsViewProps {
  initialProducts: ProductDto[];
  initialTotal: number;
  initialTotalPages: number;
  activeCategory?: CategoryDto | null;
  /** Brand name when the list is filtered by a brand (from "Shop by Brand"). */
  activeBrandName?: string;
  categoryId?: string;
  brandId?: string;
  brands?: { id: string; name: string }[];
  initialSearch?: string;
}

const PAGE_SIZE = 20;

function buildPaginationItems(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items: Array<number | "ellipsis"> = [1];

  if (currentPage > 4) {
    items.push("ellipsis");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let p = start; p <= end; p++) {
    items.push(p);
  }

  // Ensure first 5 pages look clean when near start (1 2 3 4 5 ... N)
  if (currentPage <= 3) {
    for (let p = end + 1; p <= Math.min(5, totalPages - 1); p++) {
      items.push(p);
    }
  }

  if (currentPage < totalPages - 3) {
    items.push("ellipsis");
  }

  items.push(totalPages);
  return items;
}

export function CategoryProductsView({
  initialProducts,
  initialTotal,
  initialTotalPages,
  activeCategory,
  activeBrandName = "",
  categoryId = "",
  brandId = "",
  brands = [],
  initialSearch = "",
}: CategoryProductsViewProps) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);
  const [totalCount, setTotalCount] = useState<number>(initialTotal);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(
    Math.max(1, initialTotalPages)
  );
  const [isLoadingPage, setIsLoadingPage] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const isFirstRender = useRef(true);
  // Latest request wins: older responses (fast typing / quick page clicks) are ignored.
  const requestSeq = useRef(0);
  // Pages already loaded for the current filters, so going back is instant.
  const pageCache = useRef(new Map<string, Awaited<ReturnType<typeof fetchProductsPaginated>>>());

  const loadPage = useCallback(
    async (targetPage: number, query: string) => {
      const key = `${categoryId}|${brandId}|${query}|${targetPage}`;
      const cached = pageCache.current.get(key);
      if (cached) return cached;
      const res = await fetchProductsPaginated({
        category: categoryId || undefined,
        brand: brandId || undefined,
        search: query || undefined,
        page: targetPage,
        limit: PAGE_SIZE,
      });
      pageCache.current.set(key, res);
      return res;
    },
    [categoryId, brandId]
  );

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    setProducts(initialProducts);
    setTotalCount(initialTotal);
    setTotalPages(Math.max(1, initialTotalPages));
    setPage(1);
    setSearchQuery(initialSearch);
    pageCache.current.clear();
    isFirstRender.current = true;
  }, [
    initialProducts,
    initialTotal,
    initialTotalPages,
    initialSearch,
    categoryId,
    brandId,
  ]);

  // Debounced backend search across all products
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      const seq = ++requestSeq.current;
      setIsSearching(true);
      try {
        const res = await loadPage(1, searchQuery.trim());
        if (seq !== requestSeq.current) return;
        setProducts(res.products.map((p) => p.toDto()));
        setTotalCount(res.total);
        setPage(res.page);
        setTotalPages(Math.max(1, res.totalPages));
      } catch {
        // Keep current products on transient error
      } finally {
        if (seq === requestSeq.current) setIsSearching(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchQuery, loadPage]);

  const goToPage = useCallback(
    async (targetPage: number) => {
      if (targetPage < 1 || targetPage > totalPages || targetPage === page) {
        return;
      }

      const seq = ++requestSeq.current;
      setIsLoadingPage(true);
      try {
        const res = await loadPage(targetPage, searchQuery.trim());
        if (seq !== requestSeq.current) return;
        setProducts(res.products.map((p) => p.toDto()));
        setTotalCount(res.total);
        setPage(targetPage);
        setTotalPages(Math.max(1, res.totalPages));
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        // Keep current page on error
      } finally {
        if (seq === requestSeq.current) setIsLoadingPage(false);
      }
    },
    [totalPages, page, searchQuery, loadPage]
  );

  // Warm the next page in the background so "Next" feels instant.
  useEffect(() => {
    if (page >= totalPages) return;
    const timer = window.setTimeout(() => {
      void loadPage(page + 1, searchQuery.trim()).catch(() => undefined);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [page, totalPages, searchQuery, loadPage]);

  const visibleProducts = useMemo(() => {
    if (!onlyInStock) return products;
    return products.filter((p) => p.inStock);
  }, [products, onlyInStock]);

  const paginationItems = useMemo(
    () => buildPaginationItems(page, totalPages),
    [page, totalPages]
  );

  const title =
    (activeCategory && activeBrandName
      ? `${activeBrandName} · ${activeCategory.name}`
      : activeCategory?.name || activeBrandName) ||
    (initialSearch ? `Search: "${initialSearch}"` : "All Products");

  const hasCartItems = items.length > 0;

  function handleBrandChange(nextBrandId: string) {
    const params = new URLSearchParams();
    if (categoryId) params.set("category", categoryId);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (nextBrandId) params.set("brand", nextBrandId);
    const qs = params.toString();
    router.push(qs ? `${ROUTES.products}?${qs}` : ROUTES.products);
  }

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-start lg:px-8">
        {/* Main Left Column: Header, Search, Products Grid/List & Bottom-Anchored Pagination */}
        <div className="flex min-h-[calc(100vh-200px)] min-w-0 flex-1 flex-col space-y-6">
        {/* Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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
              <h1 className="text-xl font-extrabold text-[#212121] sm:text-2xl">
                {title}
              </h1>
              <p className="text-xs font-medium text-[#666666] sm:text-sm">
                {onlyInStock ? visibleProducts.length : totalCount}{" "}
                {(onlyInStock ? visibleProducts.length : totalCount) === 1
                  ? "product"
                  : "products"}{" "}
                found
              </p>
            </div>
          </div>

          {/* Right Controls: Brand filter, In Stock filter + Grid/List Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {brands.length > 0 && (
              <label className="relative">
                <span className="sr-only">Filter by brand</span>
                <select
                  value={brandId}
                  onChange={(e) => handleBrandChange(e.target.value)}
                  className="h-10 max-w-[180px] cursor-pointer rounded-full border border-[#E7E7E7] bg-white px-3.5 text-xs font-semibold text-[#212121] outline-none transition hover:border-[#186139] focus:border-[#186139]"
                >
                  <option value="">All Brands</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={() => setOnlyInStock((prev) => !prev)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                onlyInStock
                  ? "bg-[#186139] text-white"
                  : "border border-[#E7E7E7] bg-white text-[#212121]"
              }`}
            >
              In Stock Only
            </button>

            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => (prev === "grid" ? "list" : "grid"))
              }
              aria-label="Toggle Grid or List view"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E7E7] bg-white transition hover:border-[#186139]"
            >
              {viewMode === "grid" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/icons/list-view.svg" alt="" className="h-5 w-5" />
              ) : (
                <Grid2x2 className="h-5 w-5 text-[#212121]" />
              )}
            </button>
          </div>
        </div>

        {/* Centered Search Bar */}
        <div className="flex justify-center">
          <div className="relative w-full max-w-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/search.svg"
              alt=""
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${title}...`}
              className="w-full rounded-full border border-[#E7E7E7] bg-white py-3 pl-11 pr-10 text-sm text-[#212121] shadow-xs outline-none placeholder:text-[#767A7D] focus:border-[#186139]"
            />
            {(isSearching || isLoadingPage) && (
              <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#186139]" />
            )}
          </div>
        </div>

        {/* Products Grid or List */}
        {isLoadingPage ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: PAGE_SIZE }).map((_, i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-[24px] bg-white"
              />
            ))}
          </div>
        ) : visibleProducts.length === 0 && !isSearching ? (
          <div className="rounded-3xl bg-white p-12 text-center shadow-xs">
            <p className="text-base font-bold text-[#212121]">
              No products found in {title}
            </p>
            <p className="mt-1 text-sm text-[#666666]">
              Try clearing your search filter or browsing another category.
            </p>
            <Link
              href={ROUTES.categories}
              className="mt-4 inline-block rounded-full bg-[#186139] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse Categories
            </Link>
          </div>
        ) : viewMode === "grid" ? (
          <div
            aria-busy={isSearching}
            className={`grid grid-cols-2 gap-3.5 transition-opacity duration-150 sm:grid-cols-3 ${
              isSearching ? "opacity-60" : "opacity-100"
            } ${
              hasCartItems
                ? "md:grid-cols-3 xl:grid-cols-4"
                : "md:grid-cols-4 lg:grid-cols-5"
            }`}
          >
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleProducts.map((product) => {
              const isFav = favoriteIds.includes(product.id);
              const cartItem = items.find((i) => i.productId === product.id);
              const isInCart = Boolean(cartItem);
              return (
                <Link
                  key={product.id}
                  href={product.href}
                  className="flex h-36 overflow-hidden rounded-2xl bg-white shadow-[0_4px_10px_rgba(0,0,0,0.03)] transition hover:ring-1 hover:ring-[#186139]/30"
                >
                  <div className="relative flex w-36 shrink-0 items-center justify-center bg-[#F9F9F9] p-3 sm:w-44">
                    {product.resolvedImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.resolvedImageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-xs text-[#767A7D]">No Image</span>
                    )}
                    {product.inStock && (
                      <span className="absolute left-2 top-2 rounded-lg bg-[#EBF9E6] px-2 py-0.5 text-[10px] font-semibold text-[#186139]">
                        In Stock
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleFavorite(product.id);
                      }}
                      aria-label="Toggle favorite"
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-xs"
                    >
                      <Heart
                        className="h-3.5 w-3.5 text-[#E53935]"
                        fill={isFav ? "#E53935" : "none"}
                      />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <h3 className="line-clamp-2 text-sm font-bold text-[#1A1C1E]">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-[#666666]">
                        {product.brandName}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-base font-bold"
                        style={{ color: BRAND_COLORS.primaryGreen }}
                      >
                        {product.formattedPrice}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (!product.inStock) return;
                          if (!token && !user) {
                            setLoginPromptOpen(true);
                            return;
                          }
                          if (cartItem) removeItem(cartItem.cartKey);
                          else {
                            addItem(productDtoToCartProduct(product), {
                              quantity: 1,
                            });
                            const row = e.currentTarget.closest("a");
                            playAddToCartAnimation({
                              imageEl: row?.querySelector("img") ?? null,
                              fallbackEl: e.currentTarget,
                            });
                          }
                        }}
                        disabled={!product.inStock}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                        style={{
                          backgroundColor: isInCart
                            ? BRAND_COLORS.primaryGreen
                            : "#111111",
                        }}
                      >
                        {isInCart ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <ShoppingCart className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Standard Numbered Pagination Bar anchored at bottom (< 1 2 3 ... N >) */}
        {totalPages > 1 && (
          <nav
            aria-label="Product Pagination"
            className="mt-auto flex items-center justify-center gap-1.5 pt-6 pb-2 sm:gap-2"
          >
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1 || isLoadingPage}
              aria-label="Previous page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#212121] transition hover:border-[#186139] hover:text-[#186139] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {paginationItems.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-sm font-semibold text-[#767A7D]"
                >
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => goToPage(item)}
                  disabled={isLoadingPage}
                  aria-current={item === page ? "page" : undefined}
                  className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition sm:h-10 sm:min-w-10 sm:text-sm ${
                    item === page
                      ? "border-2 border-[#186139] bg-white text-[#186139]"
                      : "border-[#E5E7EB] bg-white text-[#212121] hover:border-[#186139]/60"
                  }`}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages || isLoadingPage}
              aria-label="Next page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#212121] transition hover:border-[#186139] hover:text-[#186139] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        )}
        </div>

        {/* Right Sticky Cart Side Panel (appears when cart has items) */}
        {hasCartItems && <CartSidePanel />}
      </div>

      <LoginPromptModal
        isOpen={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
      />
    </div>
  );
}
