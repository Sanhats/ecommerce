import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store-header";
import StoreFooter from "@/components/store-footer";
import CatalogScrollBanner from "@/components/catalog-scroll-banner";

type Collection = { id: string; name: string; slug: string; description: string | null };
type CollectionLink = { products: { name: string; slug: string; product_images: { url: string; alt_text: string | null }[] } | { name: string; slug: string; product_images: { url: string; alt_text: string | null }[] }[] | null };

export default async function CollectionsPage() {
  const supabase = await createClient();
  const [{ data: collections }, { data: links }] = await Promise.all([
    supabase.from("collections").select("id, name, slug, description").eq("is_active", true).order("created_at", { ascending: false }),
    supabase.from("product_collections").select("collection_id, products!inner(name, slug, product_images(url, alt_text))").eq("products.status", "active"),
  ]);
  const activeCollections = (collections || []) as Collection[];
  const collectionLinks = (links || []) as (CollectionLink & { collection_id: string })[];
  const bannerImage = collectionLinks.map(item => (Array.isArray(item.products) ? item.products[0] : item.products)?.product_images?.[0]).find(image => image?.url);
  return <main className="store-shell catalog-page collections-page"><StoreHeader /><CatalogScrollBanner label="" title="Colecciones que hablan de vos." image={bannerImage?.url} alt={bannerImage?.alt_text || "Colecciones Lunora"} /><section className="collections-index-grid">{activeCollections.map(collection => { const link = collectionLinks.find(item => item.collection_id === collection.id); const product = link ? (Array.isArray(link.products) ? link.products[0] : link.products) : null; const image = product?.product_images?.[0]; return <Link className="collection-index-card" href={`/tienda/coleccion/${collection.slug}`} key={collection.id}><div>{image?.url ? <img src={image.url} alt={image.alt_text || collection.name} /> : <span>Sin imagen</span>}</div><small>Colección</small><h2>{collection.name}</h2>{collection.description && <p>{collection.description}</p>}<b className="collection-index-cta">Ver colección</b></Link>; })}</section><StoreFooter /></main>;
}
