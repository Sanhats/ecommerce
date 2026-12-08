"use client";
import Link from "next/link";
import { type MouseEvent, useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";
import StoreHeader from "@/components/store-header";
import StoreFooter from "@/components/store-footer";

type VariantOptionValue = { value: string; product_options: { name: string } | { name: string }[] };
type VariantOptionLink = { product_option_values: VariantOptionValue | VariantOptionValue[] };
type Variant = { id: string; sku: string; price: number; compare_at_price: number | null; stock_quantity: number; reserved_quantity: number; variant_option_values: VariantOptionLink[] };
type ProductImage = { id?: string; url: string; alt_text: string | null; variant_id?: string | null; sort_order?: number | null };
type Product = { id: string; name: string; description: string | null; brand: string | null; product_images: ProductImage[]; product_variants: Variant[] };
type RelatedProduct = { id: string; name: string; slug: string; product_images: ProductImage[]; product_variants: { price: number }[] };

const money = (value: number) => `$ ${Number(value || 0).toLocaleString("es-AR")}`;
const colorValue = (value: string) => {
  const colors: Record<string, string> = { negro: "#252525", blanco: "#fffdf8", crudo: "#e8dcc8", beige: "#d8c2a5", marrón: "#80543c", marron: "#80543c", rojo: "#b84b43", rosa: "#dda0ad", azul: "#7b9dcc", verde: "#78957d", gris: "#9b9b9b", amarillo: "#e4bd57", naranja: "#d98650", violeta: "#9a7baa" };
  return colors[value.toLowerCase().trim()] || "#d8c8bb";
};
export default function ProductDetail({ product, relatedProducts }: { product: Product; relatedProducts: RelatedProduct[] }) {
  const { add } = useCart();
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [selectedImage, setSelectedImage] = useState(0);
  const [isMagnifierActive, setIsMagnifierActive] = useState(false);
  const [zoomPoint, setZoomPoint] = useState<{ x: number; y: number } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false), [stockMessage, setStockMessage] = useState("");
  const getValues = (link: VariantOptionLink) => Array.isArray(link.product_option_values) ? link.product_option_values : [link.product_option_values];
  const getOptionName = (value: VariantOptionValue) => Array.isArray(value.product_options) ? value.product_options[0]?.name || "Opción" : value.product_options?.name || "Opción";
  const getVariantColor = (item: Variant) => item.variant_option_values.flatMap(link => getValues(link)).find(value => getOptionName(value).toLowerCase() === "color")?.value || "";
  const images = product.product_images || [];
  const options = useMemo(() => { const map = new Map<string, string[]>(); product.product_variants.forEach(variant => variant.variant_option_values.forEach(link => getValues(link).forEach(value => { const name = getOptionName(value); map.set(name, [...new Set([...(map.get(name) || []), value.value])]); }))); return [...map.entries()]; }, [product]);
  const displayOptions = useMemo(() => {
    if (!options.length) return product.product_variants.length > 1 ? [["Variante", product.product_variants.map(item => item.sku)]] as [string, string[]][] : [];
    const ordered = [...options].sort(([left], [right]) => left === "Color" ? -1 : right === "Color" ? 1 : left.localeCompare(right));
    const selectedColor = selected.Color;
    return ordered.filter(([name]) => name !== "Talle" || Boolean(selected.Color)).map(([name, values]) => {
      if (name !== "Talle" || !selectedColor) return [name, values] as [string, string[]];
      const availableSizes = product.product_variants.flatMap(item => {
        const valuesForVariant = item.variant_option_values.flatMap(link => getValues(link));
        const color = valuesForVariant.find(value => getOptionName(value) === "Color")?.value;
        return color === selectedColor ? valuesForVariant.filter(value => getOptionName(value) === "Talle").map(value => value.value) : [];
      });
      return [name, [...new Set(availableSizes)]] as [string, string[]];
    });
  }, [options, product, selected.Color]);
  const selectedVariant = options.length ? product.product_variants.find(item => item.variant_option_values.every(link => getValues(link).every(value => selected[getOptionName(value)] === value.value)) && options.every(([name]) => selected[name])) : (displayOptions.length ? product.product_variants.find(item => selected.Variante === item.sku) : product.product_variants[0]);
  const variant = selectedVariant || product.product_variants[0];
  const selectedColor = selected.Color || options.find(([name]) => name.toLowerCase() === "color")?.[1][0] || getVariantColor(product.product_variants[0]);
  const selectedImages = useMemo(() => {
    const colorVariantIds = product.product_variants.filter(item => getVariantColor(item) === selectedColor).map(item => item.id);
    const colorImages = images.filter(image => image.variant_id && colorVariantIds.includes(image.variant_id));
    const imageKey = (image: ProductImage) => (image.alt_text || image.url.split("/").pop() || image.url).split("?")[0].trim().toLowerCase();
    const uniqueImages = [...new Map(colorImages.map(image => [imageKey(image), image])).values()];
    const firstColorIds = product.product_variants.filter(item => getVariantColor(item) === getVariantColor(product.product_variants[0])).map(item => item.id);
    const firstColorImages = images.filter(image => image.variant_id && firstColorIds.includes(image.variant_id));
    const fallbackImages = [...new Map(firstColorImages.map(image => [imageKey(image), image])).values()];
    return (uniqueImages.length ? uniqueImages : fallbackImages.length ? fallbackImages : images.filter(image => !image.variant_id)).sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
  }, [images, product, selectedColor]);
  useEffect(() => {
    setSelectedImage(0);
    setIsMagnifierActive(false);
    setZoomPoint(null);
  }, [selectedColor, selectedVariant?.id]);
  const displayImage = selectedImages[selectedImage] || selectedImages[0];
  const available = Math.max(0, Number(variant.stock_quantity || 0) - Number(variant.reserved_quantity || 0));
  function updateZoomPoint(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    setZoomPoint({ x, y });
  }
  function addToCart() { if (displayOptions.length && !selectedVariant) { setStockMessage("Elegí una variante antes de continuar"); return; } if (available < quantity) { setStockMessage(`Solo quedan ${available} unidades disponibles para esta variante`); return; } add({ variantId: variant.id, productName: product.name, sku: variant.sku, price: variant.price, quantity, color: selected.Color, size: selected.Talle }); setStockMessage(""); setAdded(true); setTimeout(() => setAdded(false), 2200); }

  return <main className="store-shell gluma-detail-store">
    <div className="gluma-shipping-bar" aria-hidden="true"></div>
    <StoreHeader />
    <div className="gluma-product-detail">
      <section className="gluma-detail-media"><div className="gluma-thumbnails">{selectedImages.length ? selectedImages.map((image, index) => <button type="button" className={selectedImage === index ? "is-selected" : ""} key={`${image.url}-${index}`} onClick={() => { setSelectedImage(index); setIsMagnifierActive(false); setZoomPoint(null); }}><img src={image.url} alt={image.alt_text || `${product.name} vista ${index + 1}`} /></button>) : <div className="gluma-detail-placeholder">Lunora</div>}</div><div className="gluma-main-image">{displayImage ? <button type="button" className={`gluma-main-image-button${isMagnifierActive ? " is-magnifier-active" : ""}`} onClick={(event) => { if (isMagnifierActive) { setIsMagnifierActive(false); setZoomPoint(null); } else { updateZoomPoint(event); setIsMagnifierActive(true); } }} onMouseMove={(event) => { if (isMagnifierActive) updateZoomPoint(event); }} onMouseLeave={() => setZoomPoint(null)} aria-label={isMagnifierActive ? "Cerrar lupa" : "Ampliar imagen con lupa"}><img src={displayImage.url} alt={displayImage.alt_text || product.name} />{isMagnifierActive && zoomPoint ? <span className="gluma-image-lens" aria-hidden="true" style={{ left: `${zoomPoint.x}%`, top: `${zoomPoint.y}%`, backgroundImage: `url("${displayImage.url}")`, backgroundPosition: `${zoomPoint.x}% ${zoomPoint.y}%` }} /> : null}<span className="gluma-image-badge" aria-hidden="true">⌕</span></button> : <div className="gluma-detail-placeholder">{product.brand || "Lunora"}</div>}</div></section>
      <section className="gluma-purchase"><span className="gluma-product-badge">Selección Lunora</span><h1>{product.name}</h1><span className="gluma-purchase-brand">{product.brand || "Lunora"} · Temporada actual</span><div className="gluma-price-row"><strong>{money(variant.price)}</strong>{variant.compare_at_price ? <><del>{money(variant.compare_at_price)}</del><span>{Math.round((1 - variant.price / variant.compare_at_price) * 100)}% OFF</span></> : null}</div>{product.description && <p className="gluma-purchase-description">{product.description}</p>}<div className="product-facts"><span>SKU <b>{selectedVariant?.sku || "Elegí una variante"}</b></span><span>Disponibilidad <b>{selectedVariant ? (available > 0 ? `${available} unidades` : "Sin stock") : "Seleccioná opciones"}</b></span></div>{displayOptions.map(([name, values]) => <div className="gluma-option-group" key={name}><div><b>{name}</b><span>{selected[name] || "Elegí una opción"}</span></div><div className="gluma-options">{values.map(value => <button type="button" className={selected[name] === value ? "is-selected" : ""} key={value} onClick={() => { setSelected(current => ({ ...current, [name]: value })); setQuantity(1); setStockMessage(""); }}>{value}</button>)}</div></div>)}<div className="gluma-availability">{selectedVariant ? (available > 0 ? `${available} ${available === 1 ? "unidad disponible" : "unidades disponibles"}` : "Sin stock disponible") : "Elegí una variante para consultar stock"}</div><div className="gluma-purchase-actions"><div className="gluma-quantity"><button type="button" onClick={() => setQuantity(current => Math.max(1, current - 1))} disabled={!selectedVariant || available === 0}>−</button><span>{quantity}</span><button type="button" onClick={() => setQuantity(current => Math.min(Math.max(1, available), current + 1))} disabled={!selectedVariant || available === 0 || quantity >= available}>+</button></div><button className="gluma-add-button" type="button" onClick={addToCart} disabled={!selectedVariant || available === 0}>{added ? "Agregado al carrito ✓" : "Agregar al carrito"}</button><button className="gluma-like-button" type="button" aria-label="Agregar a favoritos">♡</button></div>{selectedVariant && <div className="selection-summary"><span>Tu selección</span><strong>{product.name} · {quantity} unidad(es)</strong><small>{selectedVariant.sku} · {money(selectedVariant.price * quantity)}</small></div>}{stockMessage && <p className="notice">{stockMessage}</p>}<div className="gluma-detail-perks"><span>▱ <b>Retiro en showroom</b><small>Tucumán capital</small></span><span>◌ <b>Pago coordinado</b><small>Compra segura</small></span><span>♧ <b>Atención directa</b><small>Te ayudamos a elegir</small></span></div><div className="gluma-accordions"><details open><summary>Descripción y calce</summary><p>{product.description || "Una pieza seleccionada para el guardarropa de todos los días."}</p></details><details><summary>Materiales y cuidados</summary><p>Revisá la etiqueta de la prenda y seguí las indicaciones de lavado para conservarla mejor.</p></details><details><summary>Disponibilidad y retiro</summary><p>Coordinamos la disponibilidad y el retiro desde nuestro showroom en Tucumán.</p></details></div></section>
    </div>
    {relatedProducts.length ? <section className="gluma-related"><div className="gluma-related-heading"><div><h2>También te puede <em>gustar</em></h2></div><Link className="store-shop-link store-shop-link-outline" href="/tienda/productos">Ver todo</Link></div><div className="gluma-product-grid">{relatedProducts.map(related => <Link className="gluma-product-card" href={`/tienda/${related.slug}`} key={related.id}><div className="gluma-product-image">{related.product_images?.[0]?.url ? <img src={related.product_images[0].url} alt={related.product_images[0].alt_text || related.name} /> : <div className="gluma-detail-placeholder">Sin imagen</div>}<span className="gluma-favorite">♡</span></div><div className="gluma-product-info"><h3>{related.name}</h3><span>{related.product_variants?.[0]?.price ? money(related.product_variants[0].price) : "Sin precio"}</span></div></Link>)}</div></section> : null}
    <StoreFooter />
  </main>;
}
