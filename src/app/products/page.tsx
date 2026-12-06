import type { Metadata } from "next";
import { Suspense } from "react";
import {
  fetchBrands,
  fetchCategories,
  fetchProductsPaginated,
} from "@/services/api/catalog";
import { CategoryProductsView } from "@/components/products/category-products-view";

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    brand?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const categoryId = params.category?.trim() || "";
  const search = params.search?.trim() || "";
  const brandId = params.brand?.trim() || "";

  if (search) {
    return {
      title: `Search results for "${search}"`,
      description: `Find "${search}" and related medicines at Drug Mart online pharmacy.`,
      robots: { index: false, follow: true },
    };
  }

  if (categoryId) {
    try {
      const categories = await fetchCategories();
      const category = categories.find((c) => c.toDto().id === categoryId);
      if (category) {
        const dto = category.toDto();
        return {
          title: `${dto.name} — Buy Online`,
          description:
            dto.description ||
            `Shop ${dto.name} online at Drug Mart with fast doorstep delivery.`,
          alternates: {
            canonical: `/products?category=${encodeURIComponent(categoryId)}`,
          },
        };
      }
    } catch {
      // fall through to default metadata
    }
  }

  if (brandId && !categoryId) {
    try {
      const brands = await fetchBrands();
      const brand = brands.find((b) => String(b.id) === brandId);
      if (brand) {
        return {
          title: `${brand.name} Medicines — Buy Online`,
          description: `Shop ${brand.name} medicines and healthcare products online at Drug Mart with fast doorstep delivery.`,
          alternates: {
            canonical: `/products?brand=${encodeURIComponent(brandId)}`,
          },
        };
      }
    } catch {
      // fall through to default metadata
    }
  }

  return {
    title: "All Medicines",
    description:
      "Browse authentic medicines and healthcare products at Drug Mart online pharmacy.",
    alternates: { canonical: "/products" },
  };
}

async function ProductsContent({
  searchParams,
}: {
  searchParams: ProductsPageProps["searchParams"];
}) {
  const params = await searchParams;
  const categoryId = params.category?.trim() || "";
  const search = params.search?.trim() || "";
  const brand = params.brand?.trim() || "";

  const [productsResult, categoriesResult, brandsResult] = await Promise.allSettled([
    fetchProductsPaginated({
      category: categoryId || undefined,
      search: search || undefined,
      brand: brand || undefined,
      page: 1,
      limit: 20,
    }),
    fetchCategories(),
    fetchBrands(),
  ]);

  const brands =
    brandsResult.status === "fulfilled"
      ? brandsResult.value
          .filter((b) => !b.status || b.status === "Active")
          .map((b) => ({ id: b.id, name: b.name }))
      : [];

  const initialProducts =
    productsResult.status === "fulfilled"
      ? productsResult.value.products.map((p) => p.toDto())
      : [];
  const initialTotal =
    productsResult.status === "fulfilled" ? productsResult.value.total : 0;
  const initialTotalPages =
    productsResult.status === "fulfilled"
      ? productsResult.value.totalPages
      : 1;

  const categories =
    categoriesResult.status === "fulfilled"
      ? categoriesResult.value.map((c) => c.toDto())
      : [];

  const activeCategory = categoryId
    ? categories.find((c) => c.id === categoryId) ?? null
    : null;
  const activeBrandName = brand
    ? brands.find((b) => b.id === brand)?.name ?? ""
    : "";

  return (
    <CategoryProductsView
      initialProducts={initialProducts}
      initialTotal={initialTotal}
      initialTotalPages={initialTotalPages}
      activeCategory={activeCategory}
      activeBrandName={activeBrandName}
      categoryId={categoryId}
      brandId={brand}
      brands={brands}
      initialSearch={search}
    />
  );
}

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#F7F6F4] py-6">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
            <div className="h-10 w-56 animate-pulse rounded-xl bg-white" />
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
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  );
}
