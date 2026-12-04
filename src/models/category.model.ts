import { resolveMediaUrl, ROUTES } from "@/lib/constants";

/**
 * Raw JSON payload returned by `/api/categories` and `/api/products/home-bundle`.
 */
export interface CategoryApiPayload {
  id?: string | number | null;
  pharmacy_id?: string | null;
  name?: string | null;
  description?: string | null;
  image_url?: string | null;
  imageUrl?: string | null;
  status?: string | null;
  is_active?: boolean | null;
  sort_order?: number | string | null;
  sortOrder?: number | string | null;
  product_count?: number | string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/**
 * Serializable plain-object representation of a Category.
 */
export interface CategoryDto {
  id: string;
  pharmacyId: string | null;
  name: string;
  description: string;
  imageUrl: string;
  resolvedImageUrl: string;
  status: string;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  href: string;
  createdAt: string | null;
  updatedAt: string | null;
}

/**
 * Dedicated CategoryModel matching the `/api/categories` contract.
 */
export class CategoryModel {
  readonly id: string;
  readonly pharmacyId: string | null;
  readonly name: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly status: string;
  readonly sortOrder: number;
  readonly productCount: number;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;

  constructor(params: {
    id: string;
    pharmacyId?: string | null;
    name: string;
    description?: string;
    imageUrl?: string;
    status?: string;
    sortOrder?: number;
    productCount?: number;
    createdAt?: string | null;
    updatedAt?: string | null;
  }) {
    this.id = params.id;
    this.pharmacyId = params.pharmacyId ?? null;
    this.name = params.name;
    this.description = params.description ?? "";
    this.imageUrl = params.imageUrl ?? "";
    this.status = params.status ?? "Active";
    this.sortOrder = params.sortOrder ?? 0;
    this.productCount = params.productCount ?? 0;
    this.createdAt = params.createdAt ?? null;
    this.updatedAt = params.updatedAt ?? null;
  }

  get isActive(): boolean {
    return this.status.trim().toLowerCase() === "active";
  }

  get resolvedImageUrl(): string {
    return resolveMediaUrl(this.imageUrl);
  }

  get href(): string {
    return `${ROUTES.products}?category=${encodeURIComponent(this.id)}`;
  }

  static fromJson(raw: CategoryApiPayload): CategoryModel {
    const rawOrder = raw.sort_order ?? raw.sortOrder ?? 0;
    const sortOrder =
      typeof rawOrder === "number"
        ? rawOrder
        : Number.parseInt(String(rawOrder), 10) || 0;

    const rawCount = raw.product_count ?? 0;
    const productCount =
      typeof rawCount === "number"
        ? rawCount
        : Number.parseInt(String(rawCount), 10) || 0;

    const status =
      raw.status != null
        ? String(raw.status)
        : raw.is_active === false
          ? "Inactive"
          : "Active";

    return new CategoryModel({
      id: raw.id != null ? String(raw.id) : "",
      pharmacyId: raw.pharmacy_id != null ? String(raw.pharmacy_id) : null,
      name: (raw.name ?? "").toString().trim(),
      description: (raw.description ?? "").toString().trim(),
      imageUrl: (raw.image_url ?? raw.imageUrl ?? "").toString().trim(),
      status,
      sortOrder,
      productCount,
      createdAt: raw.created_at ? String(raw.created_at) : null,
      updatedAt: raw.updated_at ? String(raw.updated_at) : null,
    });
  }

  static fromJsonList(list: unknown): CategoryModel[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (item): item is CategoryApiPayload =>
          Boolean(item) && typeof item === "object"
      )
      .map((item) => CategoryModel.fromJson(item))
      .filter((cat) => cat.isActive && cat.name.length > 0)
      .sort((a, b) =>
        a.sortOrder !== b.sortOrder
          ? a.sortOrder - b.sortOrder
          : a.name.localeCompare(b.name)
      );
  }

  toDto(): CategoryDto {
    return {
      id: this.id,
      pharmacyId: this.pharmacyId,
      name: this.name,
      description: this.description,
      imageUrl: this.imageUrl,
      resolvedImageUrl: this.resolvedImageUrl,
      status: this.status,
      isActive: this.isActive,
      sortOrder: this.sortOrder,
      productCount: this.productCount,
      href: this.href,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
