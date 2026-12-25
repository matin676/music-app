import { useMemo } from "react";

const RANGE_LABELS = {
  "7d": "Last 7 days engagement breakdown",
  "30d": "Last 30 days engagement breakdown",
  "90d": "Last 90 days weekly breakdown",
  "1y": "Last 12 months engagement breakdown",
};

const ActivityChart = ({ data: providedData, range = "7d" }) => {
  const data = useMemo(() => {
    if (!Array.isArray(providedData) || providedData.length === 0) {
      return [];
    }
    return providedData;
  }, [providedData]);

  const maxPlays = Math.max(
    1,
    ...data.map((d) => Math.max(d.plays || 0, d.users || 0)),
  );
  const hasActivity = data.some(
    (d) => (d.plays || 0) > 0 || (d.users || 0) > 0,
  );

  return (
    <div className="w-full h-full p-5 sm:p-6 bg-surface-low border border-white/8 rounded-[24px] flex flex-col shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            User Activity
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400">
            {RANGE_LABELS[range] || RANGE_LABELS["7d"]}
          </p>
        </div>
        <div className="flex gap-4 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
            <span className="text-zinc-300">Plays</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            <span className="text-zinc-300">Users</span>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 text-sm">
          <span className="material-symbols-outlined text-4xl mb-2 opacity-40">
            bar_chart
          </span>
          <p>No activity recorded in this period</p>
        </div>
      ) : (
        <div className="relative flex-1 flex items-end gap-1 md:gap-2 mt-2 mb-6 ml-8">
          {/* Y-Axis Grid Lines (Visual only) */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-10">
            <div className="w-full h-px bg-white" />
            <div className="w-full h-px bg-white" />
            <div className="w-full h-px bg-white" />
            <div className="w-full h-px bg-white" />
            <div className="w-full h-px bg-white" />
          </div>

          {/* Y-Axis Labels */}
          <div className="absolute top-0 bottom-0 -left-8 flex flex-col justify-between text-[11px] text-zinc-500 font-mono tabular-nums py-1">
            <span>{hasActivity ? maxPlays : 0}</span>
            <span>{hasActivity ? Math.floor(maxPlays * 0.75) : 0}</span>
            <span>{hasActivity ? Math.floor(maxPlays * 0.5) : 0}</span>
            <span>{hasActivity ? Math.floor(maxPlays * 0.25) : 0}</span>
            <span>0</span>
          </div>

          {data.map((item, index) => (
            <div
              key={`${item.day}-${index}`}
              className="relative flex-1 h-full flex items-end justify-center group min-w-0"
            >
              {/* Hover Tooltip Overlay */}
              <div className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-surface-card border border-white/12 px-3 py-2 rounded-2xl shadow-xl text-xs whitespace-nowrap z-20">
                  <div className="font-bold text-white mb-1">{item.day}</div>
                  <div className="flex items-center gap-2 text-zinc-300 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                    <span>{item.plays} Plays</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-300 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                    <span>{item.users} Users</span>
                  </div>
                </div>
              </div>

              {/* Bars */}
              <div className="w-full max-w-[40px] h-full flex items-end justify-center relative gap-0.5 md:gap-1">
                <div
                  className="w-1/2 bg-linear-to-t from-teal-500/45 to-teal-500 rounded-t-sm transition-all duration-500 group-hover:brightness-110"
                  style={{ height: `${((item.plays || 0) / maxPlays) * 100}%` }}
                />
                <div
                  className="w-1/2 bg-linear-to-t from-sky-400/45 to-sky-400 rounded-t-sm transition-all duration-500 group-hover:brightness-110"
                  style={{ height: `${((item.users || 0) / maxPlays) * 100}%` }}
                />
              </div>

              {/* X-Axis Label */}
              {(data.length <= 14 ||
                index % 5 === 0 ||
                index === data.length - 1) && (
                <span className="absolute -bottom-6 text-[11px] text-zinc-500 font-mono truncate max-w-full">
                  {item.day}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ActivityChart;
