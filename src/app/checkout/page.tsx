import { getAuthContext } from "@/lib/supabase/server";
import { isStripeConfigured } from "@/lib/stripe";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const metadata = {
  title: "Paiement — VoltTech",
};

export default async function CheckoutPage() {
  const { user } = await getAuthContext();

  return (
    <CheckoutClient
      stripeConfigured={isStripeConfigured()}
      user={
        user
          ? {
              id: user.id,
              email: user.email || "",
              name: user.user_metadata?.full_name || "",
            }
          : null
      }
    />
  );
}
