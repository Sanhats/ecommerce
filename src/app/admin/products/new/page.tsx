import { createAdminClient } from "@/lib/supabase/admin";
import ProductForm from "./product-form";
import { getAdminContext } from "@/lib/admin/access";

export default async function NewProductPage() {
  const context = await getAdminContext();
  if (!context) return null;
  const { data: categories } = await createAdminClient().from("categories").select("id, name").eq("store_id", context.storeId).order("sort_order");
  return <main className="admin-shell admin-form-page admin-product-page"><ProductForm categories={categories || []} /></main>;
}
