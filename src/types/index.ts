export interface Category {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  image_url?: string | null;
  product_count?: number;
  status?: string;
}

export interface Brand {
  id: string;
  name: string;
  slug?: string;
  logo_url?: string | null;
  image_url?: string | null;
  status?: string;
  product_count?: number | string | null;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string | null;
  image_url: string;
  link_type?: string | null;
  link_target?: string | null;
  is_active?: boolean | number;
}

export interface Product {
  id: string;
  pharmacy_id?: string | null;
  name: string;
  sku?: string | null;
  category_id?: string | null;
  category_name?: string | null;
  brand_id?: string | null;
  brand_name?: string | null;
  formula?: string | null;
  description?: string | null;
  price: number;
  sale_price?: number | null;
  stock_quantity: number;
  unit?: string | null;
  strips_per_box?: number | null;
  requires_prescription?: boolean | number;
  is_featured?: boolean | number;
  image_url?: string | null;
  images?: string[] | string | null;
  status?: string;
}

export type PurchaseUnit = "Box" | "Strip" | string;

export interface CartItem {
  cartKey: string;
  productId: string;
  name: string;
  imageUrl: string;
  selectedUnit: PurchaseUnit;
  unitPrice: number;
  quantity: number;
  requiresPrescription: boolean;
  /** Pharmacy branch that owns this product (sent with the order). */
  pharmacyId?: string | null;
}

export interface User {
  id: string;
  user_code?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  photo_url?: string | null;
  role?: string;
}

export interface Address {
  id: string;
  label: string;
  address_line_1: string;
  address_line_2?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_default?: boolean | number;
}

export interface OrderItem {
  product_id: string;
  name: string;
  type?: string;
  quantity: number;
  price: number;
  image_url?: string | null;
}

export interface Order {
  id: string;
  order_number?: string;
  status: string;
  total_amount: number;
  delivery_fee?: number;
  discount_amount?: number;
  delivery_address?: string;
  payment_method?: string;
  items?: OrderItem[];
  created_at?: string;
}

export interface Prescription {
  id: string;
  image_url: string;
  status: "pending" | "verified" | "converted" | "rejected";
  notes?: string | null;
  admin_notes?: string | null;
  order_id?: string | null;
  created_at?: string;
}
