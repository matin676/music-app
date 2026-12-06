import { useState } from "react";
import { getOptimizedImageUrl } from "@/utils/cloudinary";

/**
 * ProgressiveImage — Aspect-locked image with smooth decode fade-in & zero CLS.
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
      className={`relative overflow-hidden bg-[#12121a] ${wrapperClassName}`}
    >
      {optimizedSrc && !errored ? (
        <>
          {!loaded && (
            <div
              className="absolute inset-0 bg-white/[0.04] animate-pulse"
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
        <div className="w-full h-full flex items-center justify-center bg-[#15151e] text-zinc-600">
          <span className="material-symbols-outlined text-3xl">
            {fallbackIcon}
          </span>
        </div>
      )}
    </div>
  );
};

export default ProgressiveImage;
