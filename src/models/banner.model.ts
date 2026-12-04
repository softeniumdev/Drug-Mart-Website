import { resolveMediaUrl, ROUTES } from "@/lib/constants";

/**
 * Raw JSON payload returned by `/api/banners` and `/api/products/home-bundle`.
 */
export interface BannerApiPayload {
  id?: string | number | null;
  pharmacy_id?: string | null;
  title?: string | null;
  title_prefix?: string | null;
  titlePrefix?: string | null;
  highlight_title?: string | null;
  highlightTitle?: string | null;
  title_suffix?: string | null;
  titleSuffix?: string | null;
  subtitle?: string | null;
  badge_text?: string | null;
  badgeText?: string | null;
  button_text?: string | null;
  buttonText?: string | null;
  image_url?: string | null;
  imageUrl?: string | null;
  image_path?: string | null;
  imagePath?: string | null;
  target_type?: string | null;
  link_type?: string | null;
  actionType?: string | null;
  target_id?: string | null;
  link_target?: string | null;
  actionTarget?: string | null;
  target_name?: string | null;
  actionTargetName?: string | null;
  display_order?: number | string | null;
  sort_order?: number | string | null;
  sortOrder?: number | string | null;
  status?: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
}

/**
 * Serializable plain-object representation of a Banner for React Server -> Client props.
 */
export interface BannerDto {
  id: string;
  pharmacyId: string | null;
  title: string;
  titlePrefix: string;
  highlightTitle: string;
  titleSuffix: string;
  subtitle: string;
  badgeText: string;
  buttonText: string;
  imageUrl: string;
  imagePath: string;
  resolvedImageUrl: string;
  targetType: string;
  targetId: string;
  targetName: string;
  targetHref: string | null;
  displayOrder: number;
  status: string;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

/**
 * Dedicated BannerModel matching the Super Admin / Mobile `/api/banners` contract.
 */
export class BannerModel {
  readonly id: string;
  readonly pharmacyId: string | null;
  readonly title: string;
  readonly titlePrefix: string;
  readonly highlightTitle: string;
  readonly titleSuffix: string;
  readonly subtitle: string;
  readonly badgeText: string;
  readonly buttonText: string;
  readonly imageUrl: string;
  readonly imagePath: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly targetName: string;
  readonly displayOrder: number;
  readonly status: string;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;

  constructor(params: {
    id: string;
    pharmacyId?: string | null;
    title?: string;
    titlePrefix?: string;
    highlightTitle?: string;
    titleSuffix?: string;
    subtitle?: string;
    badgeText?: string;
    buttonText?: string;
    imageUrl?: string;
    imagePath?: string;
    targetType?: string;
    targetId?: string;
    targetName?: string;
    displayOrder?: number;
    status?: string;
    createdAt?: string | null;
    updatedAt?: string | null;
  }) {
    this.id = params.id;
    this.pharmacyId = params.pharmacyId ?? null;
    this.title = params.title ?? "";
    this.titlePrefix = params.titlePrefix ?? "";
    this.highlightTitle = params.highlightTitle ?? "";
    this.titleSuffix = params.titleSuffix ?? "";
    this.subtitle = params.subtitle ?? "";
    this.badgeText = params.badgeText ?? "";
    this.buttonText = params.buttonText ?? "Shop Now";
    this.imageUrl = params.imageUrl ?? "";
    this.imagePath = params.imagePath ?? "";
    this.targetType = params.targetType ?? "none";
    this.targetId = params.targetId ?? "";
    this.targetName = params.targetName ?? "";
    this.displayOrder = params.displayOrder ?? 0;
    this.status = params.status ?? "Active";
    this.createdAt = params.createdAt ?? null;
    this.updatedAt = params.updatedAt ?? null;
  }

  get isActive(): boolean {
    return this.status.trim().toLowerCase() === "active";
  }

  get resolvedImageUrl(): string {
    return resolveMediaUrl(this.imageUrl || this.imagePath);
  }

  get targetHref(): string | null {
    const type = this.targetType.trim().toLowerCase();
    const target = this.targetId.trim();

    if (!type || type === "none") return null;
    if (type === "category") {
      return target
        ? `${ROUTES.products}?category=${encodeURIComponent(target)}`
        : ROUTES.products;
    }
    if (type === "product" && target) {
      return ROUTES.productDetail(encodeURIComponent(target));
    }
    if (type === "offers" || type === "offer") {
      return ROUTES.offers;
    }
    if (type === "prescription") {
      return ROUTES.prescriptions;
    }
    if (type === "url" && target) {
      return target;
    }
    return null;
  }

  static fromJson(raw: BannerApiPayload): BannerModel {
    const rawOrder = raw.display_order ?? raw.sort_order ?? raw.sortOrder ?? 0;
    const displayOrder =
      typeof rawOrder === "number"
        ? rawOrder
        : Number.parseInt(String(rawOrder), 10) || 0;

    const status =
      raw.status != null
        ? String(raw.status)
        : raw.is_active === false
          ? "Inactive"
          : "Active";

    const title = (raw.title ?? "").toString().trim();
    const titlePrefix = (raw.title_prefix ?? raw.titlePrefix ?? "")
      .toString()
      .trim();
    const highlightTitle = (
      raw.highlight_title ??
      raw.highlightTitle ??
      (titlePrefix.length === 0 ? title : "")
    )
      .toString()
      .trim();
    const titleSuffix = (raw.title_suffix ?? raw.titleSuffix ?? "")
      .toString()
      .trim();

    const rawButton = (raw.button_text ?? raw.buttonText ?? "").toString().trim();

    return new BannerModel({
      id: raw.id != null ? String(raw.id) : "",
      pharmacyId: raw.pharmacy_id != null ? String(raw.pharmacy_id) : null,
      title,
      titlePrefix,
      highlightTitle,
      titleSuffix,
      subtitle: (raw.subtitle ?? "").toString().trim(),
      badgeText: (raw.badge_text ?? raw.badgeText ?? "").toString().trim(),
      buttonText: rawButton || "Shop Now",
      imageUrl: (raw.image_url ?? raw.imageUrl ?? "").toString().trim(),
      imagePath: (raw.image_path ?? raw.imagePath ?? "").toString().trim(),
      targetType: (
        raw.target_type ??
        raw.link_type ??
        raw.actionType ??
        "none"
      )
        .toString()
        .trim(),
      targetId: (
        raw.target_id ??
        raw.link_target ??
        raw.actionTarget ??
        ""
      )
        .toString()
        .trim(),
      targetName: (raw.target_name ?? raw.actionTargetName ?? "")
        .toString()
        .trim(),
      displayOrder,
      status,
      createdAt: raw.created_at ? String(raw.created_at) : null,
      updatedAt: raw.updated_at ? String(raw.updated_at) : null,
    });
  }

  static fromJsonList(list: unknown): BannerModel[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (item): item is BannerApiPayload =>
          Boolean(item) && typeof item === "object"
      )
      .map((item) => BannerModel.fromJson(item))
      .filter((banner) => banner.isActive && banner.resolvedImageUrl.length > 0)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  toDto(): BannerDto {
    return {
      id: this.id,
      pharmacyId: this.pharmacyId,
      title: this.title,
      titlePrefix: this.titlePrefix,
      highlightTitle: this.highlightTitle,
      titleSuffix: this.titleSuffix,
      subtitle: this.subtitle,
      badgeText: this.badgeText,
      buttonText: this.buttonText,
      imageUrl: this.imageUrl,
      imagePath: this.imagePath,
      resolvedImageUrl: this.resolvedImageUrl,
      targetType: this.targetType,
      targetId: this.targetId,
      targetName: this.targetName,
      targetHref: this.targetHref,
      displayOrder: this.displayOrder,
      status: this.status,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
