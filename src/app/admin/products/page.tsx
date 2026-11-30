import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import ProductList from "./product-list";

export default async function ProductsPage() {
  const context = await getAdminContext();
  if (!context) return null;
  const { data: products } = await createAdminClient().from("products").select("id, name, brand, gender, status, created_at, product_variants(id, sku, price, stock_quantity, reserved_quantity)").eq("store_id", context.storeId).order("created_at", { ascending: false });
  return <main className="admin-shell"><header className="admin-header"><h1>Productos</h1></header><div className="admin-actions"><Link className="button" href="/admin/products/new">Nuevo producto</Link><Link className="button secondary" href="/admin/products/import">Importar CSV</Link></div><ProductList products={products || []} /></main>;
}
