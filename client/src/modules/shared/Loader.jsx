export default function Loader({ type = "default", count = 8 }) {
  if (type === "grid") {
    return (
      <div className="w-full grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-5 pt-4">
        {[...Array(count)].map((_, i) => (
          <div key={i} className="flex flex-col gap-3 animate-pulse">
            <div className="w-full aspect-square bg-white/5 rounded-2xl" />
            <div className="w-3/4 h-4 bg-white/10 rounded" />
            <div className="w-1/2 h-3 bg-white/5 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (type === "list") {
    return (
      <div className="w-full flex flex-col gap-2 pt-2">
        {[...Array(Math.min(count, 8))].map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 py-3 px-3 animate-pulse rounded-xl bg-white/5"
          >
            <div className="w-10 h-10 bg-white/10 rounded-lg shrink-0" />
            <div className="flex flex-col gap-2 flex-1">
              <div className="w-1/3 h-4 bg-white/10 rounded" />
              <div className="w-1/4 h-3 bg-white/5 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex w-full h-full min-h-[40vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center animate-pulse">
          <span className="material-symbols-outlined text-2xl text-amber-400">
            graphic_eq
          </span>
        </div>
        <span className="text-xs font-mono text-zinc-500 tracking-wider uppercase">
          Loading Studio
        </span>
      </div>
    </div>
  );
}
