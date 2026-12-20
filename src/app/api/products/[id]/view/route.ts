import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json({ ok: true });
  }

  const { data: prod } = await serviceClient
    .from("shop_products")
    .select("views_count")
    .eq("id", id)
    .maybeSingle();

  if (prod) {
    await serviceClient
      .from("shop_products")
      .update({ views_count: (prod.views_count || 0) + 1 })
      .eq("id", id);
  }

  return NextResponse.json({ ok: true });
}
