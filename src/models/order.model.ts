import { formatPKR, resolveMediaUrl, ROUTES } from "@/lib/constants";

export interface OrderItemApiPayload {
  id?: string | number | null;
  product_id?: string | null;
  product_name?: string | null;
  name?: string | null;
  quantity?: number | string | null;
  unit_price?: number | string | null;
  price?: number | string | null;
  image_url?: string | null;
  selected_unit?: string | null;
}

export interface OrderApiPayload {
  id?: string | number | null;
  order_code?: string | null;
  order_number?: string | null;
  pharmacy_id?: string | null;
  pharmacy_name?: string | null;
  status?: string | null;
  payment_status?: string | null;
  payment_method?: string | null;
  total_amount?: number | string | null;
  subtotal?: number | string | null;
  discount_amount?: number | string | null;
  delivery_fee?: number | string | null;
  delivery_address?: string | null;
  notes?: string | null;
  is_prescription?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  items?: OrderItemApiPayload[] | null;
}

export interface OrderItemDto {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  formattedPrice: string;
  resolvedImageUrl: string;
  selectedUnit: string;
}

export interface OrderDto {
  id: string;
  orderCode: string;
  displayOrderTitle: string;
  pharmacyId: string | null;
  pharmacyName: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  formattedTotal: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  deliveryAddress: string;
  notes: string;
  isPrescription: boolean;
  createdAt: string | null;
  formattedDate: string;
  items: OrderItemDto[];
  primaryImageUrl: string;
  href: string;
}

export class OrderModel {
  readonly id: string;
  readonly orderCode: string;
  readonly pharmacyId: string | null;
  readonly pharmacyName: string;
  readonly status: string;
  readonly paymentStatus: string;
  readonly paymentMethod: string;
  readonly totalAmount: number;
  readonly subtotal: number;
  readonly discountAmount: number;
  readonly deliveryFee: number;
  readonly deliveryAddress: string;
  readonly notes: string;
  readonly isPrescription: boolean;
  readonly createdAt: string | null;
  readonly items: OrderItemDto[];

  constructor(params: {
    id: string;
    orderCode?: string;
    pharmacyId?: string | null;
    pharmacyName?: string;
    status?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    totalAmount?: number;
    subtotal?: number;
    discountAmount?: number;
    deliveryFee?: number;
    deliveryAddress?: string;
    notes?: string;
    isPrescription?: boolean;
    createdAt?: string | null;
    items?: OrderItemDto[];
  }) {
    this.id = params.id;
    this.orderCode = params.orderCode || params.id;
    this.pharmacyId = params.pharmacyId ?? null;
    this.pharmacyName = params.pharmacyName ?? "Drug Mart Pharmacy";
    this.status = params.status ?? "Pending";
    this.paymentStatus = params.paymentStatus ?? "Pending";
    this.paymentMethod = params.paymentMethod ?? "Cash on Delivery";
    this.totalAmount = params.totalAmount ?? 0;
    this.subtotal = params.subtotal ?? this.totalAmount;
    this.discountAmount = params.discountAmount ?? 0;
    this.deliveryFee = params.deliveryFee ?? 0;
    this.deliveryAddress = params.deliveryAddress ?? "";
    this.notes = params.notes ?? "";
    this.isPrescription = params.isPrescription ?? false;
    this.createdAt = params.createdAt ?? null;
    this.items = params.items ?? [];
  }

  get displayOrderTitle(): string {
    const code = this.orderCode.startsWith("#")
      ? this.orderCode
      : `#${this.orderCode}`;
    return `Order ${code}`;
  }

  get formattedTotal(): string {
    if (this.totalAmount > 0) return formatPKR(this.totalAmount);
    if (this.isPrescription) return "Prescription Order";
    return "Rs. 0";
  }

  get formattedDate(): string {
    if (!this.createdAt) return "";
    const date = new Date(this.createdAt);
    if (Number.isNaN(date.getTime())) return this.createdAt;
    return date.toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  get primaryImageUrl(): string {
    const first = this.items.find((i) => i.resolvedImageUrl);
    return first?.resolvedImageUrl || "";
  }

  static fromJson(raw: OrderApiPayload): OrderModel {
    const items: OrderItemDto[] = Array.isArray(raw.items)
      ? raw.items.map((item, idx) => {
          const qty = Number(item.quantity ?? 1) || 1;
          const unitPrice = Number(item.unit_price ?? item.price ?? 0) || 0;
          return {
            id: item.id != null ? String(item.id) : `${idx}`,
            productId: (item.product_id ?? "").toString(),
            name: (item.product_name ?? item.name ?? "Medicine").toString(),
            quantity: qty,
            unitPrice,
            formattedPrice: formatPKR(unitPrice),
            resolvedImageUrl: resolveMediaUrl(item.image_url),
            selectedUnit: (item.selected_unit ?? "Unit").toString(),
          };
        })
      : [];

    const total = Number(raw.total_amount ?? 0) || 0;
    const subtotal = Number(raw.subtotal ?? total) || total;

    return new OrderModel({
      id: raw.id != null ? String(raw.id) : "",
      orderCode: (raw.order_code ?? raw.order_number ?? raw.id ?? "").toString(),
      pharmacyId: raw.pharmacy_id != null ? String(raw.pharmacy_id) : null,
      pharmacyName: (raw.pharmacy_name ?? "Drug Mart Pharmacy").toString(),
      status: (raw.status ?? "Pending").toString(),
      paymentStatus: (raw.payment_status ?? "Pending").toString(),
      paymentMethod: (raw.payment_method ?? "Cash on Delivery").toString(),
      totalAmount: total,
      subtotal,
      discountAmount: Number(raw.discount_amount ?? 0) || 0,
      deliveryFee: Number(raw.delivery_fee ?? 0) || 0,
      deliveryAddress: (raw.delivery_address ?? "").toString(),
      notes: (raw.notes ?? "").toString(),
      isPrescription: Boolean(raw.is_prescription),
      createdAt: raw.created_at ? String(raw.created_at) : null,
      items,
    });
  }

  static fromJsonList(list: unknown): OrderModel[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (item): item is OrderApiPayload =>
          Boolean(item) && typeof item === "object"
      )
      .map((item) => OrderModel.fromJson(item));
  }

  toDto(): OrderDto {
    return {
      id: this.id,
      orderCode: this.orderCode,
      displayOrderTitle: this.displayOrderTitle,
      pharmacyId: this.pharmacyId,
      pharmacyName: this.pharmacyName,
      status: this.status,
      paymentStatus: this.paymentStatus,
      paymentMethod: this.paymentMethod,
      totalAmount: this.totalAmount,
      formattedTotal: this.formattedTotal,
      subtotal: this.subtotal,
      discountAmount: this.discountAmount,
      deliveryFee: this.deliveryFee,
      deliveryAddress: this.deliveryAddress,
      notes: this.notes,
      isPrescription: this.isPrescription,
      createdAt: this.createdAt,
      formattedDate: this.formattedDate,
      items: this.items,
      primaryImageUrl: this.primaryImageUrl,
      href: `${ROUTES.orders}?track=${encodeURIComponent(this.id)}`,
    };
  }
}
