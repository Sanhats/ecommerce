import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import CollectionForm from "./collection-form";
export default async function CollectionsPage() { const context = await getAdminContext(); if (!context) return null; const { data: collections } = await createAdminClient().from("collections").select("id, name, slug, description, is_active").eq("store_id", context.storeId).order("created_at", { ascending: false }); return <main className="admin-shell"><CollectionForm collections={collections || []} /></main>; }
