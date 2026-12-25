import { motion } from "framer-motion";
import { TAP_SPRING } from "@/utils/motion";

const GlassButton = ({
  children,
  onClick,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  icon: Icon,
  ...rest
}) => {
  const variantStyles = {
    primary:
      "bg-teal-500 text-black font-bold hover:bg-teal-400 shadow-[0_6px_26px_rgba(20,184,166,0.3)]",
    secondary:
      "bg-surface-card text-zinc-100 hover:bg-surface-high border border-white/10 hover:border-white/22",
    ghost:
      "bg-transparent text-zinc-400 hover:text-white hover:bg-surface-card",
  };

  const sizeStyles = {
    sm: "px-4 py-2 text-xs gap-1.5",
    md: "px-5 py-2.5 text-sm gap-2",
    lg: "px-7 py-3.5 text-base gap-2.5",
    icon: "w-10 h-10 p-0 justify-center",
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={TAP_SPRING}
      onClick={onClick}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center
        rounded-full font-semibold
        transition-colors duration-200 cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variantStyles[variant] || variantStyles.primary}
        ${sizeStyles[size] || sizeStyles.md}
        ${className}
      `}
      {...rest}
    >
      {Icon && <Icon className="text-lg" />}
      {children}
    </motion.button>
  );
};

export default GlassButton;
