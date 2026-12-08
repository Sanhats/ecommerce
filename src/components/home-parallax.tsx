"use client";

import { useEffect, useRef, useState } from "react";

export default function HomeParallax({ className, children, ...props }: React.HTMLAttributes<HTMLElement> & { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame: number | null = null;
    let target = 0;
    let current = 0;
    const animate = () => {
      frame = null;
      current += (target - current) * .1;
      setProgress(Number(current.toFixed(4)));
      if (Math.abs(target - current) > .001) frame = window.requestAnimationFrame(animate);
    };
    const readPosition = () => {
      const element = ref.current;
      if (!element) return;
      const bounds = element.getBoundingClientRect();
      const range = Math.max(1, window.innerHeight + bounds.height);
      const value = Math.max(-1, Math.min(1, (window.innerHeight - bounds.top) / range * 2 - 1));
      target = value;
      if (frame === null) frame = window.requestAnimationFrame(animate);
    };
    readPosition();
    window.addEventListener("scroll", readPosition, { passive: true });
    window.addEventListener("resize", readPosition);
    return () => { window.removeEventListener("scroll", readPosition); window.removeEventListener("resize", readPosition); if (frame !== null) window.cancelAnimationFrame(frame); };
  }, []);
  return <section ref={ref} {...props} className={className} style={{ ...props.style, "--home-parallax": progress } as React.CSSProperties}>{children}</section>;
}
