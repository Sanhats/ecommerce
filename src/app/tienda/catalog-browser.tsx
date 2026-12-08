"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  gender: string | null;
  category_id: string | null;
  product_variants: { id: string; sku: string; price: number }[];
  product_images: { url: string; alt_text: string | null }[];
  product_collections?: { collection_id: string }[];
};

type Category = { id: string; name: string; slug: string };
type Collection = { id: string; name: string; slug: string };
type FilterOption = { value: string; label: string };

function CatalogFilterSelect({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: FilterOption[]; label: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find(option => option.value === value) || options[0];

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!selectRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return <div ref={selectRef} className={`store-filter-select${isOpen ? " is-open" : ""}`}>
    <button type="button" className="store-filter-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={isOpen} onClick={() => setIsOpen(open => !open)}>
      <span>{selectedOption?.label}</span>
      <i aria-hidden="true">⌄</i>
    </button>
    {isOpen && <div className="store-filter-menu" role="listbox" aria-label={label}>
      {options.map(option => <button type="button" role="option" aria-selected={option.value === value} className={option.value === value ? "is-selected" : ""} key={option.value} onClick={() => { onChange(option.value); setIsOpen(false); }}>{option.label}<span aria-hidden="true">{option.value === value ? "✓" : ""}</span></button>)}
    </div>}
  </div>;
}

export default function CatalogBrowser({ products, categories, collections = [] }: { products: Product[]; categories: Category[]; collections?: Collection[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [collection, setCollection] = useState("all");
  const visibleCategories = categories.filter(item => !item.slug.startsWith("demo-") && item.name.toLowerCase() !== "mujer");
  const categoryOptions = [{ value: "all", label: "Todas las categorías" }, ...visibleCategories.map(item => ({ value: item.id, label: item.name }))];
  const collectionOptions = [{ value: "all", label: "Todas las colecciones" }, ...collections.map(item => ({ value: item.id, label: item.name }))];
  const filtered = useMemo(() => products.filter(product => (category === "all" || product.category_id === category) && (collection === "all" || product.product_collections?.some(item => item.collection_id === collection)) && `${product.name} ${product.brand || ""}`.toLowerCase().includes(query.toLowerCase())), [products, query, category, collection]);

  return <>
    <div className={`store-filters${collections.length ? " has-collection-filter" : ""}`}>
      <label className="store-filter-search">
        <span aria-hidden="true">⌕</span>
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar prendas" aria-label="Buscar prendas" />
      </label>
      <CatalogFilterSelect value={category} onChange={setCategory} options={categoryOptions} label="Filtrar por categoría" />
      {collections.length > 0 && <CatalogFilterSelect value={collection} onChange={setCollection} options={collectionOptions} label="Filtrar por colección" />}
    </div>
    <div className="product-grid editorial-grid">
      {filtered.map(product => <article className="product-card editorial-card" key={product.id}>
        <Link href={`/tienda/${product.slug}`} className="product-visual">{product.product_images?.[0]?.url ? <img src={product.product_images[0].url} alt={product.product_images[0].alt_text || product.name} /> : <span>Sin imagen</span>}</Link>
        <div className="product-meta"><div><h3>{product.name}</h3>{product.brand && <small>{product.brand}</small>}</div><span>{product.product_variants?.[0]?.price != null ? `$ ${Number(product.product_variants[0].price).toLocaleString("es-AR")}` : "Sin precio"}</span></div>
      </article>)}
    </div>
  </>;
}
