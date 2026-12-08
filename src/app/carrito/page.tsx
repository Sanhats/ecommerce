"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useCart } from "@/components/cart-provider";
import StoreFooter from "@/components/store-footer";
import StoreHeader from "@/components/store-header";

export default function CartPage() {
  const { items, remove, clear } = useCart();
  const [customer, setCustomer] = useState({ full_name: "", email: "", phone: "" });
  const [fulfillment, setFulfillment] = useState("showroom");
  const [message, setMessage] = useState(""), [messageType, setMessageType] = useState<"success" | "error">("error");
  const [loading, setLoading] = useState(false);
  const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const formatMoney = (value: number) => `$ ${value.toLocaleString("es-AR")}`;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setMessage("");
    const response = await fetch("/api/store/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...customer, fulfillment_method: fulfillment, items: items.map(item => ({ variantId: item.variantId, quantity: item.quantity })) }) });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) { setMessageType("error"); setMessage(data.error || "No pudimos crear tu pedido"); return; }
    if (data.checkout_url) { window.location.assign(data.checkout_url); return; }
    clear();
    setMessageType("success");
    setMessage(`Pedido #${data.order.order_number} recibido. Nos vamos a contactar para coordinar el pago y la entrega.`);
  }
  return <main className="store-shell cart-page"><StoreHeader /><section className="cart-layout"><div><span className="eyebrow">Tu selección</span><h1>Carrito</h1>{items.length === 0 ? <div className="cart-empty"><p>{message || "Todavía no agregaste productos."}</p><Link className="button" href="/tienda/productos">Explorar productos</Link></div> : <div className="cart-items">{items.map(item => <article className="cart-item" key={item.variantId}><div><strong>{item.productName}</strong><small>{item.color ? `Color: ${item.color}` : null}{item.size ? ` · Talle: ${item.size}` : null}</small><small>{item.quantity} × {formatMoney(Number(item.price))} unitario</small></div><b>{formatMoney(Number(item.price) * item.quantity)}</b><button type="button" className="text-button danger" onClick={() => remove(item.variantId)}>Quitar</button></article>)}</div>}</div>{items.length > 0 && <form className="editor-card cart-checkout" onSubmit={submit}><span className="eyebrow">Finalizar pedido</span><h2>Datos de contacto</h2><label>Nombre y apellido<input required value={customer.full_name} onChange={event => setCustomer({ ...customer, full_name: event.target.value })} /></label><label>Email<input required type="email" value={customer.email} onChange={event => setCustomer({ ...customer, email: event.target.value })} /></label><label>Teléfono<input value={customer.phone} onChange={event => setCustomer({ ...customer, phone: event.target.value })} /></label><label>Modalidad<select value={fulfillment} onChange={event => setFulfillment(event.target.value)}><option value="showroom">Retiro en showroom</option><option value="pickup">Coordinar retiro</option><option value="shipping">Coordinar envío</option></select></label><div className="cart-total"><span>Total</span><strong>{formatMoney(total)}</strong></div><button className="button" disabled={loading}>{loading ? "Enviando pedido…" : "Confirmar pedido"}</button>{message && <p className={`toast-notification ${messageType}`} role="status">{message}</p>}</form>}</section><StoreFooter /></main>;
}
