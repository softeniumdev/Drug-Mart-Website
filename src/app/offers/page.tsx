import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { fetchProducts } from "@/services/api/catalog";
import { ProductCard } from "@/components/ui/product-card";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Offers & Discounts",
  description:
    "Save on medicines and healthcare essentials with the latest Drug Mart offers.",
  alternates: { canonical: "/offers" },
};

async function OffersContent() {
  let offerProducts: ReturnType<
    Awaited<ReturnType<typeof fetchProducts>>[number]["toDto"]
  >[] = [];

  try {
    // The backend filters discounted products; the check below stays as a safety net.
    const allProducts = await fetchProducts({ onSale: true, limit: 60 });
    offerProducts = allProducts
      .filter((p) => p.salePrice !== null && p.salePrice > 0 && p.salePrice < p.price)
      .map((p) => p.toDto());
  } catch {
    offerProducts = [];
  }

  return (
    <div className="min-h-screen w-full bg-[#F7F6F4] py-8">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#212121] sm:text-3xl">
              Special Offers &amp; Discounts
            </h1>
            <p className="mt-1 text-sm text-[#666666]">
              Save on authentic medicines and healthcare essentials
            </p>
          </div>
          <Link
            href={ROUTES.categories}
            className="rounded-full border border-[#186139] px-5 py-2 text-xs font-bold text-[#186139] transition hover:bg-[#186139] hover:text-white sm:text-sm"
          >
            Browse All Categories
          </Link>
        </div>

        {offerProducts.length === 0 ? (
          <div className="rounded-[24px] bg-white p-12 text-center shadow-xs">
            <h2 className="text-lg font-bold text-[#212121]">
              More Offers Coming Soon
            </h2>
            <p className="mt-1.5 text-sm text-[#666666]">
              Explore our full pharmacy catalog for everyday genuine prices.
            </p>
            <Link
              href={ROUTES.products}
              className="mt-5 inline-block rounded-full bg-[#186139] px-6 py-2.5 text-sm font-bold text-white"
            >
              Browse Medicines
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {offerProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OffersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#F7F6F4] py-8">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-white" />
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-[24px] bg-white"
                />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <OffersContent />
    </Suspense>
  );
}
