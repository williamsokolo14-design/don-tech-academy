import { PaymentCallback } from "@/components/student/payment-callback";
import { requireRole } from "@/lib/auth/authorization";

type Props = { searchParams: Promise<{ reference?: string; trxref?: string }> };

export default async function PaymentCallbackPage({ searchParams }: Props) {
  await requireRole(["student"]);
  const params = await searchParams;
  return <PaymentCallback reference={params.reference || params.trxref || ""} />;
}
