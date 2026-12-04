import { Suspense } from "react";
import Link from "next/link";
import {
  fetchBanners,
  fetchBestSellingProducts,
  fetchCategories,
  fetchFeaturedProducts,
  fetchHomeBundle,
} from "@/services/api/catalog";
import { ROUTES } from "@/lib/constants";
import { ProductCard } from "@/components/ui/product-card";
import { HomeBannerCarousel } from "@/components/home/home-banner-carousel";
import { CategoryCard } from "@/components/home/category-card";
import type { BannerDto } from "@/models/banner.model";
import type { CategoryDto } from "@/models/category.model";
import type { ProductDto } from "@/models/product.model";

async function HomeContentSection() {
  let bannerDtos: BannerDto[] = [];
  let categoryDtos: CategoryDto[] = [];
  let featured: ProductDto[] = [];
  let bestSelling: ProductDto[] = [];

  const [
    bannersResult,
    categoriesResult,
    featuredResult,
    bestSellingResult,
    bundleResult,
  ] = await Promise.allSettled([
    fetchBanners(),
    fetchCategories(),
    fetchFeaturedProducts(),
    fetchBestSellingProducts(),
    fetchHomeBundle(),
  ]);

  if (bannersResult.status === "fulfilled" && bannersResult.value.length > 0) {
    bannerDtos = bannersResult.value.map((b) => b.toDto());
  }

  if (
    categoriesResult.status === "fulfilled" &&
    categoriesResult.value.length > 0
  ) {
    categoryDtos = categoriesResult.value.map((c) => c.toDto());
  }

  if (featuredResult.status === "fulfilled" && featuredResult.value.length > 0) {
    featured = featuredResult.value.map((p) => p.toDto());
  }

  if (
    bestSellingResult.status === "fulfilled" &&
    bestSellingResult.value.length > 0
  ) {
    bestSelling = bestSellingResult.value.map((p) => p.toDto());
  }

  if (bundleResult.status === "fulfilled") {
    const bundle = bundleResult.value;
    if (bannerDtos.length === 0 && bundle.banners.length > 0) {
      bannerDtos = bundle.banners.map((b) => b.toDto());
    }
    if (categoryDtos.length === 0 && bundle.categories.length > 0) {
      categoryDtos = bundle.categories.map((c) => c.toDto());
    }
    if (featured.length === 0 && bundle.featured.length > 0) {
      featured = bundle.featured.map((p) => p.toDto());
    }
    if (bestSelling.length === 0 && bundle.bestSelling.length > 0) {
      bestSelling = bundle.bestSelling.map((p) => p.toDto());
    }
  }

  const medicinesCategory = categoryDtos.find((c) =>
    /medicine/i.test(c.name)
  );
  const medicinesHref = medicinesCategory ? medicinesCategory.href : ROUTES.products;

  return (
    <>
      <HomeBannerCarousel banners={bannerDtos} />

      {(categoryDtos.length > 0 ||
        featured.length > 0 ||
        bestSelling.length > 0) && (
        <div className="w-full space-y-10 bg-white px-4 py-8 sm:px-6 lg:px-10">
          {categoryDtos.length > 0 && (
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-extrabold text-[#111827] sm:text-2xl">
                  Shop by Category
                </h2>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {categoryDtos.map((cat) => (
                  <CategoryCard key={cat.id} category={cat} />
                ))}
              </div>
            </section>
          )}

          {featured.length > 0 && (
            <section>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#111827] sm:text-2xl">
                  Featured Products
                </h2>
                <Link
                  href={medicinesHref}
                  className="inline-flex items-center gap-1 rounded-full border border-[#186139] px-4 py-1.5 text-xs font-semibold text-[#186139] transition hover:bg-[#186139] hover:text-white sm:text-sm"
                >
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {featured.slice(0, 10).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {bestSelling.length > 0 && (
            <section>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-[#111827] sm:text-2xl">
                  Best Selling Products
                </h2>
                <Link
                  href={medicinesHref}
                  className="inline-flex items-center gap-1 rounded-full border border-[#186139] px-4 py-1.5 text-xs font-semibold text-[#186139] transition hover:bg-[#186139] hover:text-white sm:text-sm"
                >
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {bestSelling.slice(0, 10).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen w-full bg-white">
      <Suspense
        fallback={
          <div className="h-[240px] w-full animate-pulse bg-[#E7F4E8] sm:h-[300px] md:h-[360px]" />
        }
      >
        <HomeContentSection />
      </Suspense>
    </div>
  );
}
