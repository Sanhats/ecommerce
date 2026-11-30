"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Result = { products: { id: string; name: string; slug: string; status: string; product_variants: { sku: string }[] }[]; orders: { id: string; order_number: string; status: string; total: number; customer_email: string | null; customers: { full_name: string }[] | null }[]; customers: { id: string; full_name: string; email: string | null; phone: string | null }[] };

const empty: Result = { products: [], orders: [], customers: [] };

export default function AdminGlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result>(empty);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) { setResults(empty); setLoading(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      const response = await fetch(`/api/admin/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
      if (response.ok) setResults(await response.json());
      setLoading(false);
    }, 240);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  const hasResults = results.products.length + results.orders.length + results.customers.length > 0;
  return <div className="admin-global-search" ref={ref}>
    <div className="admin-search-field"><span aria-hidden="true">⌕</span><input value={query} onChange={event => { setQuery(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Buscar productos, pedidos o clientes" aria-label="Búsqueda global" /><kbd>⌘ K</kbd></div>
    {open && query.trim().length >= 2 && <div className="admin-search-results">
      {loading && <p className="admin-search-empty">Buscando…</p>}
      {!loading && !hasResults && <p className="admin-search-empty">No encontramos resultados.</p>}
      {!loading && results.products.length > 0 && <div><span className="admin-search-group">Productos</span>{results.products.map(product => <Link href={`/admin/products/${product.id}/edit`} onClick={() => setOpen(false)} key={product.id}><span className="admin-search-icon">▣</span><span><strong>{product.name}</strong><small>{product.product_variants?.[0]?.sku || "Sin SKU"}</small></span></Link>)}</div>}
      {!loading && results.orders.length > 0 && <div><span className="admin-search-group">Pedidos</span>{results.orders.map(order => <Link href={`/admin/pedidos/${order.id}`} onClick={() => setOpen(false)} key={order.id}><span className="admin-search-icon">▤</span><span><strong>Pedido #{order.order_number}</strong><small>{order.customer_email || "Cliente sin email"}</small></span></Link>)}</div>}
      {!loading && results.customers.length > 0 && <div><span className="admin-search-group">Clientes</span>{results.customers.map(customer => <Link href="/admin/clientes" onClick={() => setOpen(false)} key={customer.id}><span className="admin-search-icon">♙</span><span><strong>{customer.full_name}</strong><small>{customer.email || customer.phone || "Sin contacto"}</small></span></Link>)}</div>}
    </div>}
  </div>;
}
