import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import OrdersList from "./orders-list";

export default async function OrdersPage() {
  const context = await getAdminContext();
  if (!context) return null;
  const { data: orders } = await createAdminClient().from("orders").select("id, order_number, status, payment_status, fulfillment_method, total, currency, customer_email, created_at, customers(full_name)").eq("store_id", context.storeId).order("created_at", { ascending: false });
  return <main className="admin-shell"><OrdersList orders={orders || []} /></main>;
}
