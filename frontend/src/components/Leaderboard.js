
import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Leaf,
  Trophy,
  Crown,
  Medal,
  Users,
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ScanLine,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  X,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:8000";
const PAGE_SIZE = 10;

const rankStyles = {
  1: {
    color: "text-amber-700",
    background: "bg-amber-50",
    border: "border-amber-200",
    podium: "bg-gradient-to-b from-amber-100 to-amber-200",
    height: "h-32",
  },
  2: {
    color: "text-slate-600",
    background: "bg-slate-100",
    border: "border-slate-300",
    podium: "bg-gradient-to-b from-slate-100 to-slate-200",
    height: "h-24",
  },
  3: {
    color: "text-orange-700",
    background: "bg-orange-50",
    border: "border-orange-200",
    podium: "bg-gradient-to-b from-orange-100 to-orange-200",
    height: "h-20",
  },
};

const getInitials = (name) =>
  String(name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("") || "U";

const normalizeName = (name) =>
  String(name || "").trim().toLowerCase();

// Reusable statistics card
function StatCard({
  icon: Icon,
  title,
  value,
  subtitle,
  color,
  background,
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
    >
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${background} ${color}`}
      >
        <Icon size={24} />
      </div>

      <p className="text-sm font-medium text-slate-500">
        {title}
      </p>

      <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">
        {subtitle}
      </p>
    </motion.div>
  );
}

// Top three recyclers
function PodiumCard({ leader, rank, isCurrentUser }) {
  const style = rankStyles[rank];

  if (!leader) {
    return (
      <div className="flex min-w-0 flex-col items-center justify-end">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-slate-200 bg-slate-50 text-slate-300">
          <Medal size={25} />
        </div>

        <p className="mb-4 text-xs text-slate-400">
          No recycler yet
        </p>

        <div
          className={`flex w-full items-center justify-center rounded-t-2xl bg-slate-100 ${style.height}`}
        >
          <span className="text-3xl font-bold text-slate-300">
            {rank}
          </span>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.1 }}
      className="flex min-w-0 flex-col items-center justify-end"
    >
      {rank === 1 && (
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          className="mb-3 text-amber-500"
        >
          <Crown size={32} />
        </motion.div>
      )}

      {/* Profile Avatar */}
      <div
        className={`relative flex h-16 w-16 items-center justify-center rounded-full border-4 text-xl font-bold sm:h-20 sm:w-20 ${style.background} ${style.border} ${style.color}`}
      >
        {getInitials(leader.username)}

        <span
          className={`absolute -bottom-2 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white ${style.background} ${style.color}`}
        >
          {rank === 1 ? (
            <Trophy size={14} />
          ) : (
            <Medal size={14} />
          )}
        </span>
      </div>

      <h4
        title={leader.username}
        className="mt-5 w-full truncate px-1 text-center text-sm font-semibold text-slate-800"
      >
        {leader.username}
      </h4>

      {isCurrentUser && (
        <span className="mt-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
          You
        </span>
      )}

      <p className={`mb-4 mt-2 text-sm font-bold ${style.color}`}>
        {leader.points.toLocaleString()} pts
      </p>

      {/* Podium Platform */}
      <motion.div
        whileHover={{ y: -3 }}
        className={`flex w-full flex-col items-center justify-center rounded-t-2xl border ${style.height} ${style.podium} ${style.border}`}
      >
        <span className={`text-4xl font-bold ${style.color}`}>
          {rank}
        </span>

        <span className={`mt-2 text-xs font-medium ${style.color}`}>
          {rank === 1
            ? "Gold"
            : rank === 2
            ? "Silver"
            : "Bronze"}
        </span>
      </motion.div>
    </motion.div>
  );
}

function Leaderboard() {
  const navigate = useNavigate();

  const [leaders, setLeaders] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  // Fetch real leaderboard data
  useEffect(() => {
    let active = true;

    const controller = new AbortController();

    const fetchLeaders = async () => {
      setRefreshing(true);

      try {
        const response = await axios.get(
          `${API_URL}/leaderboard`,
          {
            signal: controller.signal,
            timeout: 10000,
          }
        );

        if (!active) return;

        const records = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.value)
          ? response.data.value
          : null;

        if (!records) {
          throw new Error("Invalid leaderboard response");
        }

        const normalized = records
          .filter(
            (item) =>
              item &&
              typeof item === "object" &&
              String(item.username || item.name || "").trim()
          )
          .map((item, index) => {
            const points = Number(item.points);

            return {
              id: item._id || `recycler-${index}`,
              username: String(
                item.username || item.name
              ).trim(),
              points: Number.isFinite(points)
                ? Math.max(0, points)
                : 0,
            };
          })
          .sort((a, b) => b.points - a.points);

        setLeaders(normalized);
        setLastUpdated(new Date());
        setError("");
        setPage(1);

      } catch (err) {
        if (!active || axios.isCancel(err)) return;

        console.error("Leaderboard Error:", err);

        setError(
          "Unable to load leaderboard. Check your AI backend."
        );

      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchLeaders();

    return () => {
      active = false;
      controller.abort();
    };

  }, [refreshKey]);

  // Preserve backend ranking order for tied points
  const rankedLeaders = useMemo(
    () =>
      leaders.map((leader, index) => ({
        ...leader,
        rank: index + 1,
      })),
    [leaders]
  );

  // Current user identification
  const currentUserMatches = rankedLeaders.filter(
    (leader) =>
      normalizeName(leader.username) ===
      normalizeName(user?.name)
  );

  const ambiguousUser = currentUserMatches.length > 1;

  const currentUser =
    currentUserMatches.length === 1
      ? currentUserMatches[0]
      : null;

  const isCurrentUser = (leader) =>
    Boolean(
      currentUser &&
      leader.rank === currentUser.rank
    );

  // Search without changing original rank
  const filteredLeaders = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return rankedLeaders;

    return rankedLeaders.filter((leader) =>
      leader.username.toLowerCase().includes(query)
    );

  }, [rankedLeaders, search]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredLeaders.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleLeaders = filteredLeaders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const topThree = rankedLeaders.slice(0, 3);

  // Display second, first, third
  const podiumOrder = [2, 1, 3];

  return (
    <DashboardLayout title="Leaderboard">

      <div className="space-y-6">

        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative isolate overflow-hidden rounded-3xl bg-primary-950 px-7 py-9 text-white sm:px-10"
        >

          <div className="pointer-events-none absolute -right-8 -top-28 -z-10 h-[420px] w-[420px]">

            <img
              src="/images/ecosmart-earth.png"
              alt=""
              className="h-full w-full object-cover opacity-70"
              style={{
                maskImage:
                  "radial-gradient(ellipse at center, black 25%, transparent 72%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse at center, black 25%, transparent 72%)",
              }}
            />

          </div>

          <div className="relative">

            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-primary-300">
              <Trophy size={17} />
              Community champions
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Leaderboard
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Recycle more. Rise higher.
            </p>

          </div>
        </motion.section>

        {/* Loading State */}
        {loading ? (

          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">

            <div className="flex items-center gap-3 text-sm text-slate-500">

              <LoaderCircle
                size={24}
                className="animate-spin text-primary-600"
              />

              Loading leaderboard...

            </div>
          </div>

        ) : error ? (

          /* Error State */
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6"
          >

            <div className="flex items-center gap-3 text-sm text-red-700">
              <AlertCircle size={22} />
              {error}
            </div>

            <button
              type="button"
              onClick={() =>
                setRefreshKey((key) => key + 1)
              }
              className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-red-700"
            >
              Try Again
            </button>

          </div>

        ) : (

          <>

            {/* Overview Heading */}
            <div className="flex items-center justify-between gap-3">

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Ranking Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  See how you rank in the community.
                </p>
              </div>

              <button
                type="button"
                disabled={refreshing}
                onClick={() =>
                  setRefreshKey((key) => key + 1)
                }
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={
                    refreshing ? "animate-spin" : ""
                  }
                />

                <span className="hidden sm:inline">
                  Refresh
                </span>
              </button>

            </div>

            {/* User Identification Warning */}
            {ambiguousUser && (
              <div
                role="alert"
                className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700"
              >
                <AlertCircle
                  size={20}
                  className="shrink-0"
                />

                Multiple recyclers have your name.
                Your personal rank cannot be verified.
              </div>
            )}

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <StatCard
                icon={Medal}
                title="Your Rank"
                value={
                  currentUser
                    ? `#${currentUser.rank}`
                    : "—"
                }
                subtitle={
                  currentUser
                    ? `Among ${leaders.length} ranked records`
                    : ambiguousUser
                    ? "Duplicate name detected"
                    : "No matching ranking"
                }
                color="text-primary-600"
                background="bg-primary-50"
              />

              <StatCard
                icon={Trophy}
                title="Your Points"
                value={
                  currentUser
                    ? currentUser.points.toLocaleString()
                    : "—"
                }
                subtitle="Total leaderboard reward points"
                color="text-amber-600"
                background="bg-amber-50"
              />

              <StatCard
                icon={Users}
                title="Total Recyclers"
                value={leaders.length.toLocaleString()}
                subtitle="Ranked user records"
                color="text-blue-600"
                background="bg-blue-50"
              />

            </div>

            {/* Top Three Podium */}
            {leaders.length > 0 && (

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">

                <div className="mb-8 flex items-center justify-between">

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Top Recyclers
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Celebrating our recycling champions
                    </p>
                  </div>

                  <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                    <Crown size={24} />
                  </div>

                </div>

                <div className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-2 sm:gap-5">

                  {podiumOrder.map((rank) => {

                    const leader = topThree[rank - 1];

                    return (
                      <PodiumCard
                        key={rank}
                        rank={rank}
                        leader={leader}
                        isCurrentUser={
                          leader
                            ? isCurrentUser(leader)
                            : false
                        }
                      />
                    );
                  })}

                </div>

              </section>
            )}

            {/* Community Ranking Table */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">

                <div className="flex items-center gap-3">

                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <TrendingUp size={23} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Community Rankings
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Ranked by total reward points
                    </p>
                  </div>

                </div>

                <div className="relative w-full sm:w-64">

                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    value={search}
                    aria-label="Search recyclers"
                    placeholder="Search recyclers..."
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-10 text-sm text-slate-700 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                  />

                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearch("");
                        setPage(1);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={16} />
                    </button>
                  )}

                </div>

              </div>

              {visibleLeaders.length > 0 ? (

                <>

                  <div className="overflow-x-auto">

                    <table className="w-full whitespace-nowrap text-left text-sm">

                      <thead className="bg-slate-50 text-xs text-slate-500">

                        <tr>

                          <th className="px-6 py-4 font-semibold">
                            Rank
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            Recycler
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            Achievement
                          </th>

                          <th className="px-6 py-4 text-right font-semibold">
                            Reward Points
                          </th>

                        </tr>

                      </thead>

                      <tbody className="divide-y divide-slate-100">

                        {visibleLeaders.map((leader) => {

                          const style = rankStyles[leader.rank];

                          const ownRow = isCurrentUser(leader);

                          return (
                            <tr
                              key={`${leader.id}-${leader.rank}`}
                              className={`transition-colors ${
                                ownRow
                                  ? "bg-primary-50/70"
                                  : "hover:bg-slate-50"
                              }`}
                            >

                              {/* Rank */}
                              <td className="px-6 py-5">

                                {style ? (

                                  <span
                                    className={`inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-xl px-2 text-sm font-bold ${style.background} ${style.color}`}
                                  >
                                    <Medal size={17} />
                                    {leader.rank}
                                  </span>

                                ) : (

                                  <span className="pl-3 text-sm font-semibold text-slate-500">
                                    #{leader.rank}
                                  </span>

                                )}

                              </td>

                              {/* Recycler Profile */}
                              <td className="px-6 py-5">

                                <div className="flex items-center gap-3">

                                  <div
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                                      ownRow
                                        ? "bg-primary-600 text-white"
                                        : "bg-primary-100 text-primary-700"
                                    }`}
                                  >
                                    {getInitials(leader.username)}
                                  </div>

                                  <div>

                                    <p className="font-semibold text-slate-800">
                                      {leader.username}
                                    </p>

                                    {ownRow ? (

                                      <span className="mt-1 inline-block rounded-full bg-primary-100 px-2 py-0.5 text-xs font-semibold text-primary-700">
                                        You
                                      </span>

                                    ) : (

                                      <p className="mt-1 text-xs text-slate-400">
                                        Recycler
                                      </p>

                                    )}

                                  </div>

                                </div>

                              </td>

                              {/* Ranking Achievement */}
                              <td className="px-6 py-5">

                                {style ? (

                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${style.background} ${style.color}`}
                                  >
                                    {leader.rank === 1 ? (
                                      <Crown size={15} />
                                    ) : (
                                      <Medal size={15} />
                                    )}

                                    {leader.rank === 1
                                      ? "Gold"
                                      : leader.rank === 2
                                      ? "Silver"
                                      : "Bronze"}

                                  </span>

                                ) : (

                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                                    <Leaf size={14} />
                                    Recycler
                                  </span>

                                )}

                              </td>

                              {/* Reward Points */}
                              <td className="px-6 py-5 text-right">

                                <span className="inline-flex items-center gap-1.5 font-bold text-primary-700">

                                  <Trophy size={16} />

                                  {leader.points.toLocaleString()}

                                </span>

                              </td>

                            </tr>
                          );
                        })}

                      </tbody>

                    </table>

                  </div>

                  {/* Pagination */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-5 sm:px-6">

                    <p className="text-xs text-slate-500">
                      Showing{" "}
                      {(currentPage - 1) * PAGE_SIZE + 1}
                      {" - "}
                      {Math.min(
                        currentPage * PAGE_SIZE,
                        filteredLeaders.length
                      )}
                      {" of "}
                      {filteredLeaders.length} records
                    </p>

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        aria-label="Previous page"
                        disabled={currentPage === 1}
                        onClick={() =>
                          setPage(currentPage - 1)
                        }
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={19} />
                      </button>

                      <span className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white">
                        {currentPage} / {totalPages}
                      </span>

                      <button
                        type="button"
                        aria-label="Next page"
                        disabled={
                          currentPage === totalPages
                        }
                        onClick={() =>
                          setPage(currentPage + 1)
                        }
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronRight size={19} />
                      </button>

                    </div>

                  </div>

                </>

              ) : (

                /* Empty State */
                <div className="flex min-h-72 flex-col items-center justify-center p-8 text-center">

                  <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-50 text-primary-400">
                    <Trophy size={36} strokeWidth={1.5} />
                  </div>

                  <h3 className="font-semibold text-slate-800">
                    {search
                      ? "No recyclers found"
                      : "No rankings available"}
                  </h3>

                  <p className="mt-2 max-w-xs text-sm text-slate-500">
                    {search
                      ? "Try searching with a different name."
                      : "Start recycling to earn points and join the leaderboard."}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      if (search) {
                        setSearch("");
                        setPage(1);
                      } else {
                        navigate("/ai");
                      }
                    }}
                    className="mt-5 flex items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-800"
                  >
                    {search ? (
                      <>
                        <X size={17} />
                        Clear Search
                      </>
                    ) : (
                      <>
                        <ScanLine size={18} />
                        Scan Waste
                      </>
                    )}
                  </button>

                </div>

              )}

            </section>

            {/* Motivational Banner */}
            <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-primary-100 bg-primary-50 p-6">

              <div className="flex items-center gap-4">

                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-primary-700">
                  <TrendingUp size={27} />
                </div>

                <div>
                  <h3 className="font-bold text-primary-950">
                    Ready to climb the rankings?
                  </h3>

                  <p className="mt-1 text-sm text-primary-700">
                    Every successful scan earns reward points.
                  </p>
                </div>

              </div>

              <button
                type="button"
                onClick={() => navigate("/ai")}
                className="flex items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-800"
              >
                <ScanLine size={18} />
                Scan Waste
                <ArrowRight size={17} />
              </button>

            </section>

            {/* Last Updated */}
            {lastUpdated && (
              <p className="text-center text-xs text-slate-400">
                Last updated:{" "}
                {lastUpdated.toLocaleTimeString("en-IN")}
              </p>
            )}

          </>

        )}

        {/* Footer */}
        <footer className="flex items-center justify-center gap-2 py-3 text-xs text-slate-400">

          <Leaf
            size={14}
            className="text-primary-600"
          />

          EcoSmart — A greener tomorrow.

        </footer>

      </div>

    </DashboardLayout>
  );
}

export default Leaderboard;
