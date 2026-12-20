import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/supabase/server";

const registerSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(6),
  city: z.string().min(2),
  country: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Veuillez remplir correctement tous les champs (mot de passe 6 caractères min.)." },
        { status: 400 }
      );
    }

    const serviceClient = createServiceRoleClient();
    if (!serviceClient) {
      return NextResponse.json({ fallbackClientSignup: true });
    }

    const { fullName, phone, city, country, email, password } = parsed.data;
    const cleanEmail = email.trim().toLowerCase();

    const { data: created, error: createError } =
      await serviceClient.auth.admin.createUser({
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          country: country.trim(),
        },
      });

    if (createError || !created.user) {
      const msg = createError?.message?.toLowerCase().includes("already")
        ? "Un compte existe déjà avec cette adresse email. Connectez-vous."
        : createError?.message || "Impossible de créer le compte.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    await serviceClient.from("shop_profiles").upsert({
      user_id: created.user.id,
      full_name: fullName.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      city: city.trim(),
      country: country.trim(),
    });

    return NextResponse.json({ created: true, userId: created.user.id });
  } catch {
    return NextResponse.json(
      { error: "Erreur lors de l'inscription. Réessayez." },
      { status: 500 }
    );
  }
}
