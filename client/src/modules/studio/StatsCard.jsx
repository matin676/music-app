import { motion } from "framer-motion";

const StatsCard = ({
  title,
  value,
  change = 0,
  trend = "neutral",
  icon,
  color,
}) => {
  const isPositive = trend === "up";
  const isNegative = trend === "down";

  return (
    <motion.div
      className="bg-surface-low hover:bg-surface-card border border-white/8 hover:border-white/16 p-5 sm:p-6 rounded-[24px] flex flex-col justify-between relative overflow-hidden group transition-colors shadow-lg"
      whileHover={{ translateY: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
    >
      {/* Background Gradient Glow */}
      <div
        className="absolute top-0 right-0 w-32 h-32 bg-current opacity-[0.04] blur-3xl rounded-full -mr-10 -mt-10 transition-opacity group-hover:opacity-[0.09]"
        style={{ color }}
      />

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center text-2xl border border-white/8"
          style={{ backgroundColor: `${color}18`, color }}
        >
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        <div
          className={`flex items-center gap-1 text-xs font-mono font-semibold px-2.5 py-1 rounded-full border ${
            isPositive
              ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
              : isNegative
                ? "text-rose-400 bg-rose-500/10 border-rose-500/20"
                : "text-zinc-400 bg-white/4 border-white/8"
          }`}
        >
          <span className="material-symbols-outlined text-sm">
            {isPositive
              ? "trending_up"
              : isNegative
                ? "trending_down"
                : "trending_flat"}
          </span>
          <span>{Math.abs(change ?? 0)}%</span>
        </div>
      </div>

      <div className="relative z-10">
        <h3 className="text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-1">
          {title}
        </h3>
        <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {value}
        </p>
      </div>
    </motion.div>
  );
};

export default StatsCard;
