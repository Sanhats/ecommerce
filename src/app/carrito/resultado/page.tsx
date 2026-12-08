import StoreFooter from "@/components/store-footer";
import StoreHeader from "@/components/store-header";
import PaymentResult from "./payment-result";

export default async function PaymentResultPage({ searchParams }: { searchParams: Promise<{ status?: string; order_id?: string }> }) {
  const params = await searchParams;
  return <main className="store-shell cart-page payment-result-page"><StoreHeader /><PaymentResult status={params.status || "pending"} orderId={params.order_id || ""} /><StoreFooter /></main>;
}
