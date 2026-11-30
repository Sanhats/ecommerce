import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import CustomersList from "./customers-list";

export default async function CustomersPage() {
  const context = await getAdminContext();
  if (!context) return null;
  const { data: customers } = await createAdminClient().from("customers").select("id, full_name, email, phone, notes, created_at, orders(id, total, status, created_at)").eq("store_id", context.storeId).order("created_at", { ascending: false });
  return <main className="admin-shell"><CustomersList customers={customers || []} /></main>;
}
