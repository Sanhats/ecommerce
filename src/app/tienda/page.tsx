import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store-header";
import StoreFooter from "@/components/store-footer";
import LandingHero from "@/components/landing-hero";
import HomeParallax from "@/components/home-parallax";
import HomeProductImage from "@/components/home-product-image";

type StoreCollection = { name: string; slug: string; description: string | null; image: string };
type HomeProduct = { id: string; name: string; slug: string; product_variants: { price: number }[]; product_images: { url: string; alt_text: string | null }[] };

const collectionArtwork: Record<string, string> = {
  "primavera-verano-2026": "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=1200",
  "nuevos-ingresos": "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=1200",
  "esenciales-de-verano": "https://images.unsplash.com/photo-1506629905607-d9c297d29f98?w=1200",
  "looks-de-fiesta": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200",
};

function cleanSlug(slug: string) { return slug.replace(/^categoria\//, "").replace(/^coleccion\//, ""); }

export default async function StorePage() {
  const supabase = await createClient();
  const [{ data: databaseCollections }, { data: databaseProducts }] = await Promise.all([
    supabase.from("collections").select("name, slug, description").eq("is_active", true).order("created_at", { ascending: false }),
    supabase.from("products").select("id, name, slug, product_variants(price), product_images(url, alt_text)").eq("status", "active").order("is_featured", { ascending: false }).order("created_at", { ascending: false }).limit(8),
  ]);
  const collections = (databaseCollections || []).map(collection => ({ ...collection, slug: cleanSlug(collection.slug), image: collectionArtwork[cleanSlug(collection.slug)] || collectionArtwork["primavera-verano-2026"] }));
  const visibleCollections = collections;
  if (!visibleCollections.length) {
    return <main className="store-shell gluma-store store-rebuild"><StoreHeader /><section className="catalog-empty"><span className="gluma-kicker">Colecciones</span><h1>No hay colecciones activas.</h1><p>Cuando publiques una colección, va a aparecer acá.</p><Link className="store-shop-link store-shop-link-outline" href="/tienda/productos">Ver productos</Link></section><StoreFooter /></main>;
  }
  const primaryCollection = visibleCollections[0];
  const products = (databaseProducts || []) as HomeProduct[];

  return <main className="store-shell gluma-store store-rebuild">
    <StoreHeader />

    <LandingHero collectionSlug={primaryCollection.slug} />

    <HomeParallax className="home-discovery" aria-label="Descubrí la tienda">
      <div className="home-discovery-heading"><h2>Elegí cómo<br /><em>querés explorar.</em></h2><Link className="store-shop-link store-shop-link-light" href="/tienda/productos">Ver catálogo</Link></div>
      <div className="home-discovery-collections">{visibleCollections.slice(0, 3).map((collection, index) => <Link className={`home-discovery-card card-${index + 1}`} href={`/tienda/coleccion/${collection.slug}`} key={collection.slug}><img src={collection.image} alt={collection.name} /><span><small>Colección</small><strong>{collection.name}</strong><em>Explorar</em></span></Link>)}</div>
    </HomeParallax>

    <HomeParallax className="home-featured" aria-label="Selección destacada">
      <div className="home-section-heading"><div><h2>Nueva <em>colección</em></h2></div><Link className="store-shop-link store-shop-link-outline" href="/tienda/productos">Ver todo</Link></div>
      {products.length > 0 && <div className="home-featured-grid">{products.slice(0, 5).map(product => <Link className="home-featured-card" href={`/tienda/${product.slug}`} key={product.id}><div className="home-featured-image">{product.product_images?.length ? <HomeProductImage images={product.product_images} alt={product.name} /> : <span className="home-image-fallback">Imagen no disponible</span>}</div><div className="home-featured-meta"><strong>{product.name}</strong><span>{product.product_variants?.[0]?.price ? `$ ${Number(product.product_variants[0].price).toLocaleString("es-AR")}` : "Consultar"}</span><b>＋</b></div></Link>)}</div>}
    </HomeParallax>

    <HomeParallax id="nosotros" className="home-editorial-scroll">
      <div className="home-editorial-copy"><h2>Vestite<br /><em>de vos.</em></h2><p>{primaryCollection.description || "Una selección para acompañar tu forma de moverte todos los días."}</p><Link className="store-shop-link store-shop-link-outline" href={`/tienda/coleccion/${primaryCollection.slug}`}>Explorar colección</Link></div>
      <Link className="home-editorial-image" href={`/tienda/coleccion/${primaryCollection.slug}`}><img src={primaryCollection.image} alt={primaryCollection.name} /><span><small>{primaryCollection.name}</small><strong>Ver selección</strong></span></Link>
    </HomeParallax>

    <StoreFooter />
  </main>;
}
