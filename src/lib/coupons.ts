import type { ShopCoupon } from "@/types/shop";
import { formatPrice } from "@/lib/format";

export interface CouponEvaluation {
  valid: boolean;
  error?: string;
  discountCents: number;
  label?: string;
}

export function evaluateCoupon(
  coupon: ShopCoupon | null,
  subtotalCents: number
): CouponEvaluation {
  if (!coupon || !coupon.is_active) {
    return { valid: false, error: "Code promo invalide ou expiré.", discountCents: 0 };
  }

  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, error: "Ce code promo a expiré.", discountCents: 0 };
  }

  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return {
      valid: false,
      error: "Ce code promo a atteint sa limite d'utilisation.",
      discountCents: 0,
    };
  }

  if (subtotalCents < coupon.min_order_cents) {
    return {
      valid: false,
      error: `Commande minimum de ${formatPrice(coupon.min_order_cents)} requise pour ce code.`,
      discountCents: 0,
    };
  }

  let discountCents = 0;
  let label = "";
  if (coupon.discount_type === "percent") {
    discountCents = Math.round((subtotalCents * coupon.discount_value) / 100);
    label = `-${coupon.discount_value}%`;
  } else {
    discountCents = Math.min(coupon.discount_value, subtotalCents);
    label = `-${formatPrice(coupon.discount_value)}`;
  }

  discountCents = Math.min(discountCents, subtotalCents);

  return {
    valid: true,
    discountCents,
    label,
  };
}
