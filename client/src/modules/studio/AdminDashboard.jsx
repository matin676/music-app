import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import StatsCard from "./StatsCard";
import ActivityChart from "./ActivityChart";
import TopSongsTable from "./TopSongsTable";

import { useStats } from "@/hooks/queries";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [range, setRange] = useState("7d");
  const { data: statsData, isLoading } = useStats(range);

  const stats = [
    {
      title: "Total Songs",
      value: statsData?.totalSongs?.[0]?.count || 0,
      change: statsData?.periodChange?.songs?.change ?? 0,
      trend: statsData?.periodChange?.songs?.trend || "neutral",
      icon: "music_note",
      color: "#14b8a6",
    },
    {
      title: "Categories",
      value: statsData?.categoriesCount?.[0]?.count || 0,
      change: 0,
      trend: "neutral",
      icon: "category",
      color: "#38bdf8",
    },
    {
      title: "Total Plays",
      value: (
        statsData?.totalPlays?.[0]?.count ??
        statsData?.totalPlays?.[0]?.total ??
        0
      ).toLocaleString(),
      change: statsData?.periodChange?.plays?.change ?? 0,
      trend: statsData?.periodChange?.plays?.trend || "neutral",
      icon: "play_arrow",
      color: "#34d399",
    },
    {
      title: "Artists",
      value: statsData?.artistsCount?.[0]?.count || 0,
      change: statsData?.periodChange?.artists?.change ?? 0,
      trend: statsData?.periodChange?.artists?.trend || "neutral",
      icon: "mic",
      color: "#a78bfa",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      className="w-full min-w-0 flex flex-col gap-7 pb-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.header
        className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4"
        variants={itemVariants}
      >
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-teal-400 font-bold">
            Studio Telemetry
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-1">
            Analytics Central
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base mt-1">
            Platform performance, streams, and catalog activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-surface-low rounded-full p-1 border border-white/8">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Analytics time range"
              className="bg-transparent text-zinc-200 text-xs sm:text-sm font-semibold px-3.5 py-2 pr-8 focus:outline-none cursor-pointer appearance-none"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23a1a1aa' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 0.65rem center",
              }}
            >
              <option value="7d" className="bg-surface-card text-zinc-200">
                Last 7 days
              </option>
              <option value="30d" className="bg-surface-card text-zinc-200">
                Last 30 days
              </option>
              <option value="90d" className="bg-surface-card text-zinc-200">
                Last 90 days
              </option>
              <option value="1y" className="bg-surface-card text-zinc-200">
                Last year
              </option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => navigate("/admin/songs/upload")}
            className="h-10 px-5 rounded-full bg-teal-500 hover:bg-teal-400 text-black font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-[0_6px_22px_rgba(20,184,166,0.3)] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Upload Track
          </button>
        </div>
      </motion.header>

      {/* Stats Grid */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        variants={itemVariants}
      >
        {stats.map((stat, index) => (
          <StatsCard key={index} {...stat} />
        ))}
      </motion.div>

      {/* Charts & Tables Section */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0"
        variants={itemVariants}
      >
        {/* Main Chart */}
        <div className="lg:col-span-2 min-h-[340px] lg:h-[400px] min-w-0">
          <ActivityChart data={statsData?.dailyActivity} range={range} />
        </div>

        {/* Top Songs Table */}
        <div className="lg:col-span-1 bg-surface-low border border-white/8 rounded-[24px] p-5 sm:p-6 flex flex-col lg:h-[400px] min-w-0 shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display text-lg font-bold text-white">
              Top Songs
            </h3>
            <button
              type="button"
              onClick={() => navigate("/admin/songs")}
              className="text-xs font-bold text-teal-400 hover:text-teal-300 transition-colors uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All
            </button>
          </div>
          <div className="flex-1 lg:overflow-y-auto pr-1 custom-scrollbar">
            <TopSongsTable songs={statsData?.topSongs || []} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AdminDashboard;
