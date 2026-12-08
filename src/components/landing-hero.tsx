"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function LandingHero({ collectionSlug }: { collectionSlug: string }) {
  const [progress, setProgress] = useState(0);
  const targetProgress = useRef(0);
  const currentProgress = useRef(0);
  const frame = useRef<number | null>(null);
  useEffect(() => {
    const animate = () => {
      frame.current = null;
      currentProgress.current += (targetProgress.current - currentProgress.current) * .1;
      setProgress(Number(currentProgress.current.toFixed(4)));
      if (Math.abs(targetProgress.current - currentProgress.current) > .001) frame.current = window.requestAnimationFrame(animate);
    };
    const readScroll = () => {
      targetProgress.current = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
      if (frame.current === null) frame.current = window.requestAnimationFrame(animate);
    };
    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", readScroll);
    return () => {
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", readScroll);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, []);
  return <section id="inicio" className="landing-v2-hero" style={{ "--landing-progress": progress } as React.CSSProperties}>
    <img className="landing-v2-hero-image" src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=2000&q=90" alt="Moda femenina de temporada" />
    <div className="landing-v2-hero-shade" />
    <span className="landing-v2-hero-word" aria-hidden="true">LUNORA</span>
    <div className="landing-v2-hero-copy"><h1>Una nueva<br /><em>forma de vestir.</em></h1><p>Prendas elegidas para moverte con intención, todos los días.</p><div><Link className="store-shop-link store-shop-link-fill" href={`/tienda/coleccion/${collectionSlug}`}>Explorar colección</Link><Link className="store-shop-link store-shop-link-quiet" href="/tienda/productos">Ver productos</Link></div></div>
  </section>;
}
