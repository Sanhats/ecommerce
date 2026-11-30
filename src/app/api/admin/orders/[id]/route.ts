import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

const allowed = ["pending", "confirmed", "preparing", "shipped", "completed", "cancelled", "refunded"];
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await request.json();
    if (!allowed.includes(body.status)) return NextResponse.json({ error: "Estado de pedido inválido" }, { status: 400 });
    if (body.fulfillment_method && !["showroom", "pickup", "shipping"].includes(body.fulfillment_method)) return NextResponse.json({ error: "Método de entrega inválido" }, { status: 400 });
    const supabase = createAdminClient();
    const context = await getAdminContext();
    if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
    const { data: current } = await supabase.from("orders").select("status").eq("id", id).eq("store_id", context.storeId).single();
    const { data, error } = await supabase.from("orders").update({ status: body.status, payment_status: body.payment_status || undefined, fulfillment_method: body.fulfillment_method || undefined, updated_at: new Date().toISOString() }).eq("id", id).eq("store_id", context.storeId).select("id, order_number, status, payment_status, fulfillment_method").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (body.status === "cancelled" && current?.status !== "cancelled") await supabase.rpc("release_order_stock", { target_order_id: id });
    if (body.status === "completed" && current?.status !== "completed") {
      const { error: fulfillmentError } = await supabase.rpc("fulfill_order_stock", { target_order_id: id });
      if (fulfillmentError) { await supabase.from("orders").update({ status: current?.status || "pending", updated_at: new Date().toISOString() }).eq("id", id).eq("store_id", context.storeId); return NextResponse.json({ error: "No se pudo descontar el stock del pedido" }, { status: 409 }); }
    }
    return NextResponse.json({ order: data });
  } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }); }
}
