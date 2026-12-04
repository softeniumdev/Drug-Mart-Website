"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Grid2x2, Heart, ShoppingCart, Check, Loader2 } from "lucide-react";
import {
  productDtoToCartProduct,
  type ProductDto,
} from "@/models/product.model";
import type { CategoryDto } from "@/models/category.model";
import { fetchProductsPaginated } from "@/services/api/catalog";
import { ProductCard } from "@/components/ui/product-card";
import { useCartStore } from "@/stores/cart-store";
import { useFavoritesStore } from "@/stores/favorites-store";
import { BRAND_COLORS } from "@/lib/theme";
import { ROUTES } from "@/lib/constants";

interface CategoryProductsViewProps {
  initialProducts: ProductDto[];
  initialTotal: number;
  initialHasMore: boolean;
  activeCategory?: CategoryDto | null;
  categoryId?: string;
  brandId?: string;
  initialSearch?: string;
}

const PAGE_SIZE = 24;

export function CategoryProductsView({
  initialProducts,
  initialTotal,
  initialHasMore,
  activeCategory,
  categoryId = "",
  brandId = "",
  initialSearch = "",
}: CategoryProductsViewProps) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);
  const [totalCount, setTotalCount] = useState<number>(initialTotal);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [onlyInStock, setOnlyInStock] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef(true);

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  // Reset state if route query changes (e.g., switching from one category to another)
  useEffect(() => {
    setProducts(initialProducts);
    setTotalCount(initialTotal);
    setHasMore(initialHasMore);
    setPage(1);
    setSearchQuery(initialSearch);
    isFirstRender.current = true;
  }, [initialProducts, initialTotal, initialHasMore, initialSearch, categoryId, brandId]);

  // Debounced backend search across all pages in the category
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetchProductsPaginated({
          category: categoryId || undefined,
          brand: brandId || undefined,
          search: searchQuery.trim() || undefined,
          page: 1,
          limit: PAGE_SIZE,
        });
        setProducts(res.products.map((p) => p.toDto()));
        setTotalCount(res.total);
        setPage(res.page);
        setHasMore(res.hasMore);
      } catch {
        // Keep current products on transient network error
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchQuery, categoryId, brandId]);

  const loadMore = useCallback(async () => {
    if (isLoadingMore || isSearching || !hasMore) return;
    setIsLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await fetchProductsPaginated({
        category: categoryId || undefined,
        brand: brandId || undefined,
        search: searchQuery.trim() || undefined,
        page: nextPage,
        limit: PAGE_SIZE,
      });
      const nextDtos = res.products.map((p) => p.toDto());
      setProducts((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of nextDtos) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        return merged;
      });
      setTotalCount(res.total);
      setPage(nextPage);
      setHasMore(res.hasMore);
    } catch {
      // Allow retry via button or scroll
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, isSearching, hasMore, page, categoryId, brandId, searchQuery]);

  // Infinite scroll observer
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "320px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const visibleProducts = useMemo(() => {
    if (!onlyInStock) return products;
    return products.filter((p) => p.inStock);
  }, [products, onlyInStock]);

  const title =
    activeCategory?.name ||
    (initialSearch ? `Search: "${initialSearch}"` : "All Products");

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        {/* Top Header Row matching Mobile App */}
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

          {/* Right Controls: In Stock filter + Grid/List Toggle */}
          <div className="flex items-center gap-2">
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
            {isSearching && (
              <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#186139]" />
            )}
          </div>
        </div>

        {/* Products Grid or List */}
        {visibleProducts.length === 0 && !isSearching ? (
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
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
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
                  {/* Left Image */}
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

                  {/* Right Info */}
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
                          if (cartItem) removeItem(cartItem.cartKey);
                          else
                            addItem(productDtoToCartProduct(product), {
                              quantity: 1,
                            });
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

        {/* Infinite Scroll Sentinel + Load More Button */}
        {hasMore && (
          <div
            ref={sentinelRef}
            className="flex flex-col items-center justify-center gap-3 py-6"
          >
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="inline-flex items-center gap-2 rounded-full border border-[#186139] bg-white px-6 py-2.5 text-sm font-semibold text-[#186139] transition hover:bg-[#186139] hover:text-white disabled:opacity-60"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading more products...</span>
                </>
              ) : (
                <span>
                  Load More ({products.length} of {totalCount})
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
