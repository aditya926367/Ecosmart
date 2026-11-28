
import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Leaf,
  History as HistoryIcon,
  ScanLine,
  Trophy,
  Layers,
  Search,
  Download,
  CalendarDays,
  Filter,
  ArrowUpDown,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Recycle,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:8000";
const PAGE_SIZE = 10;

// Waste category styling
const wasteColors = {
  organic: {
    label: "Organic",
    color: "#15803d",
    background: "#dcfce7",
  },
  plastic: {
    label: "Plastic",
    color: "#2563eb",
    background: "#dbeafe",
  },
  paper: {
    label: "Paper",
    color: "#a16207",
    background: "#fef9c3",
  },
  metal: {
    label: "Metal",
    color: "#475569",
    background: "#e2e8f0",
  },
  glass: {
    label: "Glass",
    color: "#0891b2",
    background: "#cffafe",
  },
  cardboard: {
    label: "Cardboard",
    color: "#92400e",
    background: "#fef3c7",
  },
  e_waste: {
    label: "E-Waste",
    color: "#7c3aed",
    background: "#ede9fe",
  },
  trash: {
    label: "Trash",
    color: "#dc2626",
    background: "#fee2e2",
  },
};

const formatWaste = (value) =>
  wasteColors[value]?.label ||
  String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

// Parse backend date format
const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(
    String(value).replace(
      /^(\d{4}-\d{2}-\d{2}) /,
      "$1T"
    )
  );

  return Number.isNaN(date.getTime()) ? null : date;
};

// Format date for display
const formatDate = (value) => {
  const date = parseDate(value);

  if (!date) {
    return { date: "—", time: "—" };
  }

  return {
    date: date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
};

// Normalize confidence
const getConfidence = (value) => {
  if (value == null || value === "") return null;

  const confidence = Number(value);

  if (!Number.isFinite(confidence)) return null;

  return Math.min(
    100,
    Math.max(
      0,
      confidence <= 1
        ? confidence * 100
        : confidence
    )
  );
};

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

function History() {
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");

  const [page, setPage] = useState(1);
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

  // Fetch history from FastAPI
  useEffect(() => {
    if (!user?.name) {
      setLoading(false);
      setError("Please log in again.");
      return;
    }

    let active = true;
    const controller = new AbortController();

    const fetchHistory = async () => {
      setRefreshing(true);

      try {
        const response = await axios.get(
          `${API_URL}/history/${encodeURIComponent(user.name)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        setHistory(
          Array.isArray(response.data?.history)
            ? response.data.history
            : []
        );

        setError("");
        setPage(1);
      } catch (err) {
        if (!active || axios.isCancel(err)) return;

        console.error("History API error:", err);

        setError(
          "Unable to load scan history. Check your AI backend."
        );
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchHistory();

    return () => {
      active = false;
      controller.abort();
    };
  }, [user, refreshKey]);

  // Filter and sort records
  const filtered = useMemo(() => {
    let records = [...history];

    const query = search.trim().toLowerCase();

    if (query) {
      records = records.filter((item) =>
        formatWaste(item.waste_type)
          .toLowerCase()
          .includes(query) ||
        String(item.waste_type || "")
          .toLowerCase()
          .includes(query)
      );
    }

    if (categoryFilter !== "all") {
      records = records.filter(
        (item) => item.waste_type === categoryFilter
      );
    }

    const now = new Date();

    if (dateFilter === "today") {
      records = records.filter((item) => {
        const date = parseDate(item.date);

        return (
          date &&
          date.toDateString() === now.toDateString()
        );
      });
    }

    if (
      dateFilter === "week" ||
      dateFilter === "month"
    ) {
      const days = dateFilter === "week" ? 7 : 30;
      const cutoff = new Date(
        now.getTime() - days * 24 * 60 * 60 * 1000
      );

      records = records.filter((item) => {
        const date = parseDate(item.date);

        return date && date >= cutoff && date <= now;
      });
    }

    records.sort((a, b) => {
      const first = parseDate(a.date);
      const second = parseDate(b.date);

      if (!first && !second) return 0;
      if (!first) return 1;
      if (!second) return -1;

      return sortOrder === "newest"
        ? second - first
        : first - second;
    });

    return records;
  }, [
    history,
    search,
    dateFilter,
    categoryFilter,
    sortOrder,
  ]);

  // History summary
  const totalPoints = history.reduce(
    (total, item) =>
      total + (Number(item.points) || 0),
    0
  );

  const totalCategories = new Set(
    history
      .map((item) => item.waste_type)
      .filter(Boolean)
  ).size;

  // Client-side pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleRecords = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const resetFilters = () => {
    setSearch("");
    setDateFilter("all");
    setCategoryFilter("all");
    setSortOrder("newest");
    setPage(1);
  };

  const hasFilters =
    search.trim() !== "" ||
    dateFilter !== "all" ||
    categoryFilter !== "all";

  // Export filtered history
  const exportHistory = () => {
    if (!filtered.length) {
      toast.error("No records available to export.");
      return;
    }

    const content = [
      "EcoSmart - Waste Scan History",
      `User: ${user?.name || "User"}`,
      `Exported: ${new Date().toLocaleString()}`,
      `Total Records: ${filtered.length}`,
      "",
      "Waste Type | Points | Confidence | Date",
      "----------------------------------------",
      ...filtered.map((item) => {
        const confidence = getConfidence(
          item.confidence
        );

        return [
          formatWaste(item.waste_type),
          `+${Number(item.points) || 0}`,
          confidence !== null
            ? `${confidence.toFixed(2)}%`
            : "N/A",
          item.date || "—",
        ].join(" | ");
      }),
    ].join("\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ecosmart_scan_history.txt";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    toast.success("Scan history exported.");
  };

  const selectClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-3 py-3 text-sm text-slate-600 " +
    "focus:border-primary-500 focus:outline-none " +
    "focus:ring-2 focus:ring-primary-100";

  return (
    <DashboardLayout title="Scan History">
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
              <HistoryIcon size={17} />
              Your recycling activity
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Scan History
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Every scan makes a difference.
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
              Loading scan history...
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

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <StatCard
                icon={ScanLine}
                title="Recent Scans"
                value={history.length}
                subtitle="Records returned by history API"
                color="text-primary-600"
                background="bg-primary-50"
              />

              <StatCard
                icon={Trophy}
                title="Points Earned"
                value={totalPoints.toLocaleString()}
                subtitle="Points in loaded history"
                color="text-amber-600"
                background="bg-amber-50"
              />

              <StatCard
                icon={Layers}
                title="Waste Categories"
                value={totalCategories}
                subtitle="Categories in loaded history"
                color="text-blue-600"
                background="bg-blue-50"
              />
            </div>

            {/* History Records */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">

              {/* Table Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">

                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <HistoryIcon size={23} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Scan Records
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Manage your waste classification history
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() =>
                      setRefreshKey((key) => key + 1)
                    }
                    aria-label="Refresh history"
                    title="Refresh history"
                    className="rounded-xl border border-slate-200 p-3 text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={18}
                      className={
                        refreshing ? "animate-spin" : ""
                      }
                    />
                  </button>

                  <button
                    type="button"
                    disabled={!filtered.length}
                    onClick={exportHistory}
                    className="flex items-center gap-2 rounded-xl bg-primary-700 px-4 py-3 text-sm font-semibold text-white hover:bg-primary-800 disabled:opacity-50"
                  >
                    <Download size={18} />
                    Export
                  </button>

                </div>
              </div>

              {/* Filters */}
              <div className="border-b border-slate-100 p-5 sm:p-6">

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                  {/* Search */}
                  <div className="relative">
                    <Search
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      aria-label="Search waste type"
                      placeholder="Search waste..."
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                    />
                  </div>

                  {/* Category Filter */}
                  <div className="relative">

                    <Filter
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <select
                      aria-label="Filter waste category"
                      value={categoryFilter}
                      onChange={(event) => {
                        setCategoryFilter(
                          event.target.value
                        );
                        setPage(1);
                      }}
                      className={`${selectClass} !pl-10`}
                    >
                      <option value="all">
                        All Categories
                      </option>

                      {Object.entries(wasteColors).map(
                        ([key, value]) => (
                          <option key={key} value={key}>
                            {value.label}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  {/* Date Filter */}
                  <div className="relative">

                    <CalendarDays
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <select
                      aria-label="Filter scan date"
                      value={dateFilter}
                      onChange={(event) => {
                        setDateFilter(event.target.value);
                        setPage(1);
                      }}
                      className={`${selectClass} !pl-10`}
                    >
                      <option value="all">
                        All Dates
                      </option>

                      <option value="today">
                        Today
                      </option>

                      <option value="week">
                        Last 7 Days
                      </option>

                      <option value="month">
                        Last 30 Days
                      </option>
                    </select>
                  </div>

                  {/* Sorting */}
                  <div className="relative">

                    <ArrowUpDown
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <select
                      aria-label="Sort scan history"
                      value={sortOrder}
                      onChange={(event) => {
                        setSortOrder(event.target.value);
                        setPage(1);
                      }}
                      className={`${selectClass} !pl-10`}
                    >
                      <option value="newest">
                        Newest First
                      </option>

                      <option value="oldest">
                        Oldest First
                      </option>
                    </select>
                  </div>
                </div>

                {/* Filter Summary */}
                <div className="mt-4 flex items-center justify-between gap-3">

                  <p className="text-xs text-slate-500">
                    Showing {filtered.length} of{" "}
                    {history.length} loaded records
                  </p>

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:underline"
                    >
                      <X size={14} />
                      Clear Filters
                    </button>
                  )}
                </div>
              </div>

              {/* History Table */}
              {visibleRecords.length > 0 ? (
                <>
                  <div className="overflow-x-auto">

                    <table className="w-full whitespace-nowrap text-left text-sm">

                      <thead className="bg-slate-50 text-xs text-slate-500">

                        <tr>
                          <th className="px-6 py-4 font-semibold">
                            #
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            Waste Type
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            AI Confidence
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            Reward Points
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            Date & Time
                          </th>

                          <th className="px-6 py-4 font-semibold">
                            Status
                          </th>
                        </tr>

                      </thead>

                      <tbody className="divide-y divide-slate-100">

                        {visibleRecords.map(
                          (item, index) => {
                            const category =
                              wasteColors[item.waste_type] || {
                                color: "#64748b",
                                background: "#f1f5f9",
                              };

                            const confidence =
                              getConfidence(
                                item.confidence
                              );

                            const date = formatDate(
                              item.date
                            );

                            return (
                              <tr
                                key={`${item.date}-${index}`}
                                className="transition-colors hover:bg-slate-50"
                              >

                                {/* Record Number */}
                                <td className="px-6 py-5 text-xs text-slate-400">
                                  {(currentPage - 1) *
                                    PAGE_SIZE +
                                    index +
                                    1}
                                </td>

                                {/* Waste Category */}
                                <td className="px-6 py-5">

                                  <div className="flex items-center gap-3">

                                    <div
                                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                                      style={{
                                        backgroundColor:
                                          category.background,
                                        color: category.color,
                                      }}
                                    >
                                      <Recycle size={21} />
                                    </div>

                                    <span className="font-semibold text-slate-800">
                                      {formatWaste(
                                        item.waste_type
                                      )}
                                    </span>

                                  </div>
                                </td>

                                {/* Confidence */}
                                <td className="px-6 py-5">

                                  {confidence !== null ? (
                                    <div className="w-28">

                                      <div className="mb-2 text-xs font-semibold text-slate-700">
                                        {confidence.toFixed(2)}%
                                      </div>

                                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">

                                        <motion.div
                                          initial={{
                                            width: 0,
                                          }}
                                          animate={{
                                            width:
                                              `${confidence}%`,
                                          }}
                                          transition={{
                                            duration: 0.5,
                                          }}
                                          className="h-full rounded-full bg-primary-500"
                                        />

                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-slate-400">
                                      N/A
                                    </span>
                                  )}
                                </td>

                                {/* Points */}
                                <td className="px-6 py-5">

                                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                                    <Trophy size={14} />
                                    +{Number(item.points) || 0}
                                  </span>

                                </td>

                                {/* Date */}
                                <td className="px-6 py-5">

                                  <p className="text-sm font-medium text-slate-700">
                                    {date.date}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-400">
                                    {date.time}
                                  </p>

                                </td>

                                {/* Status */}
                                <td className="px-6 py-5">

                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700">
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                                    Recorded
                                  </span>

                                </td>

                              </tr>
                            );
                          }
                        )}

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
                        filtered.length
                      )}
                      {" of "}
                      {filtered.length} records
                    </p>

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() =>
                          setPage(currentPage - 1)
                        }
                        aria-label="Previous page"
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={19} />
                      </button>

                      {Array.from(
                        { length: totalPages },
                        (_, index) => index + 1
                      ).map((number) => (
                        <button
                          key={number}
                          type="button"
                          onClick={() => setPage(number)}
                          aria-current={
                            currentPage === number
                              ? "page"
                              : undefined
                          }
                          className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-semibold ${
                            currentPage === number
                              ? "bg-primary-700 text-white"
                              : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {number}
                        </button>
                      ))}

                      <button
                        type="button"
                        disabled={
                          currentPage === totalPages
                        }
                        onClick={() =>
                          setPage(currentPage + 1)
                        }
                        aria-label="Next page"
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
                    <HistoryIcon
                      size={36}
                      strokeWidth={1.5}
                    />
                  </div>

                  <h3 className="font-semibold text-slate-800">
                    No scan records found
                  </h3>

                  <p className="mt-2 max-w-xs text-sm text-slate-500">
                    {hasFilters
                      ? "Try changing your search or filters."
                      : "Start scanning waste to build your recycling history."}
                  </p>

                  <button
                    type="button"
                    onClick={
                      hasFilters
                        ? resetFilters
                        : () => navigate("/ai")
                    }
                    className="mt-5 flex items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-800"
                  >
                    {hasFilters
                      ? "Clear Filters"
                      : "Scan Waste"}

                    <ArrowRight size={17} />
                  </button>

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

export default History;
