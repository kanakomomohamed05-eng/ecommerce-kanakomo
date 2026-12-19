import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { evaluateCoupon } from "@/lib/coupons";
import type { ShopCoupon } from "@/types/shop";

const validateSchema = z.object({
  code: z.string().min(2).max(40),
  subtotalCents: z.number().int().min(0),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = validateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, error: "Code promo invalide." },
        { status: 400 }
      );
    }

    const normalizedCode = parsed.data.code.trim().toUpperCase();
    const supabase = await createClient();

    const { data: coupon } = await supabase
      .from("shop_coupons")
      .select("*")
      .eq("code", normalizedCode)
      .maybeSingle();

    const result = evaluateCoupon(
      coupon as ShopCoupon | null,
      parsed.data.subtotalCents
    );

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      code: normalizedCode,
      discountCents: result.discountCents,
      label: result.label,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Impossible de vérifier le code promo." },
      { status: 500 }
    );
  }
}
