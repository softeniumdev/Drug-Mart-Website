import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { fetchCategories, fetchProductsPaginated } from "@/services/api/catalog";
import { ROUTES, SITE_URL } from "@/lib/constants";

const MAX_PRODUCT_PAGES = 20;
const PRODUCTS_PER_PAGE = 100;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}${ROUTES.home}`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}${ROUTES.products}`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}${ROUTES.categories}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}${ROUTES.offers}`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}${ROUTES.prescriptions}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}${ROUTES.about}`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}${ROUTES.contact}`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  try {
    const categories = await fetchCategories();
    for (const category of categories) {
      const dto = category.toDto();
      entries.push({
        url: `${SITE_URL}${ROUTES.products}?category=${encodeURIComponent(dto.id)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch {
    // Categories are optional in the sitemap if the API is unavailable.
  }

  try {
    for (let page = 1; page <= MAX_PRODUCT_PAGES; page++) {
      const result = await fetchProductsPaginated({ page, limit: PRODUCTS_PER_PAGE });
      for (const product of result.products) {
        entries.push({
          url: `${SITE_URL}${ROUTES.productDetail(encodeURIComponent(product.id))}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
      if (page >= result.totalPages || result.products.length === 0) break;
    }
  } catch {
    // Keep the static and category entries if products cannot be fetched.
  }

  return entries;
}
