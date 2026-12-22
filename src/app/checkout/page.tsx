import { getAuthContext } from "@/lib/supabase/server";
import { isStripeConfigured } from "@/lib/stripe";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const metadata = {
  title: "Paiement Sécurisé",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const { user } = await getAuthContext();
  const mobileMoneyConfigured = Boolean(
    process.env.CINETPAY_API_KEY?.trim() && process.env.CINETPAY_SITE_ID?.trim()
  );

  return (
    <CheckoutClient
      stripeConfigured={isStripeConfigured()}
      mobileMoneyConfigured={mobileMoneyConfigured}
      user={
        user
          ? {
              id: user.id,
              email: user.email || "",
              name: user.user_metadata?.full_name || "",
              phone: user.user_metadata?.phone || "",
            }
          : null
      }
    />
  );
}
