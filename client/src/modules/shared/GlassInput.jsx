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
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-amber-400 transition-colors duration-200" />
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className={`
          w-full bg-white/[0.04]
          border border-white/10
          rounded-xl py-3
          ${Icon ? "pl-12" : "pl-4"} pr-4
          text-white placeholder:text-zinc-500
          focus:outline-none focus:border-amber-500/60 focus:bg-white/[0.07]
          focus:ring-2 focus:ring-amber-500/20
          transition-all duration-200
        `}
        {...rest}
      />
    </div>
  );
};

export default GlassInput;
