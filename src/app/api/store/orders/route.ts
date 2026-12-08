import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createMercadoPagoOrder, getMercadoPagoSettings } from "@/lib/payments/mercadopago";

type CartItem = { variantId?: string; quantity?: number };

async function removeOrderAndReleaseStock(orderId: string) {
  const supabase = createAdminClient();
  await supabase.rpc("release_order_stock", { target_order_id: orderId });
  await supabase.from("orders").delete().eq("id", orderId);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body.items) ? body.items as CartItem[] : [];
    if (!items.length || !body.full_name || !body.email) return NextResponse.json({ error: "El carrito y los datos del cliente son obligatorios" }, { status: 400 });
    if (items.some(item => !item.variantId || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0)) return NextResponse.json({ error: "Las cantidades del carrito no son válidas" }, { status: 400 });

    const supabase = createAdminClient();
    const ids = items.map(item => item.variantId as string);
    const { data: variants, error: variantError } = await supabase.from("product_variants").select("id, product_id, sku, price, stock_quantity, reserved_quantity, products!inner(id, name, store_id)").in("id", ids).eq("is_active", true);
    if (variantError || !variants || variants.length !== ids.length) return NextResponse.json({ error: "Una variante ya no está disponible" }, { status: 400 });
    for (const item of items) {
      const variant = variants.find(row => row.id === item.variantId);
      const available = Number(variant?.stock_quantity || 0) - Number(variant?.reserved_quantity || 0);
      if (available < Number(item.quantity)) return NextResponse.json({ error: "Stock insuficiente para una de las variantes" }, { status: 409 });
    }

    const products = variants.map(variant => Array.isArray(variant.products) ? variant.products[0] : variant.products).filter(Boolean);
    const storeIds = new Set(products.map(product => product.store_id));
    if (storeIds.size !== 1) return NextResponse.json({ error: "El carrito contiene productos de tiendas diferentes" }, { status: 400 });
    const storeId = products[0].store_id;
    const subtotal = items.reduce((sum, item) => { const variant = variants.find(row => row.id === item.variantId); return sum + Number(variant?.price || 0) * Number(item.quantity); }, 0);
    const { data: customer, error: customerError } = await supabase.from("customers").insert({ store_id: storeId, full_name: body.full_name, email: body.email, phone: body.phone || null }).select("id").single();
    if (customerError) return NextResponse.json({ error: customerError.message }, { status: 400 });
    const settings = await getMercadoPagoSettings(storeId);
    const paymentEnabled = Boolean(settings?.is_active);
    if (paymentEnabled && !settings?.access_token) return NextResponse.json({ error: "Mercado Pago está activo pero no tiene un Access Token configurado" }, { status: 400 });

    const { data: order, error: orderError } = await supabase.from("orders").insert({ store_id: storeId, customer_id: customer.id, status: "pending", payment_status: "pending", payment_provider: paymentEnabled ? "mercadopago" : null, fulfillment_method: body.fulfillment_method || "shipping", subtotal, total: subtotal, customer_email: body.email, customer_phone: body.phone || null }).select("id, order_number").single();
    if (orderError) return NextResponse.json({ error: orderError.message }, { status: 400 });
    const orderItems = items.map(item => { const variant = variants.find(row => row.id === item.variantId)!; const product = Array.isArray(variant.products) ? variant.products[0] : variant.products; return { order_id: order.id, variant_id: variant.id, product_name: product.name, sku: variant.sku, quantity: Number(item.quantity), unit_price: variant.price, total: Number(variant.price) * Number(item.quantity) }; });
    const { error: itemError } = await supabase.from("order_items").insert(orderItems);
    if (itemError) { await supabase.from("orders").delete().eq("id", order.id); return NextResponse.json({ error: itemError.message }, { status: 400 }); }
    const { error: reservationError } = await supabase.rpc("reserve_order_stock", { target_order_id: order.id });
    if (reservationError) { await supabase.from("orders").delete().eq("id", order.id); return NextResponse.json({ error: "No hay stock suficiente para completar el pedido" }, { status: 409 }); }

    if (!paymentEnabled || !settings) return NextResponse.json({ order, checkout_url: null }, { status: 201 });
    try {
      const mercadoPagoOrder = await createMercadoPagoOrder({ settings, requestUrl: request.url, orderId: order.id, customerEmail: body.email, total: subtotal, items: orderItems.map(item => ({ title: item.product_name, quantity: item.quantity, unit_price: Number(item.unit_price) })) });
      const { error: paymentUpdateError } = await supabase.from("orders").update({ provider_order_id: mercadoPagoOrder.id, payment_checkout_url: mercadoPagoOrder.checkout_url, payment_status_detail: mercadoPagoOrder.status_detail || "created", updated_at: new Date().toISOString() }).eq("id", order.id);
      if (paymentUpdateError) throw new Error(paymentUpdateError.message);
      return NextResponse.json({ order, checkout_url: mercadoPagoOrder.checkout_url }, { status: 201 });
    } catch (error) {
      await removeOrderAndReleaseStock(order.id);
      return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo iniciar el pago con Mercado Pago" }, { status: 502 });
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Solicitud inválida" }, { status: 400 });
  }
}
