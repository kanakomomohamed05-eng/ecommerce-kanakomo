import { UnifiedPayPortalClient } from "@/components/checkout/UnifiedPayPortalClient";

export const metadata = {
  title: "Finaliser le paiement — Kanakomo Beauté",
};

export default async function UnifiedPayPortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{
    channel?: string;
    amount?: string;
    currency?: string;
  }>;
}) {
  const { orderNumber } = await params;
  const { channel, amount, currency } = await searchParams;

  return (
    <UnifiedPayPortalClient
      orderNumber={decodeURIComponent(orderNumber)}
      channel={channel || "ORANGE_MONEY"}
      amount={Number(amount) || 0}
      currency={(currency || "XOF").toUpperCase()}
    />
  );
}
