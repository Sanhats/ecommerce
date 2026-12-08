"use client";
import { useState } from "react";

type Props = { initial: { environment: string; is_active: boolean; last_tested_at: string | null; has_access_token: boolean; has_webhook_secret: boolean } };

export default function MercadoPagoForm({ initial }: Props) {
  const [environment, setEnvironment] = useState(initial.environment);
  const [isActive, setIsActive] = useState(initial.is_active);
  const [accessToken, setAccessToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [loading, setLoading] = useState(false);
  const [hasAccessToken, setHasAccessToken] = useState(initial.has_access_token);
  const [hasWebhookSecret, setHasWebhookSecret] = useState(initial.has_webhook_secret);
  const [lastTested, setLastTested] = useState(initial.last_tested_at);
  function notify(text: string, type: "success" | "error") { setMessage(text); setMessageType(type); window.setTimeout(() => setMessage(current => current === text ? "" : current), 4500); }
  async function save() {
    setLoading(true); setMessage("");
    const response = await fetch("/api/admin/mercadopago/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ environment, is_active: isActive, access_token: accessToken, webhook_secret: webhookSecret }) });
    const data = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) { notify(data.error || "No se pudo guardar la configuración", "error"); return; }
    setHasAccessToken(Boolean(data.settings.has_access_token)); setHasWebhookSecret(Boolean(data.settings.has_webhook_secret)); setAccessToken(""); setWebhookSecret(""); notify("Configuración de Mercado Pago guardada", "success");
  }
  async function testConnection() {
    setLoading(true); setMessage("");
    const response = await fetch("/api/admin/mercadopago/test", { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) { notify(data.error || "No se pudo probar la conexión", "error"); return; }
    setLastTested(data.tested_at); notify("Conexión con Mercado Pago verificada", "success");
  }
  return <div className="mercadopago-settings"><header className="admin-header"><span className="eyebrow">Cobros online</span><h1>Mercado Pago</h1><p>Configurá el checkout del showroom y probá las credenciales antes de recibir pagos reales.</p></header><section className="editor-card mercadopago-card"><div className="editor-card-heading"><div><span className="eyebrow">Configuración</span><h2>Checkout Pro</h2></div><span className={`integration-status ${isActive ? "is-active" : ""}`}>{isActive ? "Activo" : "Inactivo"}</span></div><label className="settings-switch"><input type="checkbox" checked={isActive} onChange={event => setIsActive(event.target.checked)} /><span>Habilitar pagos con Mercado Pago</span></label><label>Entorno<select value={environment} onChange={event => setEnvironment(event.target.value)}><option value="test">Pruebas</option><option value="production">Producción</option></select></label><label>Access Token{hasAccessToken && <small className="field-hint">Ya hay un token guardado. Dejá vacío para conservarlo.</small>}<input type="password" value={accessToken} onChange={event => setAccessToken(event.target.value)} placeholder={hasAccessToken ? "Token guardado" : "APP_USR-…"} autoComplete="new-password" /></label><label>Firma secreta del webhook{hasWebhookSecret && <small className="field-hint">Ya hay una firma guardada. Dejá vacío para conservarla.</small>}<input type="password" value={webhookSecret} onChange={event => setWebhookSecret(event.target.value)} placeholder="Firma de Webhooks de Mercado Pago" autoComplete="new-password" /></label><div className="settings-actions"><button type="button" className="button" onClick={save} disabled={loading}>{loading ? "Guardando…" : "Guardar configuración"}</button><button type="button" className="button secondary" onClick={testConnection} disabled={loading || !hasAccessToken}>{loading ? "Procesando…" : "Probar conexión"}</button></div>{message && <p className={`toast-notification ${messageType}`} role="status">{message}</p>}{lastTested && <p className="field-hint">Última prueba: {new Date(lastTested).toLocaleString("es-AR")}</p>}</section><section className="editor-card mercadopago-help"><span className="eyebrow">Pruebas</span><h2>Cómo validar el flujo</h2><ol><li>Usá el entorno <strong>Pruebas</strong> y las credenciales de prueba.</li><li>Guardá la configuración y ejecutá “Probar conexión”.</li><li>Creá un pedido desde el carrito y completá el checkout con un usuario comprador de prueba.</li><li>Revisá el pedido y el stock cuando llegue el webhook.</li></ol><p>El Access Token se cifra antes de guardarse y nunca se envía al navegador.</p></section></div>;
}
