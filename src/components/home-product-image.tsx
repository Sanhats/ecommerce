"use client";

import { useState } from "react";

type ProductImage = { url: string; alt_text: string | null };

export default function HomeProductImage({ images, alt }: { images: ProductImage[]; alt: string }) {
  const candidates = images.map(image => image.url).filter(Boolean);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const currentUrl = candidates[candidateIndex];

  if (!currentUrl) return <span className="home-image-fallback">Imagen no disponible</span>;

  return <img src={currentUrl} alt={alt} loading="lazy" decoding="async" onError={() => setCandidateIndex(index => index + 1)} />;
}
