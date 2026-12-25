import { useState } from "react";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

/**
 * ProgressiveImage - Aspect-locked image with smooth AMOLED shimmer decode fade-in & zero CLS.
 */
const ProgressiveImage = ({
  src,
  alt,
  width = 400,
  priority = false,
  className = "",
  wrapperClassName = "",
  fallbackIcon = "music_note",
}) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const optimizedSrc = src ? getOptimizedImageUrl(src, { width }) : null;

  return (
    <div
      className={`relative overflow-hidden bg-surface-low ${wrapperClassName}`}
    >
      {optimizedSrc && !errored ? (
        <>
          {!loaded && (
            <div
              className="absolute inset-0 bg-surface-card before:absolute before:inset-0 before:bg-linear-to-r before:from-transparent before:via-white/6 before:to-transparent before:animate-shimmer before:translate-x-[-200%]"
              aria-hidden="true"
            />
          )}
          <img
            src={optimizedSrc}
            alt={alt}
            decoding="async"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              loaded ? "opacity-100" : "opacity-0"
            } ${className}`}
          />
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-surface-card text-zinc-600">
          <span className="material-symbols-outlined text-3xl">
            {fallbackIcon}
          </span>
        </div>
      )}
    </div>
  );
};

export default ProgressiveImage;
