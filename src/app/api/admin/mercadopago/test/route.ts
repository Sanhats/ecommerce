import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import { getMercadoPagoSettings, testMercadoPagoConnection } from "@/lib/payments/mercadopago";

export async function POST() {
  try {
    const context = await getAdminContext();
    if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
    if (!["owner", "admin"].includes(context.role)) return NextResponse.json({ error: "No tenés permisos para probar pagos" }, { status: 403 });
    const settings = await getMercadoPagoSettings(context.storeId);
    if (!settings) return NextResponse.json({ error: "Todavía no hay una configuración de Mercado Pago" }, { status: 400 });
    await testMercadoPagoConnection(settings);
    const testedAt = new Date().toISOString();
    const { error } = await createAdminClient().from("store_payment_settings").update({ last_tested_at: testedAt, updated_at: testedAt }).eq("store_id", context.storeId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, tested_at: testedAt });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo probar la conexión" }, { status: 400 });
  }
}
