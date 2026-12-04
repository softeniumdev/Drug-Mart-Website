import { resolveMediaUrl } from "@/lib/constants";

export interface PrescriptionApiPayload {
  id?: string | number | null;
  prescription_code?: string | null;
  image_url?: string | null;
  images?: string[] | null;
  notes?: string | null;
  instructions?: string | null;
  status?: string | null;
  pharmacy_name?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface PrescriptionDto {
  id: string;
  code: string;
  imageUrl: string;
  resolvedImageUrl: string;
  images: string[];
  notes: string;
  status: string;
  pharmacyName: string;
  createdAt: string | null;
  formattedDate: string;
}

export class PrescriptionModel {
  readonly id: string;
  readonly code: string;
  readonly imageUrl: string;
  readonly images: string[];
  readonly notes: string;
  readonly status: string;
  readonly pharmacyName: string;
  readonly createdAt: string | null;

  constructor(params: {
    id: string;
    code?: string;
    imageUrl?: string;
    images?: string[];
    notes?: string;
    status?: string;
    pharmacyName?: string;
    createdAt?: string | null;
  }) {
    this.id = params.id;
    this.code = params.code || params.id;
    this.imageUrl = params.imageUrl ?? "";
    this.images = params.images ?? [];
    this.notes = params.notes ?? "";
    this.status = params.status ?? "Pending Review";
    this.pharmacyName = params.pharmacyName ?? "Nearest Pharmacy Branch";
    this.createdAt = params.createdAt ?? null;
  }

  get resolvedImageUrl(): string {
    return resolveMediaUrl(this.imageUrl || this.images[0] || "");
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

  static fromJson(raw: PrescriptionApiPayload): PrescriptionModel {
    const images = Array.isArray(raw.images)
      ? raw.images.map((s) => resolveMediaUrl(String(s))).filter(Boolean)
      : [];
    const imageUrl = (raw.image_url ?? images[0] ?? "").toString().trim();

    return new PrescriptionModel({
      id: raw.id != null ? String(raw.id) : "",
      code: (raw.prescription_code ?? raw.id ?? "").toString(),
      imageUrl,
      images: images.length > 0 ? images : imageUrl ? [resolveMediaUrl(imageUrl)] : [],
      notes: (raw.notes ?? raw.instructions ?? "").toString().trim(),
      status: (raw.status ?? "Pending Review").toString().trim(),
      pharmacyName: (raw.pharmacy_name ?? "Nearest Pharmacy Branch")
        .toString()
        .trim(),
      createdAt: raw.created_at ? String(raw.created_at) : null,
    });
  }

  static fromJsonList(list: unknown): PrescriptionModel[] {
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (item): item is PrescriptionApiPayload =>
          Boolean(item) && typeof item === "object"
      )
      .map((item) => PrescriptionModel.fromJson(item));
  }

  toDto(): PrescriptionDto {
    return {
      id: this.id,
      code: this.code,
      imageUrl: this.imageUrl,
      resolvedImageUrl: this.resolvedImageUrl,
      images: this.images,
      notes: this.notes,
      status: this.status,
      pharmacyName: this.pharmacyName,
      createdAt: this.createdAt,
      formattedDate: this.formattedDate,
    };
  }
}
