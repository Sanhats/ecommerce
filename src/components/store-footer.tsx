"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function StoreFooter() {
  const [shift, setShift] = useState("0px");
  useEffect(() => {
    const update = () => {
      const footer = document.querySelector<HTMLElement>(".gluma-footer");
      if (!footer) return;
      const bounds = footer.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
      setShift(`${(progress - .5) * -90}px`);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);

  return <footer className="gluma-footer" style={{ "--footer-shift": shift } as React.CSSProperties}>
    <div className="gluma-footer-backdrop" aria-hidden="true"><img src="https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=1800&q=80" alt="" /></div>
    <div className="gluma-footer-content">
    <div className="gluma-footer-top">
      <div className="gluma-footer-brand"><Link className="gluma-footer-logo" href="/tienda">LUNORA <small>FASHION</small></Link><p>Moda femenina para todos los días, elegida en Tucumán.</p><a className="gluma-footer-email" href="mailto:hola@lunora.com">hola@lunora.com ↗</a></div>
      <div className="gluma-footer-column"><b>Explorá</b><Link href="/tienda/productos">Productos</Link><a href="/tienda#colecciones">Colecciones</a><a href="/tienda#nosotros">Nuestra mirada</a></div>
      <div className="gluma-footer-column"><b>Ayuda</b><a href="/tienda#contacto">Contacto</a><a href="#">Envíos y retiros</a><a href="#">Guía de talles</a></div>
      <div className="gluma-footer-column"><b>Seguinos</b><a href="#">Instagram ↗</a><a href="#">WhatsApp ↗</a><a href="#">Pinterest ↗</a></div>
    </div>
    <div className="gluma-footer-bottom"><small>© 2026 Lunora Fashion</small><small>Hecho para tu estilo cotidiano</small><a href="#inicio">Volver arriba ↑</a></div>
    </div>
  </footer>;
}
