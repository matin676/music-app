const Skeleton = ({ variant = "rect", className = "", width, height }) => {
  const base =
    "relative overflow-hidden bg-surface-card before:absolute before:inset-0 before:bg-linear-to-r before:from-transparent before:via-white/6 before:to-transparent before:animate-shimmer before:translate-x-[-200%]";

  const variants = {
    rect: "rounded-[20px]",
    circle: "rounded-full",
    text: "rounded-full h-4",
  };

  return (
    <div
      className={`${base} ${variants[variant] || ""} ${className}`}
      style={{ width, height }}
      aria-hidden="true"
      role="presentation"
    />
  );
};

export const SongCardSkeleton = () => (
  <div className="flex flex-col gap-3 p-3 rounded-[24px] bg-surface-low border border-white/6">
    <Skeleton variant="rect" className="w-full aspect-square rounded-[18px]" />
    <div className="flex flex-col gap-2 px-1 pb-1">
      <Skeleton variant="text" className="w-3/4 h-4" />
      <Skeleton variant="text" className="w-1/2 h-3" />
    </div>
  </div>
);

export const ArtistCardSkeleton = () => (
  <div className="shrink-0 flex flex-col items-center gap-3 w-36 p-3 rounded-[24px] bg-surface-low border border-white/6">
    <Skeleton variant="circle" className="w-26 h-26" />
    <Skeleton variant="text" className="w-20 h-3.5" />
  </div>
);

export const SongRowSkeleton = () => (
  <div className="w-full flex items-center gap-4 p-3 rounded-2xl bg-surface-low border border-white/5">
    <Skeleton variant="rect" className="w-11 h-11 rounded-xl shrink-0" />
    <div className="flex-1 flex flex-col gap-2 min-w-0">
      <Skeleton variant="text" className="w-40 h-4" />
      <Skeleton variant="text" className="w-24 h-3" />
    </div>
    <Skeleton variant="text" className="hidden sm:block w-10 h-3" />
    <div className="flex gap-2">
      <Skeleton variant="circle" className="w-8 h-8" />
      <Skeleton variant="circle" className="w-8 h-8" />
    </div>
  </div>
);

export const HeroSkeleton = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 md:p-8 rounded-[28px] bg-surface-low border border-white/8">
    <div className="lg:col-span-7 flex flex-col justify-center gap-4">
      <Skeleton variant="text" className="w-36 h-6 rounded-full" />
      <Skeleton variant="text" className="w-3/4 h-11 rounded-2xl" />
      <Skeleton variant="text" className="w-2/3 h-4" />
      <div className="flex gap-3 mt-2">
        <Skeleton variant="rect" className="w-36 h-11 rounded-full" />
        <Skeleton variant="rect" className="w-32 h-11 rounded-full" />
      </div>
    </div>
    <div className="lg:col-span-5 space-y-2.5">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} variant="rect" className="w-full h-14 rounded-2xl" />
      ))}
    </div>
  </div>
);

export default Skeleton;
