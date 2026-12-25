import { useEffect, useState } from "react";
import { FastAverageColor } from "fast-average-color";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

const DEFAULT_RGB = [20, 184, 166]; // Refined Studio Teal fallback

/**
 * Extracts a dark-clamped RGB triplet from an artwork image URL so AMOLED
 * canvases stay deep black while retaining subtle organic album-art ambience.
 */
export function useArtworkAmbience(imageURL) {
  const [rgb, setRgb] = useState(DEFAULT_RGB);

  useEffect(() => {
    let cancelled = false;
    if (!imageURL) {
      setRgb(DEFAULT_RGB);
      return;
    }

    const fac = new FastAverageColor();
    const optimized = getOptimizedImageUrl(imageURL, { width: 120 });

    fac
      .getColorAsync(optimized, { crossOrigin: "Anonymous" })
      .then((color) => {
        if (cancelled || !Array.isArray(color?.value)) return;
        const [r, g, b] = color.value;
        const clamped = [
          Math.max(12, Math.min(220, Math.round(r))),
          Math.max(12, Math.min(220, Math.round(g))),
          Math.max(14, Math.min(220, Math.round(b))),
        ];
        setRgb(clamped);
      })
      .catch(() => {
        if (!cancelled) setRgb(DEFAULT_RGB);
      })
      .finally(() => {
        fac.destroy();
      });

    return () => {
      cancelled = true;
    };
  }, [imageURL]);

  const [r, g, b] = rgb;
  return {
    rgb,
    glowRgba: (alpha = 0.22) => `rgba(${r}, ${g}, ${b}, ${alpha})`,
    surfaceRgba: (alpha = 0.9) =>
      `rgba(${Math.round(r * 0.16)}, ${Math.round(g * 0.16)}, ${Math.round(b * 0.16)}, ${alpha})`,
  };
}
