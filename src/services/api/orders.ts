import { api } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import { OrderModel, type OrderApiPayload } from "@/models/order.model";
import {
  PrescriptionModel,
  type PrescriptionApiPayload,
} from "@/models/prescription.model";

export async function createOrder(payload: {
  customer_id?: string;
  customer_name: string;
  customer_email?: string;
  customer_phone: string;
  items: {
    product_id: string;
    name: string;
    type?: string;
    quantity: number;
    price: number;
  }[];
  delivery_address: string;
  delivery_latitude?: number | null;
  delivery_longitude?: number | null;
  payment_method: string;
  pharmacy_id?: string;
  coupon_code?: string;
  notes?: string;
}) {
  const res = await api.post<{
    success: boolean;
    data: OrderApiPayload;
    message?: string;
  }>(API_ENDPOINTS.orders.create, payload);
  return {
    ...res,
    order: res.data ? OrderModel.fromJson(res.data) : null,
  };
}

export async function fetchMyOrders(): Promise<OrderModel[]> {
  const res = await api.get<{ success: boolean; data: OrderApiPayload[] }>(
    API_ENDPOINTS.orders.myOrders,
    { cache: "no-store" }
  );
  return OrderModel.fromJsonList(res.data ?? []);
}

export async function trackOrder(id: string): Promise<OrderModel | null> {
  const res = await api.get<{ success: boolean; data: OrderApiPayload }>(
    API_ENDPOINTS.orders.track(id),
    { cache: "no-store" }
  );
  return res.data ? OrderModel.fromJson(res.data) : null;
}

export interface CouponValidationResult {
  valid: boolean;
  discountAmount: number;
  code: string;
  message: string;
}

/** Validates a coupon against the backend (same rules the order API applies). */
export async function validateCoupon(
  code: string,
  subtotal: number,
  pharmacyId?: string | null
): Promise<CouponValidationResult> {
  const cleanCode = code.trim().toUpperCase();
  try {
    const res = await api.post<{
      success: boolean;
      valid?: boolean;
      discount_amount?: number;
      message?: string;
    }>(API_ENDPOINTS.coupons.validate, {
      code: cleanCode,
      subtotal,
      ...(pharmacyId ? { pharmacy_id: pharmacyId } : {}),
    });
    const valid = Boolean(res.success && res.valid !== false);
    return {
      valid,
      discountAmount: valid ? Number(res.discount_amount ?? 0) : 0,
      code: cleanCode,
      message: res.message || (valid ? "Coupon applied." : "Invalid coupon code."),
    };
  } catch (err) {
    return {
      valid: false,
      discountAmount: 0,
      code: cleanCode,
      message: err instanceof Error ? err.message : "Invalid coupon code.",
    };
  }
}

export interface DeliveryConfig {
  standardDeliveryFee: number;
  minOrderForFreeDelivery: number;
  isFreeDeliveryAll: boolean;
  enableFreeDeliveryThreshold: boolean;
  estimatedDeliveryTime: string;
  deliveryNotice: string;
}

export async function fetchDeliveryConfig(
  pharmacyId?: string | null
): Promise<DeliveryConfig | null> {
  try {
    const query = pharmacyId
      ? `?pharmacy_id=${encodeURIComponent(pharmacyId)}`
      : "";
    const res = await api.get<{ success: boolean; data: Partial<DeliveryConfig> }>(
      `${API_ENDPOINTS.delivery.config}${query}`,
      { cache: "no-store" }
    );
    const d = res.data || {};
    return {
      standardDeliveryFee: Number(d.standardDeliveryFee ?? 150),
      minOrderForFreeDelivery: Number(d.minOrderForFreeDelivery ?? 2000),
      isFreeDeliveryAll: Boolean(d.isFreeDeliveryAll),
      enableFreeDeliveryThreshold: d.enableFreeDeliveryThreshold !== false,
      estimatedDeliveryTime: String(d.estimatedDeliveryTime || ""),
      deliveryNotice: String(d.deliveryNotice || ""),
    };
  } catch {
    return null;
  }
}

/** Mirrors the backend's authoritative delivery-fee rule in createOrder. */
export function computeDeliveryFee(
  config: DeliveryConfig | null,
  subtotal: number
): number {
  if (!config) return 0;
  if (config.isFreeDeliveryAll) return 0;
  if (
    config.enableFreeDeliveryThreshold &&
    config.minOrderForFreeDelivery > 0 &&
    subtotal >= config.minOrderForFreeDelivery
  ) {
    return 0;
  }
  return config.standardDeliveryFee;
}

export async function uploadPrescription(formData: FormData) {
  const res = await api.post<{
    success: boolean;
    data: PrescriptionApiPayload;
    message?: string;
  }>(API_ENDPOINTS.prescriptions.upload, formData);
  return {
    ...res,
    prescription: res.data ? PrescriptionModel.fromJson(res.data) : null,
  };
}

export async function fetchMyPrescriptions(): Promise<PrescriptionModel[]> {
  const res = await api.get<{
    success: boolean;
    data: PrescriptionApiPayload[];
  }>(API_ENDPOINTS.prescriptions.myPrescriptions, { cache: "no-store" });
  return PrescriptionModel.fromJsonList(res.data ?? []);
}
