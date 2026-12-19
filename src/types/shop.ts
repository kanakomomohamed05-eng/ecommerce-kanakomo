export interface ShopCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
}

export interface ShopProductVariant {
  id: string;
  product_id: string;
  label: string;
  color: string | null;
  storage: string | null;
  price_cents: number;
  stock: number;
  sku: string;
  sort_order: number;
  created_at: string;
}

export interface ShopProduct {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  brand: string;
  short_description: string;
  description: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  currency: string;
  stock: number;
  sku: string;
  image_url: string;
  gallery_urls: string[];
  specs: Record<string, string>;
  featured: boolean;
  is_active: boolean;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  updated_at: string;
  category?: ShopCategory | null;
  variants?: ShopProductVariant[];
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  postal_code: string;
  country: string;
}

export interface ShopOrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  variant_label: string | null;
  product_name: string;
  product_image: string | null;
  unit_price_cents: number;
  quantity: number;
  created_at: string;
}

export interface ShopOrder {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  customer_name: string;
  customer_phone: string | null;
  shipping_address: ShippingAddress;
  status: OrderStatus;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  coupon_code: string | null;
  total_cents: number;
  currency: string;
  tracking_carrier: string | null;
  tracking_number: string | null;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  created_at: string;
  updated_at: string;
  items?: ShopOrderItem[];
}

export interface ShopReview {
  id: string;
  product_id: string;
  user_id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ShopCoupon {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_cents: number;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  variantId?: string | null;
  variantLabel?: string | null;
  slug: string;
  name: string;
  brand: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}
