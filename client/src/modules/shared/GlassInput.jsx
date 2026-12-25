const GlassInput = ({
  type = "text",
  placeholder,
  value,
  onChange,
  icon: Icon,
  className = "",
  id,
  "aria-label": ariaLabel,
  ...rest
}) => {
  return (
    <div className={`relative group ${className}`}>
      {Icon && (
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-teal-400 transition-colors duration-200" />
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className={`
          w-full bg-surface-low
          border border-white/10
          rounded-2xl py-3
          ${Icon ? "pl-12" : "pl-4"} pr-4
          text-white placeholder:text-zinc-500
          focus:outline-none focus:border-teal-500/70 focus:bg-surface-card
          focus:ring-2 focus:ring-teal-500/20
          transition-all duration-200
        `}
        {...rest}
      />
    </div>
  );
};

export default GlassInput;
