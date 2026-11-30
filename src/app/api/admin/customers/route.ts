import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const body = await request.json();
  const full_name = String(body.full_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase() || null;
  const phone = String(body.phone || "").trim() || null;
  if (!full_name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
  const supabase = createAdminClient();
  if (email) {
    const { data: duplicateEmail } = await supabase.from("customers").select("id").eq("store_id", context.storeId).ilike("email", email).maybeSingle();
    if (duplicateEmail) return NextResponse.json({ error: "Ya existe un cliente con ese correo electrónico" }, { status: 409 });
  }
  if (phone) {
    const { data: duplicatePhone } = await supabase.from("customers").select("id").eq("store_id", context.storeId).eq("phone", phone).maybeSingle();
    if (duplicatePhone) return NextResponse.json({ error: "Ya existe un cliente con ese número de teléfono" }, { status: 409 });
  }
  const { data, error } = await supabase.from("customers").insert({ store_id: context.storeId, full_name, email, phone, notes: body.notes || null }).select("id, full_name, email, phone, notes, created_at").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ customer: data }, { status: 201 });
}
