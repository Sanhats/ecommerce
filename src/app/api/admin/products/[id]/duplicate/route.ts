import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const { id } = await params;
  const supabase = createAdminClient();
  const { data: source } = await supabase.from("products").select("id, store_id, category_id, name, description, brand, gender, product_variants(sku, price, compare_at_price, stock_quantity, is_active), product_images(url, alt_text, variant_id)").eq("id", id).eq("store_id", context.storeId).single();
  if (!source) return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  const { data: product, error } = await supabase.from("products").insert({ store_id: context.storeId, category_id: source.category_id, name: `${source.name} (copia)`, slug: `${source.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-copia-${Date.now().toString(36)}`, description: source.description, brand: source.brand, gender: source.gender, status: "draft" }).select("id, name, status").single();
  if (error || !product) return NextResponse.json({ error: error?.message || "No se pudo duplicar" }, { status: 400 });
  const variantMap = new Map<string, string>();
  for (const variant of source.product_variants || []) { const result = await supabase.from("product_variants").insert({ product_id: product.id, sku: `${variant.sku}-COPY-${Date.now().toString(36).slice(-4)}`, price: variant.price, compare_at_price: variant.compare_at_price, stock_quantity: 0, is_active: variant.is_active }).select("id").single(); if (result.data) variantMap.set(String(variant.sku), result.data.id); }
  for (const image of source.product_images || []) await supabase.from("product_images").insert({ product_id: product.id, url: image.url, alt_text: image.alt_text });
  return NextResponse.json({ product }, { status: 201 });
}
