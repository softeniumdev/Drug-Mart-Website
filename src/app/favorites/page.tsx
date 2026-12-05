"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useFavoritesStore } from "@/stores/favorites-store";
import { fetchProducts } from "@/services/api/catalog";
import type { ProductDto } from "@/models/product.model";
import { ProductCard } from "@/components/ui/product-card";
import { ROUTES } from "@/lib/constants";

export default function FavoritesPage() {
  const router = useRouter();
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (favoriteIds.length === 0) {
      setProducts([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    // Fetch just the saved products instead of the whole catalog.
    fetchProducts({ ids: favoriteIds, limit: Math.min(favoriteIds.length, 100) })
      .then((models) => {
        if (cancelled) return;
        const favSet = new Set(favoriteIds);
        setProducts(
          models.filter((m) => favSet.has(m.id)).map((m) => m.toDto())
        );
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [favoriteIds]);

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-7xl space-y-6">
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
              FAVORITES
            </h1>
            <p className="text-xs font-medium text-[#666666]">
              {favoriteIds.length}{" "}
              {favoriteIds.length === 1 ? "item" : "items"} saved
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-[24px] bg-white"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] bg-white px-6 py-16 text-center shadow-xs">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#EBF9E6]">
              <Heart className="h-9 w-9 text-[#186139]" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#212121]">
              No Favorites Yet
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#666666]">
              Tap the heart icon on any medicine or product to save it here for
              quick access.
            </p>
            <Link
              href={ROUTES.categories}
              className="mt-6 rounded-full bg-[#186139] px-7 py-3 text-sm font-bold text-white"
            >
              Browse Categories
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
