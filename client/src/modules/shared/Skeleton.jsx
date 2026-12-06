const Skeleton = ({ variant = "rect", className = "", width, height }) => {
  const base =
    "relative overflow-hidden bg-white/[0.06] before:absolute before:inset-0 before:bg-gradient-to-r before:from-transparent before:via-white/[0.08] before:to-transparent before:animate-shimmer before:translate-x-[-200%]";

  const variants = {
    rect: "rounded-xl",
    circle: "rounded-full",
    text: "rounded h-4",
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
  <div className="flex flex-col gap-3 p-3 rounded-2xl">
    <Skeleton variant="rect" className="w-full aspect-square" />
    <div className="flex flex-col gap-2 px-1">
      <Skeleton variant="text" className="w-3/4 h-4" />
      <Skeleton variant="text" className="w-1/2 h-3" />
    </div>
  </div>
);

export const ArtistCardSkeleton = () => (
  <div className="shrink-0 flex flex-col items-center gap-3 w-32">
    <Skeleton variant="circle" className="w-28 h-28" />
    <Skeleton variant="text" className="w-20 h-4" />
  </div>
);

export const SongRowSkeleton = () => (
  <div className="w-full flex items-center gap-4 p-3 rounded-xl">
    <Skeleton variant="rect" className="w-11 h-11 shrink-0" />
    <div className="flex-1 flex flex-col gap-2 min-w-0">
      <Skeleton variant="text" className="w-36 h-4" />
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
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 md:p-8 rounded-3xl bg-white/[0.03] border border-white/[0.06]">
    <div className="lg:col-span-7 flex flex-col justify-center gap-4">
      <Skeleton variant="text" className="w-32 h-5" />
      <Skeleton variant="text" className="w-3/4 h-10" />
      <Skeleton variant="text" className="w-2/3 h-4" />
      <div className="flex gap-3 mt-2">
        <Skeleton variant="rect" className="w-36 h-11 rounded-full" />
        <Skeleton variant="rect" className="w-32 h-11 rounded-full" />
      </div>
    </div>
    <div className="lg:col-span-5 space-y-2.5">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} variant="rect" className="w-full h-14 rounded-xl" />
      ))}
    </div>
  </div>
);

export default Skeleton;
