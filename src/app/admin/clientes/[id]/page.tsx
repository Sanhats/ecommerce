import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import CustomerDetail from "./customer-detail";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const context = await getAdminContext();
  if (!context) return null;
  const { data: customer } = await createAdminClient().from("customers").select("id, full_name, email, phone, notes, created_at, orders(id, order_number, total, status, created_at)").eq("id", id).eq("store_id", context.storeId).single();
  if (!customer) notFound();
  return <main className="admin-shell"><div className="back-link"><Link href="/admin/clientes">← Volver a clientes</Link></div><header className="admin-header"><span className="eyebrow">Cliente</span><h1>{customer.full_name}</h1></header><CustomerDetail customer={customer} /></main>;
}
