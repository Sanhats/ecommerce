import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";
import CategoryForm from "./category-form";
export default async function CategoriesPage() { const context = await getAdminContext(); if (!context) return null; const { data: categories } = await createAdminClient().from("categories").select("id, name, slug, description").eq("store_id", context.storeId).order("sort_order"); return <main className="admin-shell"><CategoryForm categories={categories || []} /></main>; }
