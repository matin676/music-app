import { motion } from "framer-motion";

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
      "bg-amber-500 text-zinc-950 font-bold hover:bg-amber-400 shadow-[0_6px_22px_rgba(245,158,11,0.28)]",
    secondary:
      "bg-white/8 text-zinc-100 hover:bg-white/14 border border-white/12 hover:border-white/25",
    ghost:
      "bg-transparent text-zinc-400 hover:text-white hover:bg-white/6",
  };

  const sizeStyles = {
    sm: "px-3.5 py-2 text-xs gap-1.5",
    md: "px-5 py-2.5 text-sm gap-2",
    lg: "px-7 py-3.5 text-base gap-2.5",
    icon: "w-9 h-9 p-0 justify-center",
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.15 }}
      onClick={onClick}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center
        rounded-xl font-semibold
        transition-all duration-200 cursor-pointer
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
