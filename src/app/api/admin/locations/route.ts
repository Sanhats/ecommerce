import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const context = await getAdminContext();
    if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
    const name = String(body.name || "").trim();
    if (!name) return NextResponse.json({ error: "El nombre es obligatorio" }, { status: 400 });
    const { data, error } = await createAdminClient().from("locations").insert({ store_id: context.storeId, name, type: body.type || "showroom", address: body.address || null }).select("id, name, type, address").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ location: data }, { status: 201 });
  } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }); }
}

export async function GET(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Autenticación requerida" }, { status: 401 });
  const { data, error } = await createAdminClient().from("locations").select("id, name, type, address").eq("store_id", context.storeId).order("name");
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ locations: data });
}
