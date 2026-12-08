import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store-header";
import StoreFooter from "@/components/store-footer";
import CatalogScrollBanner from "@/components/catalog-scroll-banner";
import CatalogBrowser from "../catalog-browser";
const productsBannerImage = "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=2000&q=85";
export default async function AllProductsPage() { const supabase = await createClient(); const [{ data: products }, { data: categories }, { data: collections }] = await Promise.all([supabase.from("products").select("id, name, slug, brand, gender, category_id, product_variants(id, sku, price), product_images(url, alt_text), product_collections(collection_id)").eq("status", "active").order("created_at", { ascending: false }), supabase.from("categories").select("id, name, slug").order("sort_order"), supabase.from("collections").select("id, name, slug").eq("is_active", true).order("created_at", { ascending: false })]); return <main className="store-shell catalog-page products-catalog"><StoreHeader /><CatalogScrollBanner label="Selección Lunora" title="Piezas para vivirlas." image={productsBannerImage} alt="Showroom de moda femenina" /><div className="store-browser"><CatalogBrowser products={products || []} categories={categories || []} collections={collections || []} /></div><StoreFooter /></main>; }
