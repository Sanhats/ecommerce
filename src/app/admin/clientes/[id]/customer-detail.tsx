"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type Customer = { id: string; full_name: string; email: string | null; phone: string | null; notes?: string | null; created_at: string; orders: { id: string; order_number: number; total: number; status: string; created_at: string }[] };

export default function CustomerDetail({ customer: initial }: { customer: Customer }) {
  const [customer, setCustomer] = useState(initial);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const total = customer.orders.filter(order => !["cancelled", "refunded"].includes(order.status)).reduce((sum, order) => sum + Number(order.total), 0);
  async function save(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setSaving(true); const values = Object.fromEntries(new FormData(event.currentTarget)); const response = await fetch(`/api/admin/customers/${customer.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) }); const data = await response.json(); setSaving(false); setMessage(response.ok ? "Datos guardados" : data.error || "No se pudieron guardar los datos"); if (response.ok) setCustomer(current => ({ ...current, ...data.customer })); }
  return <div className="customer-detail-layout"><form className="editor-card product-form" onSubmit={save}><div className="editor-card-heading"><div><span className="eyebrow">Datos de contacto</span><h2>Información del cliente</h2></div></div><label>Nombre<input name="full_name" defaultValue={customer.full_name} required /></label><label>Email<input name="email" type="email" defaultValue={customer.email || ""} /></label><label>Teléfono<input name="phone" defaultValue={customer.phone || ""} /></label><label>Nota interna<textarea name="notes" defaultValue={customer.notes || ""} rows={4} placeholder="Preferencias, talles o información para el equipo" /></label><button className="button" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button>{message && <p className="notice">{message}</p>}</form><section className="editor-card customer-summary"><div><span className="eyebrow">Resumen</span><h2>$ {total}</h2><p>{customer.orders.length} pedido(s) registrados</p></div><small>Cliente desde {new Date(customer.created_at).toLocaleDateString("es-AR")}</small></section><section className="editor-card customer-history"><div className="editor-card-heading"><div><span className="eyebrow">Actividad</span><h2>Historial de pedidos</h2></div></div>{customer.orders.length === 0 ? <p className="notice">Todavía no hay pedidos.</p> : customer.orders.map(order => <Link className="customer-order-row" href={`/admin/pedidos/${order.id}`} key={order.id}><span><strong>Pedido #{order.order_number}</strong><small>{new Date(order.created_at).toLocaleDateString("es-AR")}</small></span><span><b>$ {order.total}</b><small>{order.status}</small></span></Link>)}</section></div>;
}
