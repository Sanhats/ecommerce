import { createAdminClient } from "@/lib/supabase/admin";
import TeamManager from "./team-manager";

export default async function TeamPage() {
  const supabase = createAdminClient();
  const [{ data: stores }, { data: memberships }] = await Promise.all([
    supabase.from("stores").select("id, name, slug").order("name"),
    supabase.from("store_members").select("store_id, user_id, role, created_at, stores(name)").order("created_at", { ascending: false }),
  ]);
  const { data: users } = await supabase.auth.admin.listUsers({ perPage: 200 });
  return <main className="admin-shell"><header className="admin-header"><span className="eyebrow">Negocio</span><h1>Equipo y permisos</h1><p>Asociá usuarios a tiendas y definí qué puede hacer cada rol.</p></header><TeamManager stores={stores || []} memberships={memberships || []} users={(users?.users || []).map(user => ({ id: user.id, email: user.email || "", name: user.user_metadata?.full_name || user.email || "Usuario" }))} /></main>;
}
