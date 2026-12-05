export interface AddressApiPayload {
  id?: string | number | null;
  user_id?: string | null;
  label?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  phone?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  is_default?: boolean | number | null;
  created_at?: string | null;
}

export interface AddressDto {
  id: string;
  label: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  phone: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
  formattedSummary: string;
}

/**
 * Joins address parts into one line without repeating any piece.
 * Map-geocoded text often repeats the area and city ("Gulshanabad, Gulshanabad,
 * Rawalpindi, Rawalpindi"), and line 2 / city may already be inside line 1.
 */
export function formatAddressParts(parts: Array<string | null | undefined>): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    for (const raw of (part ?? "").split(",")) {
      const piece = raw.trim();
      const key = piece.toLowerCase();
      if (!piece || seen.has(key)) continue;
      seen.add(key);
      out.push(piece);
    }
  }
  return out.join(", ");
}

export class AddressModel {
  readonly id: string;
  readonly label: string;
  readonly addressLine1: string;
  readonly addressLine2: string;
  readonly city: string;
  readonly phone: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly isDefault: boolean;

  constructor(params: {
    id: string;
    label?: string;
    addressLine1: string;
    addressLine2?: string;
    city?: string;
    phone?: string;
    latitude?: number | null;
    longitude?: number | null;
    isDefault?: boolean;
  }) {
    this.id = params.id;
    this.label = params.label || "Home";
    this.addressLine1 = params.addressLine1;
    this.addressLine2 = params.addressLine2 ?? "";
    this.city = params.city ?? "";
    this.phone = params.phone ?? "";
    this.latitude = params.latitude ?? null;
    this.longitude = params.longitude ?? null;
    this.isDefault = params.isDefault ?? false;
  }

  get formattedSummary(): string {
    return formatAddressParts([this.addressLine1, this.addressLine2, this.city]);
  }

  static fromJson(raw: AddressApiPayload): AddressModel {
    const lat = raw.latitude != null ? Number(raw.latitude) : null;
    const lng = raw.longitude != null ? Number(raw.longitude) : null;

    return new AddressModel({
      id: raw.id != null ? String(raw.id) : "",
      label: (raw.label ?? "Home").toString().trim() || "Home",
      addressLine1: (raw.address_line1 ?? "").toString().trim(),
      addressLine2: (raw.address_line2 ?? "").toString().trim(),
      city: (raw.city ?? "").toString().trim(),
      phone: (raw.phone ?? "").toString().trim(),
      latitude: lat !== null && Number.isFinite(lat) ? lat : null,
      longitude: lng !== null && Number.isFinite(lng) ? lng : null,
      isDefault: Boolean(raw.is_default),
    });
  }

  static fromJsonList(list: unknown): AddressModel[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (item): item is AddressApiPayload =>
          Boolean(item) && typeof item === "object"
      )
      .map((item) => AddressModel.fromJson(item))
      .filter((a) => a.addressLine1.length > 0);
  }

  toDto(): AddressDto {
    return {
      id: this.id,
      label: this.label,
      addressLine1: this.addressLine1,
      addressLine2: this.addressLine2,
      city: this.city,
      phone: this.phone,
      latitude: this.latitude,
      longitude: this.longitude,
      isDefault: this.isDefault,
      formattedSummary: this.formattedSummary,
    };
  }
}
