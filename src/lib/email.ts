import { formatPrice } from "@/lib/format";

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

async function sendResendEmail(payload: EmailPayload): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Kanakomo Beauté <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(`[Email skipped - RESEND_API_KEY not set] To: ${payload.to} | ${payload.subject}`);
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      console.error("Resend email error:", await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Resend network error:", err);
    return false;
  }
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  totalCents: number;
  currency?: string;
}) {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://www.luxebeaute-diverscosmetique-kanakomo.com";
  return sendResendEmail({
    to: params.to,
    subject: `Confirmation de votre commande ${params.orderNumber} — Kanakomo Beauté`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #18181b;">
        <h1 style="color: #d97706;">Kanakomo Beauté</h1>
        <h2>Merci pour votre commande, ${params.customerName} !</h2>
        <p>Votre paiement a bien été validé. Nous préparons actuellement votre colis.</p>
        <div style="background: #f4f4f5; padding: 16px; border-radius: 12px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Numéro de commande :</strong> ${params.orderNumber}</p>
          <p style="margin: 8px 0 0;"><strong>Total TTC :</strong> ${formatPrice(params.totalCents, params.currency || "EUR")}</p>
        </div>
        <p><a href="${appUrl}/account" style="display:inline-block;background:#f97316;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Suivre ma commande</a></p>
      </div>
    `,
  });
}

export async function sendShippingNotificationEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  carrier: string;
  trackingNumber: string;
}) {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://www.luxebeaute-diverscosmetique-kanakomo.com";
  return sendResendEmail({
    to: params.to,
    subject: `Votre commande ${params.orderNumber} est expédiée — Kanakomo Beauté`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #18181b;">
        <h1 style="color: #d97706;">Kanakomo Beauté</h1>
        <h2>Bonne nouvelle ${params.customerName}, votre colis est en route !</h2>
        <div style="background: #f4f4f5; padding: 16px; border-radius: 12px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Commande :</strong> ${params.orderNumber}</p>
          <p style="margin: 8px 0 0;"><strong>Transporteur :</strong> ${params.carrier}</p>
          <p style="margin: 8px 0 0;"><strong>Numéro de suivi :</strong> ${params.trackingNumber}</p>
        </div>
        <p><a href="${appUrl}/account" style="display:inline-block;background:#f97316;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Voir mon suivi client</a></p>
      </div>
    `,
  });
}
