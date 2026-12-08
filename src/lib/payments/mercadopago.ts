import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const MERCADO_PAGO_API = "https://api.mercadopago.com";

type StoredSettings = {
  store_id: string;
  environment: "test" | "production";
  is_active: boolean;
  access_token_encrypted: string | null;
  webhook_secret_encrypted: string | null;
};

export type MercadoPagoSettings = StoredSettings & {
  access_token: string | null;
  webhook_secret: string | null;
};

function encryptionKey() {
  const configured = process.env.PAYMENTS_ENCRYPTION_KEY;
  if (!configured) throw new Error("PAYMENTS_ENCRYPTION_KEY is not configured");
  return createHash("sha256").update(configured).digest();
}

export function encryptSecret(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString("base64url")).join(".");
}

export function decryptSecret(value: string) {
  const [ivValue, tagValue, encryptedValue] = value.split(".");
  if (!ivValue || !tagValue || !encryptedValue) throw new Error("Invalid encrypted payment secret");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedValue, "base64url")), decipher.final()]).toString("utf8");
}

export async function getMercadoPagoSettings(storeId: string): Promise<MercadoPagoSettings | null> {
  const { data, error } = await createAdminClient()
    .from("store_payment_settings")
    .select("store_id, environment, is_active, access_token_encrypted, webhook_secret_encrypted")
    .eq("store_id", storeId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    ...(data as StoredSettings),
    access_token: data.access_token_encrypted ? decryptSecret(data.access_token_encrypted) : null,
    webhook_secret: data.webhook_secret_encrypted ? decryptSecret(data.webhook_secret_encrypted) : null,
  };
}

function siteUrl(requestUrl: string) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const value = (configured || new URL(requestUrl).origin).replace(/\/$/, "");
  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL no es una URL válida");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("NEXT_PUBLIC_SITE_URL debe usar http:// o https://");
  }

  if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "0.0.0.0") {
    throw new Error("Mercado Pago necesita una URL pública para el checkout. Configurá NEXT_PUBLIC_SITE_URL con la URL HTTPS de Vercel o un túnel HTTPS");
  }

  return value;
}

export async function createMercadoPagoOrder({
  settings,
  requestUrl,
  orderId,
  customerEmail,
  items,
  total,
}: {
  settings: MercadoPagoSettings;
  requestUrl: string;
  orderId: string;
  customerEmail: string;
  items: { title: string; quantity: number; unit_price: number }[];
  total: number;
}) {
  if (!settings.access_token) throw new Error("Mercado Pago no está configurado para este showroom");
  const base = siteUrl(requestUrl);
  const response = await fetch(`${MERCADO_PAGO_API}/v1/orders`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.access_token}`,
      "X-Idempotency-Key": randomBytes(16).toString("hex"),
    },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      capture_mode: "automatic_async",
      total_amount: total.toFixed(2),
      external_reference: orderId,
      payer: { email: customerEmail },
      items: items.map(item => ({
        title: item.title,
        quantity: item.quantity,
        unit_price: item.unit_price.toFixed(2),
      })),
      config: {
        online: {
          success_url: `${base}/carrito/resultado?status=success&order_id=${orderId}`,
          failure_url: `${base}/carrito/resultado?status=failure&order_id=${orderId}`,
          pending_url: `${base}/carrito/resultado?status=pending&order_id=${orderId}`,
          auto_return: "approved",
        },
      },
    }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const cause = Array.isArray(payload?.cause) ? payload.cause[0] : null;
    console.error("Mercado Pago rechazó la creación del checkout", {
      orderId,
      status: response.status,
      error: payload?.error,
      message: payload?.message,
      cause: cause ? { code: cause.code, description: cause.description } : undefined,
    });
    throw new Error(
      cause?.description ||
      payload?.message ||
      payload?.error ||
      `Mercado Pago rechazó la orden (${response.status})`,
    );
  }

  if (!payload?.id || !payload?.checkout_url) {
    console.error("Mercado Pago respondió sin datos de checkout", {
      orderId,
      status: response.status,
      hasId: Boolean(payload?.id),
      hasCheckoutUrl: Boolean(payload?.checkout_url),
    });
    throw new Error("Mercado Pago respondió sin una URL de checkout válida");
  }
  return payload as { id: string; checkout_url: string; status?: string; status_detail?: string };
}

export async function getMercadoPagoOrder(settings: MercadoPagoSettings, providerOrderId: string) {
  if (!settings.access_token) throw new Error("Mercado Pago no está configurado para este showroom");
  const response = await fetch(`${MERCADO_PAGO_API}/v1/orders/${encodeURIComponent(providerOrderId)}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${settings.access_token}` },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || "No se pudo consultar la orden de Mercado Pago");
  return payload as {
    id: string;
    status?: string;
    status_detail?: string;
    transactions?: { payments?: { status?: string; status_detail?: string }[] };
  };
}

export async function testMercadoPagoConnection(settings: MercadoPagoSettings) {
  if (!settings.access_token) throw new Error("Ingresá un Access Token antes de probar la conexión");
  const response = await fetch(`${MERCADO_PAGO_API}/v1/payment_methods`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${settings.access_token}` },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || "El Access Token no fue aceptado por Mercado Pago");
}

export function verifyMercadoPagoSignature({ secret, signature, requestId, dataId }: { secret: string; signature: string | null; requestId: string | null; dataId: string }) {
  if (!signature || !requestId) return false;
  const values = Object.fromEntries(signature.split(",").map(value => value.split("=", 2) as [string, string]));
  if (!values.ts || !values.v1) return false;
  const manifest = `id:${dataId};request-id:${requestId};ts:${values.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const actual = Buffer.from(values.v1, "hex");
  const calculated = Buffer.from(expected, "hex");
  return actual.length === calculated.length && timingSafeEqual(actual, calculated);
}
