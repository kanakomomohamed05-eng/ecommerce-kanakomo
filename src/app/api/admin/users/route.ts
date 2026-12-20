import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient, getAuthContext } from "@/lib/supabase/server";
import { SUPER_ADMIN_EMAIL } from "@/lib/admin";

const createUserSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["client", "admin"]),
});

const toggleAdminSchema = z.object({
  userId: z.string().uuid(),
  makeAdmin: z.boolean(),
});

export async function POST(request: Request) {
  const { user, isAdmin } = await getAuthContext();
  if (!user || !isAdmin) {
    return NextResponse.json({ error: "Accès réservé à l'administrateur." }, { status: 403 });
  }

  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY requis pour gérer les utilisateurs." },
      { status: 500 }
    );
  }

  const body = await request.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Vérifiez le nom, l'email et le mot de passe (6 caractères min.)." },
      { status: 400 }
    );
  }

  const { fullName, email, password, role } = parsed.data;

  // Only the sole super admin can create another admin
  if (role === "admin" && user.email?.toLowerCase() !== SUPER_ADMIN_EMAIL) {
    return NextResponse.json(
      { error: "Seul l'administrateur principal peut créer un administrateur." },
      { status: 403 }
    );
  }

  const { data: created, error: createError } =
    await serviceClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName.trim() },
    });

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message || "Impossible de créer ce compte." },
      { status: 400 }
    );
  }

  if (role === "admin") {
    await serviceClient
      .from("shop_admins")
      .insert({ user_id: created.user.id });
  }

  return NextResponse.json({
    user: {
      id: created.user.id,
      email: created.user.email || email,
      fullName: fullName.trim(),
      createdAt: created.user.created_at,
      isAdmin: role === "admin",
      isSuperAdmin: false,
    },
  });
}

export async function PATCH(request: Request) {
  const { user, isAdmin } = await getAuthContext();
  if (!user || !isAdmin || user.email?.toLowerCase() !== SUPER_ADMIN_EMAIL) {
    return NextResponse.json(
      { error: "Seul l'administrateur principal peut modifier les rôles." },
      { status: 403 }
    );
  }

  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY requis." },
      { status: 500 }
    );
  }

  const body = await request.json();
  const parsed = toggleAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const { userId, makeAdmin } = parsed.data;

  // Protect super admin from ever being revoked
  const { data: targetData } = await serviceClient.auth.admin.getUserById(userId);
  if (targetData.user?.email?.toLowerCase() === SUPER_ADMIN_EMAIL && !makeAdmin) {
    return NextResponse.json(
      { error: "Impossible de retirer les droits de l'administrateur principal." },
      { status: 400 }
    );
  }

  if (makeAdmin) {
    await serviceClient
      .from("shop_admins")
      .upsert({ user_id: userId });
  } else {
    await serviceClient
      .from("shop_admins")
      .delete()
      .eq("user_id", userId);
  }

  return NextResponse.json({ ok: true, userId, isAdmin: makeAdmin });
}
