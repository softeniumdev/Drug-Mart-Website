import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { fetchCategories } from "@/services/api/catalog";
import { ROUTES } from "@/lib/constants";
import { CategoryCard } from "@/components/home/category-card";

export const metadata: Metadata = {
  title: "Medicine Categories",
  description:
    "Browse medicines and healthcare products by category at Drug Mart online pharmacy.",
  alternates: { canonical: "/categories" },
};

async function AllCategoriesGrid() {
  let categories: ReturnType<
    Awaited<ReturnType<typeof fetchCategories>>[number]["toDto"]
  >[] = [];

  try {
    const models = await fetchCategories();
    categories = models.map((c) => c.toDto());
  } catch {
    categories = [];
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-[#EDEDED] bg-white p-10 text-center">
        <p className="text-base font-semibold text-[#4B5563]">
          No categories available right now.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
      {categories.map((cat) => (
        <CategoryCard key={cat.id} category={cat} />
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <div className="w-full bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
            All Categories
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Browse all pharmacy &amp; healthcare categories
          </p>
        </div>
        <Link
          href={ROUTES.home}
          className="rounded-full border border-[#186139] px-4 py-2 text-xs font-semibold text-[#186139] transition hover:bg-[#186139] hover:text-white sm:text-sm"
        >
          Back to Home
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[22px] bg-[#DCEADC]/60"
              />
            ))}
          </div>
        }
      >
        <AllCategoriesGrid />
      </Suspense>
      </div>
    </div>
  );
}
