import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AdminRole = "owner" | "admin" | "seller" | "warehouse";

export type AdminContext = {
  user: { id: string; email?: string | null };
  storeId: string;
  role: AdminRole;
};

/** Resolves the authenticated user's active store before any admin query. */
export async function getAdminContext(): Promise<AdminContext | null> {
  const authClient = await createClient();
  const { data: { user } } = await authClient.auth.getUser();
  if (!user) return null;

  const { data: membership } = await createAdminClient()
    .from("store_members")
    .select("store_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) return null;
  return {
    user: { id: user.id, email: user.email },
    storeId: membership.store_id,
    role: membership.role as AdminRole,
  };
}

export async function requireAdminContext() {
  const context = await getAdminContext();
  if (!context) throw new Error("ADMIN_CONTEXT_REQUIRED");
  return context;
}
