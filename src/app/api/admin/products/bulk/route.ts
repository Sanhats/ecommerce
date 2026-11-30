import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function PATCH(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const body = await request.json();
  const updates = Array.isArray(body.updates) ? body.updates : [];
  if (!updates.length) return NextResponse.json({ error: "No hay cambios para guardar" }, { status: 400 });
  const supabase = createAdminClient();
  const ids = updates.map((item: { variant_id?: string }) => item.variant_id).filter(Boolean);
  const { data: variants } = await supabase.from("product_variants").select("id, stock_quantity, products!inner(store_id)").in("id", ids).eq("products.store_id", context.storeId);
  if (!variants || variants.length !== ids.length) return NextResponse.json({ error: "Una variante no pertenece a tu tienda" }, { status: 403 });
  for (const item of updates) {
    const stock = item.stock_quantity === undefined ? undefined : Number(item.stock_quantity);
    const price = item.price === undefined ? undefined : Number(item.price);
    if ((stock !== undefined && (!Number.isInteger(stock) || stock < 0)) || (price !== undefined && (!Number.isFinite(price) || price < 0))) return NextResponse.json({ error: "Stock o precio inválido" }, { status: 400 });
    const { error } = await supabase.from("product_variants").update({ ...(stock === undefined ? {} : { stock_quantity: stock }), ...(price === undefined ? {} : { price }) }).eq("id", item.variant_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
