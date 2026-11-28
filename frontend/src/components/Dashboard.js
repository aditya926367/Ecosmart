
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  Trophy,
  ScanLine,
  Target,
  Medal,
  ArrowRight,
  Leaf,
  History,
  ChartNoAxesCombined,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:8000";

const wasteColors = {
  organic: "#16a34a",
  plastic: "#3b82f6",
  paper: "#eab308",
  metal: "#64748b",
  glass: "#06b6d4",
  cardboard: "#a16207",
  e_waste: "#8b5cf6",
  trash: "#ef4444",
};

const formatWaste = (value) =>
  String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

// Reusable statistics card
function StatCard({ icon: Icon, title, value, color, background, subtitle }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-shadow"
    >
      <div
        className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${background} ${color}`}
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

function Dashboard() {
  const navigate = useNavigate();

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  const [points, setPoints] = useState(null);
  const [rank, setRank] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [history, setHistory] = useState([]);
  const [daily, setDaily] = useState(null);

  const [duplicateName, setDuplicateName] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Load actual dashboard data
  useEffect(() => {
    if (!user?.name) {
      navigate("/", { replace: true });
      return;
    }

    let active = true;
    let inProgress = false;

    const controller = new AbortController();

    const fetchDashboard = async () => {
      if (inProgress) return;

      inProgress = true;
      setRefreshing(true);

      try {
        const username = encodeURIComponent(user.name);
        const config = { signal: controller.signal };

        const [
          leaderboardResponse,
          wasteResponse,
          dailyResponse,
          historyResponse,
        ] = await Promise.all([
          axios.get(`${API_URL}/leaderboard`, config),
          axios.get(
            `${API_URL}/stats/user-wastecounts/${username}`,
            config
          ),
          axios.get(`${API_URL}/daily/${username}`, config),
          axios.get(`${API_URL}/history/${username}`, config),
        ]);

        if (!active) return;

        // Leaderboard and reward points
        const leaderboard = Array.isArray(
          leaderboardResponse.data
        )
          ? leaderboardResponse.data
          : leaderboardResponse.data?.value || [];

        const matches = leaderboard.filter(
          (item) =>
            (item.username || item.name)?.trim() ===
            user.name.trim()
        );

        const userIndex = leaderboard.findIndex(
          (item) =>
            (item.username || item.name)?.trim() ===
            user.name.trim()
        );

        setDuplicateName(matches.length > 1);

        setPoints(
          userIndex >= 0
            ? leaderboard[userIndex].points
            : 0
        );

        setRank(userIndex >= 0 ? userIndex + 1 : null);

        // Real waste distribution
        const counts = wasteResponse.data?.counts || [];

        setChartData(
          counts.map((item) => ({
            waste: formatWaste(item.waste_type),
            type: item.waste_type,
            count: Number(item.count) || 0,
          }))
        );

        // Daily goal
        setDaily({
          dailyPoints: dailyResponse.data?.dailyPoints ?? 0,
          dailyGoal: dailyResponse.data?.dailyGoal ?? 200,
          percent: Math.min(
            100,
            Math.max(0, dailyResponse.data?.percent ?? 0)
          ),
        });

        // Recent history
        setHistory(historyResponse.data?.history || []);

        setError("");
      } catch (err) {
        if (!active || axios.isCancel(err)) return;

        console.error("Dashboard API error:", err);

        setError(
          "Unable to load dashboard data. Check your AI backend."
        );
      } finally {
        inProgress = false;

        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchDashboard();

    // Automatic refresh every 15 seconds
    const interval = setInterval(fetchDashboard, 15000);

    return () => {
      active = false;
      controller.abort();
      clearInterval(interval);
    };
  }, [user, navigate, refreshKey]);

  const totalScans = chartData.reduce(
    (total, item) => total + item.count,
    0
  );

  const firstName = user?.name?.trim().split(" ")[0] || "User";

  const hasData = points !== null && daily !== null;

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">

        {/* Welcome Banner */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative isolate overflow-hidden rounded-3xl bg-primary-950 px-7 py-10 text-white sm:px-10"
        >
          {/* Earth background image */}
          <div className="pointer-events-none absolute -right-10 -top-28 -z-10 h-[430px] w-[430px]">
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

          <div className="relative max-w-lg">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium text-primary-300">
              <Leaf size={17} />
              Your sustainability journey
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {firstName}!
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Make every scan count.
            </p>

            <button
              type="button"
              onClick={() => navigate("/ai")}
              className="mt-7 inline-flex items-center gap-3 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-500"
            >
              <ScanLine size={20} />
              Scan Waste
              <ArrowRight size={18} />
            </button>
          </div>
        </motion.section>

        {/* Overview Heading */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Your Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Track your recycling activity.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => setRefreshKey((key) => key + 1)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* API Error */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={20} className="shrink-0" />
            {error}
          </div>
        )}

        {/* Initial Loading */}
        {loading ? (
          <div className="flex min-h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <LoaderCircle
                size={24}
                className="animate-spin text-primary-600"
              />
              Loading dashboard...
            </div>
          </div>
        ) : hasData ? (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                icon={Trophy}
                title="Reward Points"
                value={points.toLocaleString()}
                color="text-amber-600"
                background="bg-amber-50"
                subtitle={
                  duplicateName
                    ? "First matching username"
                    : "Total earned points"
                }
              />

              <StatCard
                icon={ScanLine}
                title="Total Scans"
                value={totalScans}
                color="text-primary-600"
                background="bg-primary-50"
                subtitle="Recorded waste classifications"
              />

              <StatCard
                icon={Target}
                title="Daily Progress"
                value={`${daily.percent}%`}
                color="text-teal-600"
                background="bg-teal-50"
                subtitle={`${daily.dailyPoints} of ${daily.dailyGoal} points`}
              />

              <StatCard
                icon={Medal}
                title="Leaderboard Rank"
                value={rank ? `#${rank}` : "—"}
                color="text-violet-600"
                background="bg-violet-50"
                subtitle={
                  duplicateName
                    ? "Username-based estimate"
                    : "Your community ranking"
                }
              />
            </div>

            {/* Duplicate username warning */}
            {duplicateName && (
              <p className="text-xs text-amber-700">
                Multiple accounts share your username.
                Statistics may not be account-specific.
              </p>
            )}

            {/* Chart and Daily Goal */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

              {/* Waste Distribution Chart */}
              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-card xl:col-span-2">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Waste Distribution
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Classification by waste category
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <ChartNoAxesCombined size={22} />
                  </div>
                </div>

                {chartData.length > 0 ? (
                  <div className="h-[280px] w-full">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <BarChart
                        data={chartData}
                        margin={{
                          top: 10,
                          right: 10,
                          left: -20,
                          bottom: 10,
                        }}
                      >
                        <CartesianGrid
                          vertical={false}
                          strokeDasharray="4 4"
                          stroke="#e2e8f0"
                        />

                        <XAxis
                          dataKey="waste"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "#64748b" }}
                        />

                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "#64748b" }}
                        />

                        <Tooltip
                          cursor={{ fill: "#f0fdf4" }}
                          contentStyle={{
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                            fontSize: "13px",
                          }}
                        />

                        <Bar
                          dataKey="count"
                          name="Scans"
                          radius={[8, 8, 0, 0]}
                          maxBarSize={55}
                        >
                          {chartData.map((entry, index) => (
                            <Cell
                              key={index}
                              fill={
                                wasteColors[entry.type] ||
                                "#16a34a"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-slate-400">
                    <ScanLine size={36} />
                    <p className="text-sm">No waste scans yet.</p>
                  </div>
                )}
              </section>

              {/* Daily Goal */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">
                    Daily Goal
                  </h3>

                  <div className="rounded-xl bg-teal-50 p-3 text-teal-600">
                    <Target size={22} />
                  </div>
                </div>

                {/* Circular progress */}
                <div className="relative mx-auto my-7 h-44 w-44">
                  <svg
                    viewBox="0 0 160 160"
                    className="h-full w-full -rotate-90"
                    aria-label={`${daily.percent}% daily goal completed`}
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r="65"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="12"
                    />

                    <motion.circle
                      cx="80"
                      cy="80"
                      r="65"
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      pathLength="100"
                      initial={{ strokeDasharray: "0 100" }}
                      animate={{
                        strokeDasharray:
                          `${daily.percent} ${100 - daily.percent}`,
                      }}
                      transition={{ duration: 0.8 }}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-slate-900">
                      {daily.percent}%
                    </span>

                    <span className="mt-1 text-xs text-slate-500">
                      Completed
                    </span>
                  </div>
                </div>

                <p className="text-center text-sm text-slate-500">
                  <span className="font-bold text-primary-700">
                    {daily.dailyPoints}
                  </span>
                  {" / "}
                  {daily.dailyGoal} points
                </p>

                <button
                  type="button"
                  onClick={() => navigate("/daily")}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-50 py-3 text-sm font-semibold text-primary-700 hover:bg-primary-100"
                >
                  View Daily Goal
                  <ArrowRight size={16} />
                </button>
              </section>
            </div>

            {/* Recent Activity */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <History size={22} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Recent Activity
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Your latest waste scans
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/history")}
                  className="flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline"
                >
                  View All
                  <ArrowRight size={16} />
                </button>
              </div>

              {history.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-5 py-4 font-semibold">
                          Waste Type
                        </th>
                        <th className="px-5 py-4 font-semibold">
                          Confidence
                        </th>
                        <th className="px-5 py-4 font-semibold">
                          Points
                        </th>
                        <th className="px-5 py-4 font-semibold">
                          Date
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {history.slice(0, 5).map((item, index) => (
                        <tr
                          key={`${item.date}-${index}`}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className="h-3 w-3 rounded-full"
                                style={{
                                  backgroundColor:
                                    wasteColors[item.waste_type] ||
                                    "#16a34a",
                                }}
                              />

                              <span className="font-medium text-slate-800">
                                {formatWaste(item.waste_type)}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {typeof item.confidence === "number"
                              ? `${(item.confidence * 100).toFixed(1)}%`
                              : "—"}
                          </td>

                          <td className="px-5 py-4 font-semibold text-primary-700">
                            +{item.points ?? 0}
                          </td>

                          <td className="px-5 py-4 text-xs text-slate-500">
                            {item.date || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-12 text-center text-sm text-slate-400">
                  No recent activity. Start by scanning waste.
                </div>
              )}
            </section>
          </>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Dashboard data is unavailable. Please try refreshing.
          </div>
        )}

        {/* Footer */}
        <footer className="flex items-center justify-center gap-2 py-3 text-xs text-slate-400">
          <Leaf size={14} className="text-primary-600" />
          EcoSmart — A greener tomorrow.
        </footer>
      </div>
    </DashboardLayout>
  );
}

export default Dashboard;
