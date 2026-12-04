import { formatPKR, resolveMediaUrl, ROUTES } from "@/lib/constants";
import type { Product } from "@/types";

/**
 * Raw JSON payload returned by `/api/products`, `/api/products/:id`, and `/api/products/home-bundle`.
 */
export interface ProductApiPayload {
  id?: string | number | null;
  pharmacy_id?: string | null;
  name?: string | null;
  sku?: string | null;
  description?: string | null;
  category_id?: string | null;
  category_name?: string | null;
  brand_id?: string | null;
  brand_name?: string | null;
  price?: number | string | null;
  sale_price?: number | string | null;
  formula?: string | null;
  unit?: string | null;
  strips_per_box?: number | string | null;
  stripsPerBox?: number | string | null;
  stock_quantity?: number | string | null;
  stock_status?: string | null;
  is_featured?: boolean | number | string | null;
  sales_count?: number | string | null;
  status?: string | null;
  requires_prescription?: boolean | number | string | null;
  images?: string[] | null;
  image_url?: string | null;
  imageUrl?: string | null;
  image_path?: string | null;
}

/**
 * Serializable plain-object representation of a Product for React Server -> Client props.
 * Compatible with `useCartStore` (`Product` fields included via `toLegacyProduct()`).
 */
export interface ProductDto {
  id: string;
  pharmacyId: string | null;
  name: string;
  sku: string;
  description: string;
  categoryId: string;
  categoryName: string;
  brandId: string;
  brandName: string;
  price: number;
  salePrice: number | null;
  effectivePrice: number;
  formattedPrice: string;
  formula: string;
  unit: string;
  stripsPerBox: number;
  stockQuantity: number;
  stockStatus: string;
  inStock: boolean;
  isFeatured: boolean;
  salesCount: number;
  status: string;
  requiresPrescription: boolean;
  imageUrl: string;
  resolvedImageUrl: string;
  images: string[];
  dosageList: string[];
  href: string;
}

export function productDtoToCartProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    pharmacy_id: dto.pharmacyId ?? undefined,
    name: dto.name,
    sku: dto.sku,
    description: dto.description,
    category_id: dto.categoryId,
    category_name: dto.categoryName,
    brand_id: dto.brandId,
    brand_name: dto.brandName,
    price: dto.price,
    sale_price: dto.salePrice,
    unit: dto.unit,
    strips_per_box: dto.stripsPerBox,
    stock_quantity: dto.stockQuantity,
    requires_prescription: dto.requiresPrescription,
    image_url: dto.resolvedImageUrl || dto.imageUrl,
    formula: dto.formula,
    is_featured: dto.isFeatured,
    status: dto.status,
  };
}

/**
 * Dedicated ProductModel matching the Mobile `CatalogProductModel` & `/api/products` contract.
 */
export class ProductModel {
  readonly id: string;
  readonly pharmacyId: string | null;
  readonly name: string;
  readonly sku: string;
  readonly description: string;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly brandId: string;
  readonly brandName: string;
  readonly price: number;
  readonly salePrice: number | null;
  readonly formula: string;
  readonly unit: string;
  readonly stripsPerBox: number;
  readonly stockQuantity: number;
  readonly stockStatus: string;
  readonly isFeatured: boolean;
  readonly salesCount: number;
  readonly status: string;
  readonly requiresPrescription: boolean;
  readonly imageUrl: string;
  readonly images: string[];

  constructor(params: {
    id: string;
    pharmacyId?: string | null;
    name: string;
    sku?: string;
    description?: string;
    categoryId?: string;
    categoryName?: string;
    brandId?: string;
    brandName?: string;
    price?: number;
    salePrice?: number | null;
    formula?: string;
    unit?: string;
    stripsPerBox?: number;
    stockQuantity?: number;
    stockStatus?: string;
    isFeatured?: boolean;
    salesCount?: number;
    status?: string;
    requiresPrescription?: boolean;
    imageUrl?: string;
    images?: string[];
  }) {
    this.id = params.id;
    this.pharmacyId = params.pharmacyId ?? null;
    this.name = params.name;
    this.sku = params.sku ?? "";
    this.description = params.description ?? "";
    this.categoryId = params.categoryId ?? "";
    this.categoryName = params.categoryName ?? "";
    this.brandId = params.brandId ?? "";
    this.brandName = params.brandName ?? "";
    this.price = params.price ?? 0;
    this.salePrice = params.salePrice ?? null;
    this.formula = params.formula ?? "";
    this.unit = params.unit ?? "Unit";
    this.stripsPerBox = params.stripsPerBox ?? 0;
    this.stockQuantity = params.stockQuantity ?? 0;
    this.stockStatus = params.stockStatus ?? "In Stock";
    this.isFeatured = params.isFeatured ?? false;
    this.salesCount = params.salesCount ?? 0;
    this.status = params.status ?? "Active";
    this.requiresPrescription = params.requiresPrescription ?? false;
    this.imageUrl = params.imageUrl ?? "";
    this.images = params.images ?? [];
  }

  get isActive(): boolean {
    return this.status.trim().toLowerCase() === "active";
  }

  get inStock(): boolean {
    return (
      this.stockQuantity > 0 &&
      this.stockStatus.trim().toLowerCase() !== "out of stock"
    );
  }

  get effectivePrice(): number {
    if (this.salePrice !== null && this.salePrice > 0) {
      return this.salePrice;
    }
    return this.price;
  }

  get formattedPrice(): string {
    return formatPKR(this.effectivePrice);
  }

  get resolvedImageUrl(): string {
    const primary = this.imageUrl || this.images[0] || "";
    return resolveMediaUrl(primary);
  }

  get dosageList(): string[] {
    if (!this.formula.trim()) {
      return ["Use as directed by the physician."];
    }
    return [
      `Formula: ${this.formula}`,
      ...(this.unit.trim() ? [`Unit: ${this.unit}`] : []),
      "Use as directed by the physician.",
    ];
  }

  get href(): string {
    return ROUTES.productDetail(this.id);
  }

  static fromJson(raw: ProductApiPayload): ProductModel {
    const rawPrice = Number(raw.price ?? 0);
    const price = Number.isFinite(rawPrice) ? rawPrice : 0;

    const rawSale =
      raw.sale_price != null ? Number(raw.sale_price) : Number.NaN;
    const salePrice =
      Number.isFinite(rawSale) && rawSale > 0 ? rawSale : null;

    const rawStrips = Number(raw.strips_per_box ?? raw.stripsPerBox ?? 0);
    const stripsPerBox = Number.isFinite(rawStrips) ? rawStrips : 0;

    const rawStock = Number(raw.stock_quantity ?? 0);
    const stockQuantity = Number.isFinite(rawStock) ? rawStock : 0;

    const rawSales = Number(raw.sales_count ?? 0);
    const salesCount = Number.isFinite(rawSales) ? rawSales : 0;

    const images = Array.isArray(raw.images)
      ? raw.images.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const imageUrl = (
      raw.image_url ??
      raw.imageUrl ??
      raw.image_path ??
      images[0] ??
      ""
    )
      .toString()
      .trim();

    const toBool = (val: unknown): boolean => {
      if (typeof val === "boolean") return val;
      if (typeof val === "number") return val === 1;
      if (typeof val === "string") return val.toLowerCase() === "true";
      return false;
    };

    return new ProductModel({
      id: raw.id != null ? String(raw.id) : "",
      pharmacyId: raw.pharmacy_id != null ? String(raw.pharmacy_id) : null,
      name: (raw.name ?? "").toString().trim(),
      sku: (raw.sku ?? "").toString().trim(),
      description: (raw.description ?? "").toString().trim(),
      categoryId: (raw.category_id ?? "").toString().trim(),
      categoryName: (raw.category_name ?? "").toString().trim(),
      brandId: (raw.brand_id ?? "").toString().trim(),
      brandName: (raw.brand_name ?? "").toString().trim(),
      price,
      salePrice,
      formula: (raw.formula ?? "").toString().trim(),
      unit: (raw.unit ?? "Unit").toString().trim(),
      stripsPerBox,
      stockQuantity,
      stockStatus: (
        raw.stock_status ?? (stockQuantity > 0 ? "In Stock" : "Out of Stock")
      )
        .toString()
        .trim(),
      isFeatured: toBool(raw.is_featured),
      salesCount,
      status: (raw.status ?? "Active").toString().trim(),
      requiresPrescription: toBool(raw.requires_prescription),
      imageUrl,
      images,
    });
  }

  static fromJsonList(list: unknown): ProductModel[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (item): item is ProductApiPayload =>
          Boolean(item) && typeof item === "object"
      )
      .map((item) => ProductModel.fromJson(item))
      .filter((p) => p.isActive && p.name.length > 0);
  }

  toDto(): ProductDto {
    return {
      id: this.id,
      pharmacyId: this.pharmacyId,
      name: this.name,
      sku: this.sku,
      description: this.description,
      categoryId: this.categoryId,
      categoryName: this.categoryName,
      brandId: this.brandId,
      brandName: this.brandName || "Drug Mart",
      price: this.price,
      salePrice: this.salePrice,
      effectivePrice: this.effectivePrice,
      formattedPrice: this.formattedPrice,
      formula: this.formula,
      unit: this.unit,
      stripsPerBox: this.stripsPerBox,
      stockQuantity: this.stockQuantity,
      stockStatus: this.stockStatus,
      inStock: this.inStock,
      isFeatured: this.isFeatured,
      salesCount: this.salesCount,
      status: this.status,
      requiresPrescription: this.requiresPrescription,
      imageUrl: this.imageUrl,
      resolvedImageUrl: this.resolvedImageUrl,
      images: this.images,
      dosageList: this.dosageList,
      href: this.href,
    };
  }
}
