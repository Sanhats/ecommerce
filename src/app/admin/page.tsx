import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminContext } from "@/lib/admin/access";

const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const statusLabels: Record<string, string> = { pending: "Pendiente", confirmed: "Confirmado", preparing: "Preparando", shipped: "Enviado", completed: "Completado", cancelled: "Cancelado", refunded: "Reintegrado" };

function relation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminPage() {
  const context = await getAdminContext();
  if (!context) return null;
  const supabase = createAdminClient();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [{ count: products }, { count: customers }, { count: pendingOrders }, { data: monthlyOrders }, { data: todayOrders }, { data: recentOrders }, { data: variants }, { data: salesItems }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("store_id", context.storeId).eq("status", "active"),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("store_id", context.storeId),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("store_id", context.storeId).in("status", ["pending", "confirmed", "preparing"]),
    supabase.from("orders").select("total, status, created_at, fulfillment_method").eq("store_id", context.storeId).gte("created_at", monthStart.toISOString()),
    supabase.from("orders").select("total, status, created_at, fulfillment_method").eq("store_id", context.storeId).gte("created_at", todayStart.toISOString()),
    supabase.from("orders").select("id, order_number, status, payment_status, fulfillment_method, total, currency, customer_email, created_at, customers(full_name)").eq("store_id", context.storeId).order("created_at", { ascending: false }).limit(6),
    supabase.from("product_variants").select("sku, stock_quantity, reserved_quantity, products!inner(name, store_id)").eq("products.store_id", context.storeId).order("updated_at", { ascending: false }).limit(100),
    supabase.from("order_items").select("product_name, quantity, orders!inner(status, store_id)").eq("orders.store_id", context.storeId).limit(500),
  ]);

  const monthlyRevenue = (monthlyOrders || [])
    .filter((order) => !["cancelled", "refunded"].includes(order.status))
    .reduce((total, order) => total + Number(order.total || 0), 0);
  const todayRevenue = (todayOrders || []).filter((order) => !["cancelled", "refunded"].includes(order.status)).reduce((total, order) => total + Number(order.total || 0), 0);
  const validMonthlyOrders = (monthlyOrders || []).filter((order) => !["cancelled", "refunded"].includes(order.status));
  const averageTicket = validMonthlyOrders.length ? monthlyRevenue / validMonthlyOrders.length : 0;
  const dailyRevenue = Object.entries(validMonthlyOrders.reduce<Record<string, number>>((acc, order) => { const day = new Date(order.created_at).getDate().toString(); acc[day] = (acc[day] || 0) + Number(order.total || 0); return acc; }, {})).sort(([a], [b]) => Number(a) - Number(b));
  const maxDaily = Math.max(...dailyRevenue.map(([, value]) => value), 1);
  const channelTotals = validMonthlyOrders.reduce((acc, order) => { const key = order.fulfillment_method === "showroom" ? "Presenciales" : "Online"; acc[key] = (acc[key] || 0) + Number(order.total || 0); return acc; }, {} as Record<string, number>);
  const bestSellers = Object.entries((salesItems || []).reduce<Record<string, number>>((acc, item) => { const order = Array.isArray(item.orders) ? item.orders[0] : item.orders; if (order && !["cancelled", "refunded"].includes(order.status)) acc[item.product_name] = (acc[item.product_name] || 0) + Number(item.quantity || 0); return acc; }, {})).sort(([, a], [, b]) => b - a).slice(0, 5);
  const lowStock = (variants || []).map((variant) => {
    const product = relation(variant.products);
    return { sku: variant.sku || "Sin SKU", name: product?.name || "Producto", available: Number(variant.stock_quantity || 0) - Number(variant.reserved_quantity || 0) };
  }).filter((item) => item.available <= 2).slice(0, 6);

  return (
    <main className="admin-shell">
      <section className="stats dashboard-stats">
        <div><span>Ventas de hoy</span><strong>{money.format(todayRevenue)}</strong><small>Operaciones válidas</small></div>
        <div><span>Ventas del mes</span><strong>{money.format(monthlyRevenue)}</strong><small>Sin pedidos cancelados</small></div>
        <div><span>Pedidos pendientes</span><strong>{pendingOrders ?? 0}</strong><small>Requieren seguimiento</small></div>
        <div><span>Ticket promedio</span><strong>{money.format(averageTicket)}</strong><small>Durante este mes</small></div>
        <div><span>Productos activos</span><strong>{products ?? 0}</strong><small>Disponibles en la tienda</small></div>
      </section>

      <section className="dashboard-grid">
        <article className="dashboard-card dashboard-chart-card"><div className="dashboard-card-heading"><div><span className="eyebrow">Tendencia mensual</span><h2>Ventas por día</h2></div></div><div className="dashboard-bars">{dailyRevenue.length ? dailyRevenue.map(([day, value]) => <div className="dashboard-bar-group" key={day}><div className="dashboard-bar" style={{ height: `${Math.max(8, value / maxDaily * 100)}%` }} title={money.format(value)} /><small>{day}</small></div>) : <p className="notice">Todavía no hay ventas este mes.</p>}</div></article>
        <article className="dashboard-card"><div className="dashboard-card-heading"><div><span className="eyebrow">Canales</span><h2>Origen de ventas</h2></div></div><div className="channel-summary"><div><span>Presenciales</span><strong>{money.format(channelTotals.Presenciales || 0)}</strong></div><div><span>Online</span><strong>{money.format(channelTotals.Online || 0)}</strong></div></div></article>
        <article className="dashboard-card">
          <div className="dashboard-card-heading"><div><span className="eyebrow">Actividad reciente</span><h2>Últimos pedidos</h2></div></div>
          {recentOrders?.length ? <div className="dashboard-orders">{recentOrders.map((order) => { const customer = relation(order.customers); return <Link className="dashboard-order" href={`/admin/pedidos/${order.id}`} key={order.id}><div><strong>#{order.order_number}</strong><span>{customer?.full_name || order.customer_email || "Cliente sin datos"}</span></div><div><b>{money.format(Number(order.total || 0))}</b><span className={`status-pill ${order.status}`}>{statusLabels[order.status] || order.status}</span></div></Link>; })}</div> : <p className="notice">Todavía no hay pedidos registrados.</p>}
        </article>

        <article className="dashboard-card">
          <div className="dashboard-card-heading"><div><span className="eyebrow">Productos</span><h2>Stock bajo</h2></div></div>
          {lowStock.length ? <div className="dashboard-orders">{lowStock.map((item) => <div className="dashboard-order" key={`${item.sku}-${item.name}`}><div><strong>{item.name}</strong><span>{item.sku}</span></div><b className={item.available <= 0 ? "stock-danger" : "stock-warning"}>{item.available} disponibles</b></div>)}</div> : <p className="notice">No hay alertas de stock bajo.</p>}
        </article>

        <article className="dashboard-card">
          <div className="dashboard-card-heading"><div><span className="eyebrow">Rendimiento</span><h2>Más vendidos</h2></div></div>
          {bestSellers.length ? <div className="dashboard-orders">{bestSellers.map(([name, quantity]) => <div className="dashboard-order" key={name}><strong>{name}</strong><b>{quantity} u.</b></div>)}</div> : <p className="notice">Todavía no hay ventas registradas.</p>}
        </article>
      </section>

    </main>
  );
}
