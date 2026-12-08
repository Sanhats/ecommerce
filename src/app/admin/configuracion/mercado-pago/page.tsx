import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import MercadoPagoForm from "./mercado-pago-form";

export default async function MercadoPagoPage() {
  const context = await getAdminContext();
  if (!context || !["owner", "admin"].includes(context.role)) return null;
  const { data } = await createAdminClient().from("store_payment_settings").select("environment, is_active, last_tested_at, access_token_encrypted, webhook_secret_encrypted").eq("store_id", context.storeId).maybeSingle();
  return <main className="admin-shell admin-settings-page"><MercadoPagoForm initial={{ environment: data?.environment || "test", is_active: Boolean(data?.is_active), last_tested_at: data?.last_tested_at || null, has_access_token: Boolean(data?.access_token_encrypted), has_webhook_secret: Boolean(data?.webhook_secret_encrypted) }} /></main>;
}
