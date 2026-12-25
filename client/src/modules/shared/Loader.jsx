export default function Loader({ type = "default", count = 8 }) {
  if (type === "grid") {
    return (
      <div className="w-full grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-5 pt-4">
        {[...Array(count)].map((_, i) => (
          <div key={i} className="flex flex-col gap-3 p-3 rounded-[24px] bg-surface-low border border-white/6 animate-pulse">
            <div className="w-full aspect-square bg-surface-card rounded-[18px]" />
            <div className="w-3/4 h-4 bg-surface-high rounded-full" />
            <div className="w-1/2 h-3 bg-surface-card rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (type === "list") {
    return (
      <div className="w-full flex flex-col gap-2.5 pt-2">
        {[...Array(Math.min(count, 8))].map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 py-3 px-3.5 animate-pulse rounded-2xl bg-surface-low border border-white/6"
          >
            <div className="w-11 h-11 bg-surface-card rounded-xl shrink-0" />
            <div className="flex flex-col gap-2 flex-1">
              <div className="w-1/3 h-4 bg-surface-high rounded-full" />
              <div className="w-1/4 h-3 bg-surface-card rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex w-full h-full min-h-[40vh] items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-[20px] bg-surface-card border border-teal-500/35 flex items-center justify-center shadow-[0_0_32px_rgba(20,184,166,0.18)]">
          <div className="flex gap-1 items-end h-5" aria-hidden="true">
            <div className="w-1 h-full bg-teal-400 rounded-full animate-eq-1" />
            <div className="w-1 h-full bg-teal-400 rounded-full animate-eq-2" />
            <div className="w-1 h-full bg-teal-400 rounded-full animate-eq-3" />
          </div>
        </div>
        <span className="text-[11px] font-mono text-zinc-500 tracking-[0.2em] uppercase">
          Loading Studio
        </span>
      </div>
    </div>
  );
}
