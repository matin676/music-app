import { memo } from "react";
import { motion } from "framer-motion";
import ProgressiveImage from "./ProgressiveImage";
import { EXPRESSIVE_SPRING, TAP_SPRING } from "@/utils/motion";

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
      whileHover={isInteractive ? { y: -4 } : undefined}
      whileTap={isInteractive ? { scale: 0.97 } : undefined}
      transition={isInteractive ? EXPRESSIVE_SPRING : TAP_SPRING}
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
          ? `${title}${subtitle ? ` - ${subtitle}` : ""}`
          : undefined
      }
      className={`
        group relative flex flex-col
        bg-surface-card hover:bg-surface-high
        border border-white/8 hover:border-teal-500/35
        rounded-3xl
        overflow-hidden
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400
        ${isInteractive ? "cursor-pointer" : ""}
        transition-colors duration-200
        ${className}
      `}
    >
      {image && (
        <div className="relative w-full aspect-square overflow-hidden bg-surface-low">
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
          <div className="absolute inset-0 bg-linear-to-t from-black/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
      )}

      {(title || subtitle) && (
        <div className="p-3.5 flex flex-col gap-0.5 min-w-0">
          {title && (
            <h3 className="text-sm font-bold text-zinc-100 truncate font-sans group-hover:text-teal-300 transition-colors">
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
