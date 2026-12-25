import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { DestinationPhoto } from "../../lib/destinationPhotos";

export function PhotoCarousel({
  images,
  alt,
  className,
  imgClassName,
  autoPlay = true,
  intervalMs = 4000,
  controls = false,
}: {
  images: DestinationPhoto[];
  alt: string;
  className?: string;
  imgClassName?: string;
  autoPlay?: boolean;
  intervalMs?: number;
  controls?: boolean;
}) {
  const reduce = Boolean(useReducedMotion()) || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slides = useMemo(() => {
    const seen = new Set<string>();
    return images.filter((image) => {
      const url = image.url.trim();
      if (!url || seen.has(url)) return false;
      seen.add(url);
      return true;
    });
  }, [images]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const active = count ? index % count : 0;

  useEffect(() => {
    if (!autoPlay || reduce || paused || count < 2) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, count, intervalMs, paused, reduce]);

  if (!count) return null;
  if (count === 1) {
    return <img src={slides[0].url} alt={slides[0].alt || alt} className={imgClassName || className} />;
  }

  return (
    <div
      className={`photo-carousel ${className ?? ""}`.trim()}
      aria-roledescription="carousel"
      aria-label={`${alt} photos`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((slide, slideIndex) => (
        <img
          key={slide.url}
          src={slide.url}
          alt={slideIndex === active ? slide.alt || alt : ""}
          className={`${imgClassName ?? ""} ${slideIndex === active ? "is-active" : ""}`.trim()}
          aria-hidden={slideIndex !== active}
        />
      ))}
      {controls ? (
        <>
          <button
            type="button"
            className="photo-carousel-nav is-prev"
            aria-label="Previous photo"
            onClick={() => setIndex((value) => (value - 1 + count) % count)}
          >
            <ChevronLeft size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="photo-carousel-nav is-next"
            aria-label="Next photo"
            onClick={() => setIndex((value) => (value + 1) % count)}
          >
            <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <div className="photo-carousel-dots">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.url}
                type="button"
                className={slideIndex === active ? "is-active" : ""}
                aria-label={`Show photo ${slideIndex + 1}`}
                aria-current={slideIndex === active ? "true" : undefined}
                onClick={() => setIndex(slideIndex)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="photo-carousel-dots is-passive" aria-hidden="true">
          {slides.map((slide, slideIndex) => (
            <span key={slide.url} className={slideIndex === active ? "is-active" : ""} />
          ))}
        </div>
      )}
    </div>
  );
}
