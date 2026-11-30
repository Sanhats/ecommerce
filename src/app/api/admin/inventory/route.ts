import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const variantId = String(body.variant_id || "").trim(), locationId = String(body.location_id || "").trim(), quantity = Number(body.quantity);
    if (!variantId || !locationId || !Number.isInteger(quantity) || quantity < 0) return NextResponse.json({ error: "variante, ubicación y cantidad válida son obligatorios" }, { status: 400 });
    const supabase = createAdminClient();
    const context = await getAdminContext();
    if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
    const [{ data: variant }, { data: location }] = await Promise.all([
      supabase.from("product_variants").select("id, products!inner(store_id)").eq("id", variantId).eq("products.store_id", context.storeId).maybeSingle(),
      supabase.from("locations").select("id").eq("id", locationId).eq("store_id", context.storeId).maybeSingle(),
    ]);
    if (!variant || !location) return NextResponse.json({ error: "La variante o ubicación no pertenecen a tu tienda" }, { status: 403 });
    const { data: current } = await supabase.from("inventory").select("quantity").eq("variant_id", variantId).eq("location_id", locationId).maybeSingle();
    const { data, error } = await supabase.from("inventory").upsert({ variant_id: variantId, location_id: locationId, quantity, reserved_quantity: 0, updated_at: new Date().toISOString() }).select("variant_id, location_id, quantity, reserved_quantity").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const difference = quantity - (current?.quantity || 0);
    if (difference !== 0) await supabase.from("stock_movements").insert({ variant_id: variantId, location_id: locationId, type: "adjustment", quantity: difference, notes: "Ajuste desde el panel" });
    return NextResponse.json({ inventory: data }, { status: 200 });
  } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }); }
}
