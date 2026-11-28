
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  Leaf,
  ScanLine,
  Layers,
  Recycle,
  MapPin,
  ChartPie,
  ChartNoAxesCombined,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:8000";

const categories = [
  { type: "organic", label: "Organic", color: "#16a34a" },
  { type: "plastic", label: "Plastic", color: "#3b82f6" },
  { type: "paper", label: "Paper", color: "#eab308" },
  { type: "metal", label: "Metal", color: "#64748b" },
  { type: "glass", label: "Glass", color: "#06b6d4" },
  { type: "cardboard", label: "Cardboard", color: "#a16207" },
  { type: "e_waste", label: "E-Waste", color: "#8b5cf6" },
  { type: "trash", label: "Trash", color: "#ef4444" },
];

const formatWaste = (value) =>
  String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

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
        className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${background} ${color}`}
      >
        <Icon size={24} />
      </div>

      <p className="text-sm font-medium text-slate-500">
        {title}
      </p>

      <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">
        {subtitle}
      </p>
    </motion.div>
  );
}

function WasteHotspotGraph() {
  const [counts, setCounts] = useState([]);
  const [hotspots, setHotspots] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  // Fetch analytics from FastAPI
  useEffect(() => {
    if (!user?.name) {
      setLoading(false);
      setError("Please log in again.");
      return;
    }

    let active = true;
    const controller = new AbortController();

    const fetchData = async () => {
      setRefreshing(true);

      try {
        const username = encodeURIComponent(user.name);

        const [countResponse, hotspotResponse] =
          await Promise.all([
            axios.get(
              `${API_URL}/stats/user-wastecounts/${username}`,
              { signal: controller.signal }
            ),
            axios.get(
              `${API_URL}/stats/user-hotspots/${username}`,
              { signal: controller.signal }
            ),
          ]);

        if (!active) return;

        setCounts(
          Array.isArray(countResponse.data?.counts)
            ? countResponse.data.counts
            : []
        );

        setHotspots(
          Array.isArray(hotspotResponse.data?.hotspots)
            ? hotspotResponse.data.hotspots
            : []
        );

        setError("");
      } catch (err) {
        if (!active || axios.isCancel(err)) return;

        console.error("Analytics Error:", err);

        setError(
          "Unable to load analytics. Check your AI backend."
        );
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [user, refreshKey]);

  // Normalize category data
  const normalizedCounts = counts.reduce(
    (result, item) => {
      const key = String(
        item.waste_type || "unknown"
      ).toLowerCase().trim();

      result[key] =
        (result[key] || 0) +
        Math.max(0, Number(item.count) || 0);

      return result;
    },
    Object.create(null)
  );

  // Include all supported categories
  const categoryData = categories.map((category) => ({
    ...category,
    count: normalizedCounts[category.type] || 0,
  }));

  // Include unexpected backend categories
  Object.entries(normalizedCounts).forEach(
    ([type, count]) => {
      if (!categories.some((item) => item.type === type)) {
        categoryData.push({
          type,
          label: formatWaste(type),
          color: "#94a3b8",
          count,
        });
      }
    }
  );

  const totalScans = categoryData.reduce(
    (total, item) => total + item.count,
    0
  );

  const chartData = categoryData
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const topWaste = chartData[0];

  const activeCategories = categoryData.filter(
    (item) =>
      item.count > 0 &&
      categories.some(
        (category) => category.type === item.type
      )
  ).length;

  // Validate hotspot coordinates
  const validHotspots = hotspots
    .filter(
      (item) =>
        item.lat != null &&
        item.lng != null &&
        String(item.lat).trim() !== "" &&
        String(item.lng).trim() !== "" &&
        Number.isFinite(Number(item.lat)) &&
        Number.isFinite(Number(item.lng)) &&
        Math.abs(Number(item.lat)) <= 90 &&
        Math.abs(Number(item.lng)) <= 180
    )
    .map((item) => ({
      ...item,
      lat: Number(item.lat),
      lng: Number(item.lng),
      count: Math.max(0, Number(item.count) || 0),
    }))
    .sort((a, b) => b.count - a.count);

  const percentage = (count) =>
    totalScans > 0
      ? ((count / totalScans) * 100).toFixed(1)
      : "0.0";

  return (
    <DashboardLayout title="Waste Analytics">
      <div className="space-y-6">

        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative isolate overflow-hidden rounded-3xl bg-primary-950 px-7 py-9 text-white sm:px-10"
        >
          {/* Earth Background Image */}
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
              <ChartNoAxesCombined size={17} />
              Your recycling insights
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Waste Analytics
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Understand your recycling impact.
            </p>
          </div>
        </motion.section>

        {/* Overview Heading */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Analytics Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Insights from your waste scans.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => setRefreshKey((key) => key + 1)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">
              Refresh
            </span>
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <LoaderCircle
                size={24}
                className="animate-spin text-primary-600"
              />
              Loading analytics...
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

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                icon={ScanLine}
                title="Total Scans"
                value={totalScans.toLocaleString()}
                subtitle="Recorded classifications"
                color="text-primary-600"
                background="bg-primary-50"
              />

              <StatCard
                icon={Layers}
                title="Waste Categories"
                value={`${activeCategories} / 8`}
                subtitle="Supported categories detected"
                color="text-blue-600"
                background="bg-blue-50"
              />

              <StatCard
                icon={Recycle}
                title="Top Waste Type"
                value={topWaste?.label || "—"}
                subtitle={
                  topWaste
                    ? `${percentage(topWaste.count)}% of total scans`
                    : "No classifications yet"
                }
                color="text-teal-600"
                background="bg-teal-50"
              />

              <StatCard
                icon={MapPin}
                title="Waste Hotspots"
                value={validHotspots.length}
                subtitle="Recorded scan locations"
                color="text-amber-600"
                background="bg-amber-50"
              />

            </div>

            {/* Analytics Charts */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

              {/* Donut Chart */}
              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">

                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Waste Distribution
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Proportion of classified waste
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <ChartPie size={22} />
                  </div>
                </div>

                {totalScans > 0 ? (
                  <>
                    <div className="relative h-[280px] w-full">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <PieChart>
                          <Pie
                            data={chartData}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius="58%"
                            outerRadius="85%"
                            paddingAngle={
                              chartData.length > 1 ? 3 : 0
                            }
                            stroke="none"
                          >
                            {chartData.map((item) => (
                              <Cell
                                key={item.type}
                                fill={item.color}
                              />
                            ))}
                          </Pie>

                          <Tooltip
                            formatter={(value, name) => [
                              `${value} scans`,
                              name,
                            ]}
                            contentStyle={{
                              borderRadius: "12px",
                              border: "1px solid #e2e8f0",
                              fontSize: "13px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>

                      {/* Chart Center */}
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-bold text-slate-900">
                          {totalScans}
                        </span>

                        <span className="mt-1 text-xs text-slate-500">
                          Total Scans
                        </span>
                      </div>
                    </div>

                    {/* Custom Legend */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {chartData.map((item) => (
                        <div
                          key={item.type}
                          className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3"
                        >
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{
                              backgroundColor: item.color,
                            }}
                          />

                          <span className="text-xs font-medium text-slate-600">
                            {item.label}
                          </span>

                          <span className="ml-auto text-xs font-bold text-slate-800">
                            {percentage(item.count)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex h-[340px] flex-col items-center justify-center gap-3 text-slate-400">
                    <ChartPie size={42} />

                    <p className="text-sm">
                      No waste data available.
                    </p>
                  </div>
                )}
              </section>

              {/* Category Breakdown */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">

                <div className="mb-7 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Category Breakdown
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Scans by waste category
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <ChartNoAxesCombined size={22} />
                  </div>
                </div>

                <div className="space-y-5">

                  {categoryData.map((item) => (
                    <div key={item.type}>

                      <div className="mb-2 flex items-center justify-between">

                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: item.color,
                            }}
                          />

                          <span className="text-sm font-medium text-slate-700">
                            {item.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">

                          <span className="text-xs text-slate-400">
                            {percentage(item.count)}%
                          </span>

                          <span className="min-w-5 text-right text-sm font-semibold text-slate-800">
                            {item.count}
                          </span>

                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div
                        role="progressbar"
                        aria-label={`${item.label} percentage`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Number(
                          percentage(item.count)
                        )}
                        className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                      >
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${percentage(item.count)}%`,
                          }}
                          transition={{ duration: 0.8 }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: item.color,
                          }}
                        />
                      </div>

                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Waste Hotspots */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">

              <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">

                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <MapPin size={23} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Waste Hotspots
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Locations recorded by the backend
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700">
                  {validHotspots.length} Locations
                </span>
              </div>

              {/* Location Accuracy Note */}
              <div className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-xs text-amber-700 sm:px-6">
                Location records may contain default coordinates.
                Actual GPS accuracy is not yet verified.
              </div>

              {validHotspots.length > 0 ? (

                <div className="overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-sm">

                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-6 py-4">
                          Rank
                        </th>
                        <th className="px-6 py-4">
                          Latitude
                        </th>
                        <th className="px-6 py-4">
                          Longitude
                        </th>
                        <th className="px-6 py-4">
                          Total Scans
                        </th>
                        <th className="px-6 py-4">
                          Location
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {validHotspots.map((item, index) => (
                        <tr
                          key={`${item.lat}-${item.lng}-${index}`}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-6 py-4">
                            <span className="inline-flex rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700">
                              #{index + 1}
                            </span>
                          </td>

                          <td className="px-6 py-4 font-medium text-slate-700">
                            {item.lat.toFixed(5)}
                          </td>

                          <td className="px-6 py-4 font-medium text-slate-700">
                            {item.lng.toFixed(5)}
                          </td>

                          <td className="px-6 py-4">
                            <span className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700">
                              {item.count} scans
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <a
                              href={`https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=16/${item.lat}/${item.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:underline"
                            >
                              View Map
                              <ArrowUpRight size={15} />
                            </a>
                          </td>
                        </tr>
                      ))}

                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 p-12 text-slate-400">
                  <MapPin size={36} />

                  <p className="text-sm">
                    No hotspot data available.
                  </p>
                </div>
              )}
            </section>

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

export default WasteHotspotGraph;
