import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await request.formData();
  const file = form.get("file");
  const variantId = String(form.get("variant_id") || "").trim() || null;
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  if (!(file instanceof File) || !file.type.startsWith("image/")) return NextResponse.json({ error: "Seleccioná una imagen válida" }, { status: 400 });
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${id}/${crypto.randomUUID()}.${extension}`;
  const supabase = createAdminClient();
  const { data: product } = await supabase.from("products").select("id").eq("id", id).eq("store_id", context.storeId).maybeSingle();
  if (!product) return NextResponse.json({ error: "Producto no encontrado en tu tienda" }, { status: 404 });
  if (variantId) {
    const { data: variant } = await supabase.from("product_variants").select("id, products!inner(store_id)").eq("id", variantId).eq("products.store_id", context.storeId).maybeSingle();
    if (!variant) return NextResponse.json({ error: "Variante inválida" }, { status: 400 });
  }
  const { error: uploadError } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 400 });
  const { data: publicUrl } = supabase.storage.from("product-images").getPublicUrl(path);
  const { data, error } = await supabase.from("product_images").insert({ product_id: id, variant_id: variantId, url: publicUrl.publicUrl, alt_text: file.name }).select("id, url, alt_text, variant_id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ image: data }, { status: 201 });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const imageId = new URL(request.url).searchParams.get("image_id");
  if (!imageId) return NextResponse.json({ error: "Imagen inválida" }, { status: 400 });
  const supabase = createAdminClient();
  const { data: image } = await supabase.from("product_images").select("id").eq("id", imageId).eq("product_id", id).eq("products.store_id", context.storeId).maybeSingle();
  if (!image) return NextResponse.json({ error: "Imagen no encontrada" }, { status: 404 });
  const { error } = await supabase.from("product_images").delete().eq("id", imageId).eq("product_id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const body = await request.json();
  const imageIds = Array.isArray(body.image_ids) ? body.image_ids : [];
  const supabase = createAdminClient();
  const { data: product } = await supabase.from("products").select("id").eq("id", id).eq("store_id", context.storeId).maybeSingle();
  if (!product || !imageIds.length) return NextResponse.json({ error: "Producto o imágenes inválidas" }, { status: 400 });
  for (const [sort_order, imageId] of imageIds.entries()) {
    const { error } = await supabase.from("product_images").update({ sort_order }).eq("id", imageId).eq("product_id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
