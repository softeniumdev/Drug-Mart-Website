import { api } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import {
  AddressModel,
  type AddressApiPayload,
} from "@/models/address.model";

export async function fetchUserAddresses(): Promise<AddressModel[]> {
  const res = await api.get<{
    success: boolean;
    addresses?: AddressApiPayload[];
    data?: AddressApiPayload[];
  }>(API_ENDPOINTS.addresses.list, { cache: "no-store" });
  return AddressModel.fromJsonList(res.addresses ?? res.data ?? []);
}

export async function addUserAddress(payload: {
  label: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  phone?: string;
  latitude?: number | null;
  longitude?: number | null;
  is_default?: boolean;
}): Promise<AddressModel | null> {
  const res = await api.post<{
    success: boolean;
    address?: AddressApiPayload;
    data?: AddressApiPayload;
  }>(API_ENDPOINTS.addresses.create, payload);
  const raw = res.address ?? res.data;
  return raw ? AddressModel.fromJson(raw) : null;
}

export async function setDefaultUserAddress(id: string) {
  return api.patch<{ success: boolean }>(
    API_ENDPOINTS.addresses.setDefault(id),
    {}
  );
}

export async function deleteUserAddress(id: string) {
  return api.delete<{ success: boolean }>(API_ENDPOINTS.addresses.delete(id));
}
