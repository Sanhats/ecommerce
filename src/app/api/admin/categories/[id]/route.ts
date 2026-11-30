import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const { id } = await params;
  const body = await request.json();
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  const { data, error } = await createAdminClient().from("categories").update({ name, description: body.description || null }).eq("id", id).eq("store_id", context.storeId).select("id, name, slug, description").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ category: data });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const { id } = await params;
  const { error } = await createAdminClient().from("categories").delete().eq("id", id).eq("store_id", context.storeId);
  if (error) return NextResponse.json({ error: "No se puede eliminar una categoría con productos asociados" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
