import { PaymentCallback } from "@/components/student/payment-callback";

type Props = { searchParams: Promise<{ reference?: string; trxref?: string }> };

export default async function PaymentCallbackPage({ searchParams }: Props) {
  const params = await searchParams;
  return <PaymentCallback reference={params.reference || params.trxref || ""} />;
}
