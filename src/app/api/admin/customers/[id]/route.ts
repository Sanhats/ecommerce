import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const body = await request.json();
  const full_name = String(body.full_name || "").trim();
  if (!full_name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  const email = String(body.email || "").trim().toLowerCase() || null;
  const phone = String(body.phone || "").trim() || null;
  const supabase = createAdminClient();
  if (email) {
    const { data: duplicateEmail } = await supabase.from("customers").select("id").eq("store_id", context.storeId).neq("id", id).ilike("email", email).maybeSingle();
    if (duplicateEmail) return NextResponse.json({ error: "Ya existe otro cliente con ese correo electrónico" }, { status: 409 });
  }
  if (phone) {
    const { data: duplicatePhone } = await supabase.from("customers").select("id").eq("store_id", context.storeId).neq("id", id).eq("phone", phone).maybeSingle();
    if (duplicatePhone) return NextResponse.json({ error: "Ya existe otro cliente con ese número de teléfono" }, { status: 409 });
  }
  const { data, error } = await supabase.from("customers").update({ full_name, email, phone, notes: body.notes || null, updated_at: new Date().toISOString() }).eq("id", id).eq("store_id", context.storeId).select("id, full_name, email, phone, notes").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ customer: data });
}
