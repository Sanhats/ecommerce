import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptSecret } from "@/lib/payments/mercadopago";
import { getAdminContext } from "@/lib/admin/access";

function canManage(role: string) {
  return role === "owner" || role === "admin";
}

export async function PATCH(request: Request) {
  try {
    const context = await getAdminContext();
    if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
    if (!canManage(context.role)) return NextResponse.json({ error: "No tenés permisos para configurar pagos" }, { status: 403 });
    const body = await request.json();
    const environment = body.environment === "production" ? "production" : "test";
    const accessToken = typeof body.access_token === "string" ? body.access_token.trim() : "";
    const webhookSecret = typeof body.webhook_secret === "string" ? body.webhook_secret.trim() : "";
    const supabase = createAdminClient();
    const { data: current } = await supabase.from("store_payment_settings").select("access_token_encrypted, webhook_secret_encrypted").eq("store_id", context.storeId).maybeSingle();
    if (body.is_active && !accessToken && !current?.access_token_encrypted) return NextResponse.json({ error: "Ingresá el Access Token antes de activar Mercado Pago" }, { status: 400 });
    const values: Record<string, unknown> = {
      store_id: context.storeId,
      provider: "mercadopago",
      environment,
      is_active: Boolean(body.is_active),
      updated_at: new Date().toISOString(),
    };
    if (accessToken) values.access_token_encrypted = encryptSecret(accessToken);
    if (webhookSecret) values.webhook_secret_encrypted = encryptSecret(webhookSecret);
    const { data, error } = await supabase.from("store_payment_settings").upsert(values, { onConflict: "store_id" }).select("environment, is_active, last_tested_at, access_token_encrypted, webhook_secret_encrypted").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ settings: { environment: data.environment, is_active: data.is_active, last_tested_at: data.last_tested_at, has_access_token: Boolean(data.access_token_encrypted), has_webhook_secret: Boolean(data.webhook_secret_encrypted) } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo guardar la configuración" }, { status: 500 });
  }
}
