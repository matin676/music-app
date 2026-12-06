import { memo } from "react";
import { motion } from "framer-motion";
import ProgressiveImage from "./ProgressiveImage";

const GlassCard = ({
  children,
  image,
  title,
  subtitle,
  className = "",
  onClick,
}) => {
  const isInteractive = Boolean(onClick);

  return (
    <motion.article
      whileHover={isInteractive ? { y: -3 } : undefined}
      whileTap={isInteractive ? { scale: 0.98 } : undefined}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      onClick={onClick}
      onKeyDown={
        isInteractive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick(e);
              }
            }
          : undefined
      }
      tabIndex={isInteractive ? 0 : undefined}
      role={isInteractive ? "button" : undefined}
      aria-label={
        isInteractive && title
          ? `${title}${subtitle ? ` — ${subtitle}` : ""}`
          : undefined
      }
      className={`
        group relative flex flex-col
        bg-[#15151d] hover:bg-[#1d1d28]
        border border-white/[0.06] hover:border-amber-500/30
        rounded-2xl shadow-sm hover:shadow-xl
        overflow-hidden
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400
        ${isInteractive ? "cursor-pointer" : ""}
        transition-all duration-250
        ${className}
      `}
    >
      {image && (
        <div className="relative w-full aspect-square overflow-hidden bg-[#101016]">
          <ProgressiveImage
            src={image}
            width={420}
            alt={
              title
                ? `${title}${subtitle ? ` by ${subtitle}` : ""} artwork`
                : "Cover artwork"
            }
            wrapperClassName="w-full h-full"
            className="transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
      )}

      {(title || subtitle) && (
        <div className="p-3.5 flex flex-col gap-0.5 min-w-0">
          {title && (
            <h3 className="text-sm font-bold text-zinc-100 truncate font-sans group-hover:text-amber-300 transition-colors">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-xs text-zinc-400 truncate font-medium">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {children}
    </motion.article>
  );
};

export default memo(GlassCard);
