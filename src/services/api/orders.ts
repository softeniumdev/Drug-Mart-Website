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

export async function validateCoupon(code: string, subtotal: number) {
  return api.post<{
    success: boolean;
    discount_amount: number;
    message?: string;
  }>(API_ENDPOINTS.coupons.validate, { code, subtotal });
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
