import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  if (query.length < 2) return NextResponse.json({ products: [], orders: [], customers: [] });

  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });

  const supabase = createAdminClient();
  const pattern = `%${query}%`;
  const orderFilter = /^\d+$/.test(query) ? `customer_email.ilike.${pattern},order_number.eq.${query}` : `customer_email.ilike.${pattern}`;
  const [{ data: products }, { data: orders }, { data: customers }] = await Promise.all([
    supabase.from("products").select("id, name, slug, status, product_variants(id, sku, price)").eq("store_id", context.storeId).or(`name.ilike.${pattern},brand.ilike.${pattern},slug.ilike.${pattern}`).limit(6),
    supabase.from("orders").select("id, order_number, status, total, customer_email, customers(full_name)").eq("store_id", context.storeId).or(orderFilter).limit(6),
    supabase.from("customers").select("id, full_name, email, phone").eq("store_id", context.storeId).or(`full_name.ilike.${pattern},email.ilike.${pattern},phone.ilike.${pattern}`).limit(6),
  ]);

  const skuProducts = products || [];
  const { data: skuMatches } = await supabase.from("product_variants").select("product_id, products!inner(store_id)").eq("products.store_id", context.storeId).ilike("sku", pattern).limit(6);
  const skuIds = (skuMatches || []).map(item => item.product_id).filter(Boolean);
  const missingSkuIds = skuIds.filter(id => !skuProducts.some(product => product.id === id));
  let extraProducts: typeof products = [];
  if (missingSkuIds.length) {
    const result = await supabase.from("products").select("id, name, slug, status, product_variants(id, sku, price)").eq("store_id", context.storeId).in("id", missingSkuIds);
    extraProducts = result.data;
  }

  return NextResponse.json({ products: [...skuProducts, ...(extraProducts || [])].slice(0, 8), orders: orders || [], customers: customers || [] });
}
