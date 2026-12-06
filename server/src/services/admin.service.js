const User = require("../../models/user");
const Song = require("../../models/song");
const Artist = require("../../models/artist");
const Album = require("../../models/album");
const PlayHistory = require("../../models/playHistory");
const songService = require("./song.service");

function calcPeriodDelta(currentCount, previousCount) {
  if (previousCount === 0 && currentCount === 0) {
    return { change: 0, trend: "neutral" };
  }
  if (previousCount === 0 && currentCount > 0) {
    return { change: 100, trend: "up" };
  }
  const pct = Math.round(((currentCount - previousCount) / previousCount) * 100);
  return {
    change: Math.abs(pct),
    trend: pct > 0 ? "up" : pct < 0 ? "down" : "neutral",
  };
}

function getUtcDateKey(date) {
  return date.toISOString().slice(0, 10);
}

function getUtcMonthKey(date) {
  return date.toISOString().slice(0, 7);
}

function buildWindowSpec(range) {
  const now = new Date();
  const todayUtcStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  if (range === "1y") {
    const currentStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
    );
    const prevStart = new Date(
      Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth() - 11, 1),
    );
    const buckets = [];
    for (let i = 0; i < 12; i += 1) {
      const d = new Date(
        Date.UTC(
          currentStart.getUTCFullYear(),
          currentStart.getUTCMonth() + i,
          1,
        ),
      );
      buckets.push({
        key: getUtcMonthKey(d),
        day: d.toLocaleDateString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
      });
    }
    return {
      range: "1y",
      groupMode: "month",
      currentStart,
      prevStart,
      prevEnd: currentStart,
      buckets,
    };
  }

  const totalDays = range === "90d" ? 90 : range === "30d" ? 30 : 7;
  const currentStart = new Date(todayUtcStart);
  currentStart.setUTCDate(currentStart.getUTCDate() - (totalDays - 1));

  const prevStart = new Date(currentStart);
  prevStart.setUTCDate(prevStart.getUTCDate() - totalDays);

  if (range === "90d") {
    const buckets = [];
    for (let offset = 0; offset < 90; offset += 7) {
      const startDate = new Date(currentStart);
      startDate.setUTCDate(startDate.getUTCDate() + offset);
      const endDate = new Date(startDate);
      endDate.setUTCDate(endDate.getUTCDate() + 6);
      const dayKeys = [];
      for (let d = 0; d < 7 && offset + d < 90; d += 1) {
        const cur = new Date(startDate);
        cur.setUTCDate(cur.getUTCDate() + d);
        dayKeys.push(getUtcDateKey(cur));
      }
      buckets.push({
        key: getUtcDateKey(startDate),
        dayKeys,
        day: startDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
      });
    }
    return {
      range: "90d",
      groupMode: "week",
      currentStart,
      prevStart,
      prevEnd: currentStart,
      buckets,
    };
  }

  const buckets = [];
  for (let i = 0; i < totalDays; i += 1) {
    const d = new Date(currentStart);
    d.setUTCDate(d.getUTCDate() + i);
    buckets.push({
      key: getUtcDateKey(d),
      day:
        totalDays === 7
          ? d.toLocaleDateString("en-US", {
              weekday: "short",
              timeZone: "UTC",
            })
          : d.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            }),
    });
  }

  return {
    range: totalDays === 30 ? "30d" : "7d",
    groupMode: "day",
    currentStart,
    prevStart,
    prevEnd: currentStart,
    buckets,
  };
}

class AdminService {
  /**
   * Get comprehensive real database-backed dashboard statistics
   * @param {string} range - Timeframe ('7d' | '30d' | '90d' | '1y')
   * @returns {Promise<Object>}
   */
  async getDashboardStats(range = "7d") {
    const windowSpec = buildWindowSpec(range);
    const dateFormat =
      windowSpec.groupMode === "month" ? "%Y-%m" : "%Y-%m-%d";

    const [
      usersCount,
      songsCount,
      artistsCount,
      albumsCount,
      playsAgg,
      categoriesList,
      topSongs,
      recentUsers,
      currSongs,
      prevSongs,
      currUsers,
      prevUsers,
      currArtists,
      prevArtists,
      currPlays,
      prevPlays,
      dailyPlayRows,
      dailyUserRows,
    ] = await Promise.all([
      User.countDocuments(),
      Song.countDocuments(),
      Artist.countDocuments(),
      Album.countDocuments(),
      Song.aggregate([
        { $group: { _id: null, total: { $sum: { $ifNull: ["$playCount", 0] } } } },
      ]),
      Song.aggregate([
        {
          $project: {
            items: {
              $cond: [
                { $gt: [{ $size: { $ifNull: ["$genres", []] } }, 0] },
                "$genres",
                { $ifNull: ["$category", []] },
              ],
            },
          },
        },
        { $unwind: "$items" },
        { $match: { items: { $nin: [null, ""] } } },
        { $group: { _id: { $toLower: "$items" } } },
      ]),
      Song.find()
        .sort({ playCount: -1, createdAt: -1 })
        .limit(10)
        .select("name artists artist genres playCount album duration createdAt")
        .lean(),
      User.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select("name email role createdAt imageURL")
        .lean(),
      Song.countDocuments({ createdAt: { $gte: windowSpec.currentStart } }),
      Song.countDocuments({
        createdAt: { $gte: windowSpec.prevStart, $lt: windowSpec.prevEnd },
      }),
      User.countDocuments({ createdAt: { $gte: windowSpec.currentStart } }),
      User.countDocuments({
        createdAt: { $gte: windowSpec.prevStart, $lt: windowSpec.prevEnd },
      }),
      Artist.countDocuments({ createdAt: { $gte: windowSpec.currentStart } }),
      Artist.countDocuments({
        createdAt: { $gte: windowSpec.prevStart, $lt: windowSpec.prevEnd },
      }),
      PlayHistory.countDocuments({
        playedAt: { $gte: windowSpec.currentStart },
      }),
      PlayHistory.countDocuments({
        playedAt: { $gte: windowSpec.prevStart, $lt: windowSpec.prevEnd },
      }),
      PlayHistory.aggregate([
        { $match: { playedAt: { $gte: windowSpec.currentStart } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: "$playedAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: windowSpec.currentStart } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const playsMap = new Map(dailyPlayRows.map((r) => [r._id, r.count]));
    const usersMap = new Map(dailyUserRows.map((r) => [r._id, r.count]));

    const dailyActivity = windowSpec.buckets.map((bucket) => {
      if (windowSpec.groupMode === "week") {
        const plays = bucket.dayKeys.reduce(
          (sum, key) => sum + (playsMap.get(key) || 0),
          0,
        );
        const users = bucket.dayKeys.reduce(
          (sum, key) => sum + (usersMap.get(key) || 0),
          0,
        );
        return { day: bucket.day, plays, users };
      }
      return {
        day: bucket.day,
        plays: playsMap.get(bucket.key) || 0,
        users: usersMap.get(bucket.key) || 0,
      };
    });

    const totalPlays = playsAgg[0]?.total || 0;
    const hydratedTopSongs = await songService.hydrateSongs(topSongs);

    return {
      range: windowSpec.range,
      counts: {
        users: usersCount,
        songs: songsCount,
        artists: artistsCount,
        albums: albumsCount,
      },
      totalSongs: [{ count: songsCount }],
      totalPlays: [{ total: totalPlays, count: totalPlays }],
      artistsCount: [{ count: artistsCount }],
      categoriesCount: [{ count: categoriesList.length }],
      totalUsers: usersCount,
      topSongs: hydratedTopSongs,
      recentUsers,
      dailyActivity,
      periodChange: {
        songs: calcPeriodDelta(currSongs, prevSongs),
        users: calcPeriodDelta(currUsers, prevUsers),
        artists: calcPeriodDelta(currArtists, prevArtists),
        plays: calcPeriodDelta(currPlays, prevPlays),
      },
    };
  }
}

module.exports = new AdminService();
