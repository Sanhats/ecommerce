"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type HeroStyle = React.CSSProperties & { "--hero-progress": string; "--hero-image-scale": string; "--hero-image-x": string; "--hero-image-y": string; "--hero-copy-x": string; "--hero-copy-y": string; "--hero-copy-rotate": string; "--hero-copy-scale": string; "--hero-copy-opacity": string; "--hero-word-x": string };

export default function Hero3D({ collectionSlug }: { collectionSlug: string; featuredProduct: unknown }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<HeroStyle>({ "--hero-progress": "0", "--hero-image-scale": "1.08", "--hero-image-x": "0px", "--hero-image-y": "0px", "--hero-copy-x": "0px", "--hero-copy-y": "0px", "--hero-copy-rotate": "0deg", "--hero-copy-scale": "1", "--hero-copy-opacity": "1", "--hero-word-x": "0px" });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scene = sceneRef.current;
      if (!scene) return;
      const bounds = scene.getBoundingClientRect();
      const travel = Math.max(1, scene.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -bounds.top / travel));
      const started = Math.max(0, Math.min(1, (progress - .03) / .7));
      const motion = started * started * (3 - 2 * started);
      setStyle({ "--hero-progress": motion.toFixed(4), "--hero-image-scale": "1.08", "--hero-image-x": "0px", "--hero-image-y": "0px", "--hero-copy-x": `${motion * -420}px`, "--hero-copy-y": `${motion * 130}px`, "--hero-copy-rotate": `${motion * -7}deg`, "--hero-copy-scale": `${1 - motion * .22}`, "--hero-copy-opacity": `${1 - motion * .9}`, "--hero-word-x": `${motion * 480}px` });
      document.documentElement.style.setProperty("--store-hero-scroll", progress.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={sceneRef} className="hero-scroll-scene store-hero-scene"><section id="inicio" className="store-hero-rebuild" style={style}>
    <div className="store-hero-photo"><img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1800&q=85" alt="Campaña de moda femenina de temporada" /></div>
    <div className="store-hero-wash" />
    <div className="store-hero-word" aria-hidden="true">LUNORA</div>
    <div className="store-hero-content"><div className="store-hero-copy-text"><span className="store-hero-kicker">Primavera / Verano · Tucumán</span><h1>Vestite<br /><em>de vos.</em></h1><p>Prendas livianas y siluetas que acompañan tu forma de moverte esta temporada.</p></div><div className="store-hero-actions"><Link className="gluma-button" href={`/tienda/coleccion/${collectionSlug}`}>Ver colección <span>→</span></Link><Link className="gluma-button gluma-button-light" href="/tienda/productos">Explorar prendas</Link></div></div>
  </section></div>;
}
