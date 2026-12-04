import { api } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import { BannerModel, type BannerApiPayload } from "@/models/banner.model";
import { CategoryModel, type CategoryApiPayload } from "@/models/category.model";
import { ProductModel, type ProductApiPayload } from "@/models/product.model";
import type { Brand } from "@/types";

export interface HomeBundleResponse {
  success: boolean;
  data?: {
    banners?: BannerApiPayload[];
    categories?: CategoryApiPayload[];
    featured?: ProductApiPayload[];
    best_selling?: ProductApiPayload[];
  };
  banners?: BannerApiPayload[];
  categories?: CategoryApiPayload[];
  featured?: ProductApiPayload[];
  best_selling?: ProductApiPayload[];
}

export async function fetchHomeBundle(): Promise<{
  banners: BannerModel[];
  categories: CategoryModel[];
  featured: ProductModel[];
  bestSelling: ProductModel[];
}> {
  const res = await api.get<HomeBundleResponse>(API_ENDPOINTS.catalog.homeBundle, {
    next: { revalidate: 60 },
  });
  const payload = res.data ?? res;
  return {
    banners: BannerModel.fromJsonList(payload.banners ?? []),
    categories: CategoryModel.fromJsonList(payload.categories ?? []),
    featured: ProductModel.fromJsonList(payload.featured ?? []),
    bestSelling: ProductModel.fromJsonList(payload.best_selling ?? []),
  };
}

export interface PaginatedProductsResult {
  products: ProductModel[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}

export async function fetchProductsPaginated(params?: {
  search?: string;
  category?: string;
  brand?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedProductsResult> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 24;

  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.category) query.set("category", params.category);
  if (params?.brand) query.set("brand", params.brand);
  query.set("page", String(page));
  query.set("limit", String(limit));

  const qs = query.toString();
  const res = await api.get<{
    success: boolean;
    data: ProductApiPayload[];
    pagination?: {
      page?: number;
      limit?: number;
      total?: number | string;
      total_pages?: number;
      has_more?: boolean;
    };
    total?: number | string;
  }>(`${API_ENDPOINTS.catalog.products}?${qs}`, {
    next: { revalidate: 60 },
  });

  const products = ProductModel.fromJsonList(res.data ?? []);
  const totalRaw = res.pagination?.total ?? res.total ?? products.length;
  const total = Number(totalRaw) || products.length;
  const totalPages =
    res.pagination?.total_pages ?? Math.max(1, Math.ceil(total / limit));
  const hasMore = res.pagination?.has_more ?? page < totalPages;

  return {
    products,
    total,
    page: res.pagination?.page ?? page,
    totalPages,
    hasMore,
  };
}

export async function fetchProducts(params?: {
  search?: string;
  category?: string;
  brand?: string;
  page?: number;
  limit?: number;
}): Promise<ProductModel[]> {
  const result = await fetchProductsPaginated(params);
  return result.products;
}

export async function fetchProductById(
  id: string
): Promise<ProductModel | null> {
  const res = await api.get<{ success: boolean; data: ProductApiPayload | null }>(
    API_ENDPOINTS.catalog.productById(id),
    { next: { revalidate: 60 } }
  );
  if (!res.data) return null;
  return ProductModel.fromJson(res.data);
}

export async function fetchCategories(): Promise<CategoryModel[]> {
  const res = await api.get<{ success: boolean; data: CategoryApiPayload[] }>(
    API_ENDPOINTS.catalog.categories,
    { next: { revalidate: 60 } }
  );
  return CategoryModel.fromJsonList(res.data ?? []);
}

export async function fetchBrands(): Promise<Brand[]> {
  const res = await api.get<{ success: boolean; data: Brand[] }>(
    API_ENDPOINTS.catalog.brands,
    {
      next: { revalidate: 60 },
    }
  );
  return res.data ?? [];
}

export async function fetchBanners(): Promise<BannerModel[]> {
  const res = await api.get<{ success: boolean; data: BannerApiPayload[] }>(
    API_ENDPOINTS.catalog.banners,
    { next: { revalidate: 60 } }
  );
  return BannerModel.fromJsonList(res.data ?? []);
}

export async function fetchFeaturedProducts(): Promise<ProductModel[]> {
  const res = await api.get<{ success: boolean; data: ProductApiPayload[] }>(
    API_ENDPOINTS.catalog.featured,
    { next: { revalidate: 60 } }
  );
  return ProductModel.fromJsonList(res.data ?? []);
}

export async function fetchBestSellingProducts(): Promise<ProductModel[]> {
  const res = await api.get<{ success: boolean; data: ProductApiPayload[] }>(
    API_ENDPOINTS.catalog.bestSelling,
    { next: { revalidate: 60 } }
  );
  return ProductModel.fromJsonList(res.data ?? []);
}
