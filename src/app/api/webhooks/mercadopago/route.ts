import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMercadoPagoOrder, getMercadoPagoSettings, verifyMercadoPagoSignature } from "@/lib/payments/mercadopago";

function paymentState(payload: { status?: string; status_detail?: string; transactions?: { payments?: { status?: string; status_detail?: string }[] } }) {
  const payment = payload.transactions?.payments?.[0];
  const status = payment?.status || payload.status || "pending";
  const detail = payment?.status_detail || payload.status_detail || status;
  if (status === "approved" || payload.status === "processed") return { status: "paid" as const, detail };
  if (["rejected", "cancelled", "canceled", "failed", "expired"].includes(status)) return { status: "failed" as const, detail };
  return { status: "pending" as const, detail };
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const dataId = String(body?.data?.id || new URL(request.url).searchParams.get("data.id") || "");
    if (!dataId) return NextResponse.json({ received: true });
    const supabase = createAdminClient();
    const { data: order } = await supabase.from("orders").select("id, store_id, status, payment_status").eq("provider_order_id", dataId).maybeSingle();
    if (!order) return NextResponse.json({ received: true });
    const settings = await getMercadoPagoSettings(order.store_id);
    if (!settings) return NextResponse.json({ error: "Configuración de Mercado Pago no encontrada" }, { status: 500 });
    if (settings.webhook_secret) {
      const valid = verifyMercadoPagoSignature({ secret: settings.webhook_secret, signature: request.headers.get("x-signature"), requestId: request.headers.get("x-request-id"), dataId });
      if (!valid) return NextResponse.json({ error: "Firma de webhook inválida" }, { status: 401 });
    } else if (settings.environment === "production") {
      return NextResponse.json({ error: "Falta configurar la firma secreta del webhook" }, { status: 500 });
    }
    const providerOrder = await getMercadoPagoOrder(settings, dataId);
    const result = paymentState(providerOrder);
    if (result.status === "paid" && order.payment_status !== "paid") {
      const { error: fulfillError } = await supabase.rpc("fulfill_order_stock", { target_order_id: order.id });
      if (fulfillError) return NextResponse.json({ error: fulfillError.message }, { status: 500 });
      const { error } = await supabase.from("orders").update({ payment_status: "paid", payment_status_detail: result.detail, status: order.status === "cancelled" ? "confirmed" : "confirmed", paid_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", order.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else if (result.status === "failed" && order.payment_status !== "paid") {
      await supabase.rpc("release_order_stock", { target_order_id: order.id });
      const { error } = await supabase.from("orders").update({ payment_status: "failed", payment_status_detail: result.detail, status: "cancelled", updated_at: new Date().toISOString() }).eq("id", order.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else if (order.payment_status !== "paid" && order.payment_status !== "failed") {
      const { error } = await supabase.from("orders").update({ payment_status: "pending", payment_status_detail: result.detail, updated_at: new Date().toISOString() }).eq("id", order.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo procesar el webhook" }, { status: 500 });
  }
}
