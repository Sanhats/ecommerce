import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const orderId = new URL(request.url).searchParams.get("order_id");
  if (!orderId) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 400 });
  const { data, error } = await createAdminClient().from("orders").select("id, order_number, status, payment_status, payment_status_detail, total, currency").eq("id", orderId).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  return NextResponse.json({ order: data });
}
