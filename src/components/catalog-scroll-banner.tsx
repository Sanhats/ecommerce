"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

type CatalogScrollBannerProps = {
  label: string;
  title: string;
  image?: string;
  alt?: string;
};

export default function CatalogScrollBanner({ label, title, image, alt }: CatalogScrollBannerProps) {
  const bannerRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;

    const updateProgress = () => {
      frame = 0;
      const element = bannerRef.current;
      if (!element) return;
      const distance = Math.max(0, -element.getBoundingClientRect().top);
      const nextProgress = Math.min(1, distance / Math.max(window.innerHeight * 0.7, 1));
      setProgress(Number(nextProgress.toFixed(3)));
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={bannerRef}
      className={`catalog-scroll-banner${progress > 0.02 ? " is-compressing" : ""}`}
      style={{ "--catalog-collapse": progress } as CSSProperties}
      aria-label={title}
    >
      <div className="catalog-scroll-banner-inner">
        {image ? <img src={image} alt={alt || title} /> : <div className="catalog-scroll-banner-placeholder" />}
        <div className="catalog-scroll-banner-shade" />
        <div className="catalog-scroll-banner-copy">
          <span>{label}</span>
          <h1>{title}</h1>
        </div>
        <div className="catalog-scroll-banner-note">Deslizá para explorar</div>
      </div>
    </section>
  );
}
