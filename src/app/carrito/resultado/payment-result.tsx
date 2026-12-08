"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type OrderStatus = { order_number: number; status: string; payment_status: string; payment_status_detail: string | null };

export default function PaymentResult({ status, orderId }: { status: string; orderId: string }) {
  const [order, setOrder] = useState<OrderStatus | null>(null);
  useEffect(() => {
    if (!orderId) return;
    let attempts = 0;
    let timer: number | undefined;
    const refresh = async () => {
      const response = await fetch(`/api/store/orders/status?order_id=${encodeURIComponent(orderId)}`, { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        setOrder(data.order);
        if (["paid", "failed"].includes(data.order.payment_status) || attempts >= 4) return;
      }
      attempts += 1;
      timer = window.setTimeout(refresh, 1800);
    };
    refresh();
    return () => { if (timer) window.clearTimeout(timer); };
  }, [orderId]);
  const paid = order?.payment_status === "paid" || status === "success" && order?.payment_status === "paid";
  const failed = order?.payment_status === "failed" || status === "failure";
  return <section className="payment-result"><span className="eyebrow">Mercado Pago</span><div className={`payment-result-icon ${paid ? "is-paid" : failed ? "is-failed" : ""}`}>{paid ? "✓" : failed ? "!" : "…"}</div><h1>{paid ? "Pago confirmado" : failed ? "Pago rechazado" : "Estamos confirmando tu pago"}</h1><p>{paid ? "Tu pedido quedó registrado y el stock fue actualizado." : failed ? "El pago no se pudo aprobar. Podés volver al carrito e intentarlo nuevamente." : "Mercado Pago está procesando la operación. No cierres esta página todavía."}</p>{order?.order_number && <small>Pedido #{order.order_number}{order.payment_status_detail ? ` · ${order.payment_status_detail}` : ""}</small>}<Link className="button" href={paid ? "/tienda/productos" : "/carrito"}>{paid ? "Seguir comprando" : "Volver al carrito"}</Link></section>;
}
