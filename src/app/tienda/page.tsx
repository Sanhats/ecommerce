import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store-header";
import ScrollReveal from "@/components/scroll-reveal";
import StoreFooter from "@/components/store-footer";
import Hero3D from "@/components/hero-3d";

type StoreCategory = { name: string; slug: string; image: string };
type StoreCollection = { name: string; slug: string; description: string | null; image: string };
type HomeProduct = { id: string; name: string; slug: string; product_variants: { price: number }[]; product_images: { url: string; alt_text: string | null }[] };

const categoryArtwork: Record<string, string> = {
  vestidos: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900",
  tops: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=900",
  pantalones: "https://images.unsplash.com/photo-1506629905607-d9c297d29f98?w=900",
  accesorios: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900",
  "accesorios-reales": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900",
};

const collectionArtwork: Record<string, string> = {
  "primavera-verano-2026": "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200",
  "nuevos-ingresos": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200",
  "esenciales-de-verano": "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=1200",
  "looks-de-fiesta": "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=1200",
};

const fallbackProductArtwork = [
  "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=900",
  "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=900",
  "https://images.unsplash.com/photo-1506629905607-d9c297d29f98?w=900",
  "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900",
];

const fallbackCategories: StoreCategory[] = [
  { name: "Vestidos", slug: "vestidos", image: categoryArtwork.vestidos },
  { name: "Tops", slug: "tops", image: categoryArtwork.tops },
  { name: "Pantalones", slug: "pantalones", image: categoryArtwork.pantalones },
  { name: "Accesorios", slug: "accesorios", image: categoryArtwork.accesorios },
];

const fallbackCollections: StoreCollection[] = [
  { name: "Primavera Verano 2026", slug: "primavera-verano-2026", description: "Una selección liviana y luminosa para la temporada cálida.", image: collectionArtwork["primavera-verano-2026"] },
  { name: "Nuevos ingresos", slug: "nuevos-ingresos", description: "Las piezas que recién llegan al showroom.", image: collectionArtwork["nuevos-ingresos"] },
  { name: "Esenciales de verano", slug: "esenciales-de-verano", description: "Básicos frescos para armar looks todos los días.", image: collectionArtwork["esenciales-de-verano"] },
  { name: "Looks de fiesta", slug: "looks-de-fiesta", description: "Texturas y siluetas para celebrar las noches cálidas.", image: collectionArtwork["looks-de-fiesta"] },
];

function cleanSlug(slug: string) { return slug.replace(/^categoria\//, "").replace(/^coleccion\//, ""); }

export default async function StorePage() {
  const supabase = await createClient();
  const [{ data: databaseCollections }, { data: databaseProducts }] = await Promise.all([
    supabase.from("collections").select("name, slug, description").eq("is_active", true).order("created_at", { ascending: false }),
    supabase.from("products").select("id, name, slug, product_variants(price), product_images(url, alt_text)").eq("status", "active").order("is_featured", { ascending: false }).order("created_at", { ascending: false }).limit(8),
  ]);
  const collections = (databaseCollections || []).filter(collection => !collection.slug.startsWith("demo-")).map(collection => ({ ...collection, slug: cleanSlug(collection.slug), image: collectionArtwork[cleanSlug(collection.slug)] || collectionArtwork["primavera-verano-2026"] }));
  const visibleCollections = collections.length ? collections : fallbackCollections;
  const primaryCollection = visibleCollections[0];
  const products = (databaseProducts || []) as HomeProduct[];

  return <main className="store-shell gluma-store store-rebuild">
    <StoreHeader />

    <Hero3D collectionSlug={primaryCollection.slug} featuredProduct={products[0] ? { slug: products[0].slug, name: products[0].name, price: products[0].product_variants?.[0]?.price || 0, image: products[0].product_images?.[0]?.url || fallbackProductArtwork[0], alt: products[0].product_images?.[0]?.alt_text || products[0].name } : { slug: "", name: "Selección de temporada", price: 0, image: fallbackProductArtwork[0], alt: "Selección de moda femenina" }} />

    <ScrollReveal id="nosotros" className="gluma-story home-campaign-section story-background"><div className="gluma-story-copy"><div className="section-copy-text"><span className="gluma-kicker">Nuestra mirada</span><h2>Hecho para tu<br /><em>estilo cotidiano.</em></h2><p>Prendas versátiles para sentirte vos.</p></div><Link className="gluma-outline-button" href="/tienda/productos">Ver prendas</Link></div></ScrollReveal>

    <ScrollReveal id="colecciones" className="gluma-style-banner home-campaign-section"><img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1800&q=85" alt="Texturas y colores de la temporada" /><div><div className="section-copy-text"><span className="gluma-kicker">Tu temporada, tu forma</span><h2>Tu estilo.<br /><em>Tu manera.</em></h2><p>Elegí tu próximo look.</p></div><Link className="gluma-button" href={`/tienda/coleccion/${primaryCollection.slug}`}>Ver colección</Link></div></ScrollReveal>

    <StoreFooter />
  </main>;
}
