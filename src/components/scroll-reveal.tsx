"use client";

import { useEffect, useRef, useState } from "react";

export default function ScrollReveal({ children, className, id }: { children: React.ReactNode; className: string; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [parallax, setParallax] = useState({ section: "0px", image: "0px", imageX: "0px", copyX: "0px", copyY: "0px", tilt: "0deg", accentX: "0px" });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const updateParallax = () => {
      const bounds = element.getBoundingClientRect();
      const start = window.innerHeight * .82;
      const end = window.innerHeight * .28;
      const progress = Math.max(0, Math.min(1, (start - bounds.top) / Math.max(1, start - end)));
      const eased = progress * progress * (3 - 2 * progress);
      const copyStart = -145;
      setParallax({ section: "0px", image: "0px", imageX: "0px", copyX: "0px", copyY: `${copyStart + eased * Math.abs(copyStart)}px`, tilt: "0deg", accentX: "0px" });
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
      }
    }, { threshold: .12, rootMargin: "0px 0px -40px" });
    observer.observe(element);
    updateParallax();
    window.addEventListener("scroll", updateParallax, { passive: true });
    window.addEventListener("resize", updateParallax);
    return () => { observer.disconnect(); window.removeEventListener("scroll", updateParallax); window.removeEventListener("resize", updateParallax); };
  }, []);

  return <section ref={ref} id={id} style={{ "--section-shift": parallax.section, "--section-image-shift": parallax.image, "--section-image-x": parallax.imageX, "--section-copy-x": parallax.copyX, "--section-copy-y": parallax.copyY, "--section-tilt": parallax.tilt, "--section-accent-x": parallax.accentX } as React.CSSProperties} className={`scroll-reveal ${className}${visible ? " is-visible" : ""}`}>{children}</section>;
}
