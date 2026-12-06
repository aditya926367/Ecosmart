
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Leaf,
  Target,
  Trophy,
  Zap,
  ScanLine,
  Recycle,
  CalendarDays,
  CheckCircle,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Clock,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:8000";
const POINTS_PER_SCAN = 10;
const REFRESH_INTERVAL = 3000;

const milestones = [
  { percent: 25, label: "Getting Started" },
  { percent: 50, label: "Halfway There" },
  { percent: 75, label: "Almost There" },
  { percent: 100, label: "Goal Achieved" },
];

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

// Animated circular progress
function CircularProgress({ percent, points, goal }) {
  const radius = 88;
  const circumference = 2 * Math.PI * radius;

  const completed = percent >= 100;

  const offset =
    circumference * (1 - percent / 100);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">

      <svg
        viewBox="0 0 220 220"
        className="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        {/* Background circle */}
        <circle
          cx="110"
          cy="110"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="13"
        />

        {/* Progress circle */}
        <motion.circle
          cx="110"
          cy="110"
          r={radius}
          fill="none"
          stroke={
            completed ? "#d97706" : "#16a34a"
          }
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{
            strokeDashoffset: circumference,
          }}
          animate={{
            strokeDashoffset: offset,
          }}
          transition={{
            duration: 0.8,
            ease: "easeOut",
          }}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">

        <div
          className={`mb-3 rounded-xl p-2.5 ${
            completed
              ? "bg-amber-50 text-amber-600"
              : "bg-primary-50 text-primary-600"
          }`}
        >
          {completed ? (
            <Trophy size={25} />
          ) : (
            <Target size={25} />
          )}
        </div>

        <span className="text-5xl font-bold tracking-tight text-slate-900">
          {percent}%
        </span>

        <span className="mt-2 text-sm font-medium text-slate-500">
          {points} / {goal} Points
        </span>

      </div>

    </div>
  );
}

function DailyGoal() {
  const navigate = useNavigate();

  const [daily, setDaily] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [user] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user")
      );
    } catch {
      return null;
    }
  });

  // Fetch live daily goal from FastAPI
  useEffect(() => {
    if (!user?.name) {
      setLoading(false);
      setError("Please log in again.");
      return;
    }

    let active = true;
    let inFlight = false;

    const controller = new AbortController();

    const fetchDaily = async (manual = false) => {
      if (!active || inFlight) return;

      inFlight = true;

      if (manual) {
        setRefreshing(true);
      }

      try {
        const username = encodeURIComponent(
          user.name
        );

        const response = await axios.get(
          `${API_URL}/daily/${username}`,
          {
            signal: controller.signal,
            timeout: 10000,
          }
        );

        if (!active) return;

        const data = response.data;

        const points = Number(data?.dailyPoints);
        const goal = Number(data?.dailyGoal);

        if (
          data?.dailyPoints == null ||
          data?.dailyGoal == null ||
          !Number.isFinite(points) ||
          !Number.isFinite(goal) ||
          points < 0 ||
          goal <= 0
        ) {
          throw new Error(
            "Invalid daily goal response"
          );
        }

        const percent = Math.min(
          100,
          Math.max(
            0,
            Math.floor((points / goal) * 100)
          )
        );

        setDaily({
          dailyPoints: points,
          dailyGoal: goal,
          percent,
        });

        setLastUpdated(new Date());
        setError("");

      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }

        console.error(
          "Daily Goal API Error:",
          err
        );

        setError(
          "Unable to refresh daily goal. Check your AI backend."
        );

      } finally {
        inFlight = false;

        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchDaily(true);

    // Preserve automatic refresh
    const interval = setInterval(() => {
      fetchDaily();
    }, REFRESH_INTERVAL);

    return () => {
      active = false;
      clearInterval(interval);
      controller.abort();
    };

  }, [user, refreshKey]);

  // Derived statistics
  const points = daily?.dailyPoints ?? 0;
  const goal = daily?.dailyGoal ?? 0;
  const percent = daily?.percent ?? 0;

  const remainingPoints = Math.max(
    0,
    goal - points
  );

  const completedScans = Math.floor(
    points / POINTS_PER_SCAN
  );

  const requiredScans = Math.ceil(
    goal / POINTS_PER_SCAN
  );

  const remainingScans = Math.ceil(
    remainingPoints / POINTS_PER_SCAN
  );

  const completed = goal > 0 && points >= goal;

  const nextMilestone = milestones.find(
    (milestone) =>
      milestone.percent > percent
  );

  const nextMilestonePoints = nextMilestone
    ? Math.max(
        0,
        Math.ceil(
          goal * nextMilestone.percent / 100
        ) - points
      )
    : 0;

  const today = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  return (
    <DashboardLayout title="Daily Goal">

      <div className="space-y-6">

        {/* Hero Banner */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative isolate overflow-hidden rounded-3xl bg-primary-950 px-7 py-9 text-white sm:px-10"
        >

          {/* Blended Earth Background */}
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
              <Target size={17} />
              Your daily challenge
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Daily Goal
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Small steps. A greener tomorrow.
            </p>

          </div>

        </motion.section>

        {/* Date and Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Today's Challenge
            </h2>

            <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays size={16} />
              {today}
            </div>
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
            Refresh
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

              Loading daily goal...

            </div>

          </div>

        ) : !daily ? (

          /* Initial Error State */
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6"
          >

            <div className="flex items-center gap-3 text-sm text-red-700">
              <AlertCircle size={23} />
              {error || "Daily goal unavailable."}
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

            {/* Refresh Error Warning */}
            {error && (
              <div
                role="alert"
                className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700"
              >
                <AlertCircle
                  size={20}
                  className="shrink-0"
                />

                Showing last available data.
                {" "}{error}
              </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <StatCard
                icon={Trophy}
                title="Points Today"
                value={points.toLocaleString()}
                subtitle="Earned from today's scans"
                color="text-amber-600"
                background="bg-amber-50"
              />

              <StatCard
                icon={Target}
                title="Daily Target"
                value={goal.toLocaleString()}
                subtitle="Today's reward goal"
                color="text-primary-600"
                background="bg-primary-50"
              />

              <StatCard
                icon={Zap}
                title="Remaining Points"
                value={remainingPoints.toLocaleString()}
                subtitle={
                  completed
                    ? "Daily goal completed"
                    : `${remainingScans} more scans required`
                }
                color="text-blue-600"
                background="bg-blue-50"
              />

            </div>

            {/* Main Challenge Section */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

              {/* Circular Progress Card */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">

                <div className="flex items-center justify-between">

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Today's Progress
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Track your daily recycling target
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <Target size={22} />
                  </div>

                </div>

                <div
                  className="py-5"
                  role="progressbar"
                  aria-label="Daily goal progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                >

                  <CircularProgress
                    percent={percent}
                    points={points}
                    goal={goal}
                  />

                </div>

                {/* Progress Message */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-4 text-center text-sm font-semibold ${
                    completed
                      ? "bg-amber-50 text-amber-700"
                      : "bg-primary-50 text-primary-700"
                  }`}
                >

                  {completed ? (
                    <>
                      <Sparkles size={20} />
                      Congratulations! Goal achieved.
                    </>
                  ) : (
                    <>
                      <Leaf size={19} />
                      {points === 0
                        ? "Start your first scan today!"
                        : "Keep up the good work!"}
                    </>
                  )}

                </motion.div>

              </section>

              {/* Challenge Overview */}
              <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-card">

                <div className="mb-6 flex items-center justify-between">

                  <div>
                    <h3 className="font-bold text-slate-900">
                      Challenge Overview
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Your recycling activity today
                    </p>
                  </div>

                  <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                    <Recycle size={22} />
                  </div>

                </div>

                <div className="flex-1 divide-y divide-slate-100">

                  {/* Completed Scans */}
                  <div className="flex items-center gap-4 py-5">

                    <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
                      <ScanLine size={22} />
                    </div>

                    <div className="flex-1">

                      <p className="text-sm font-medium text-slate-600">
                        Scans Completed
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Today's classifications
                      </p>

                    </div>

                    <span className="text-xl font-bold text-slate-900">
                      {completedScans}
                      <span className="ml-1 text-sm font-medium text-slate-400">
                        / {requiredScans}
                      </span>
                    </span>

                  </div>

                  {/* Remaining Scans */}
                  <div className="flex items-center gap-4 py-5">

                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <Recycle size={22} />
                    </div>

                    <div className="flex-1">

                      <p className="text-sm font-medium text-slate-600">
                        Remaining Scans
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Scans needed to reach your goal
                      </p>

                    </div>

                    <span className="text-xl font-bold text-slate-900">
                      {remainingScans}
                    </span>

                  </div>

                  {/* Points Per Scan */}
                  <div className="flex items-center gap-4 py-5">

                    <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                      <Zap size={22} />
                    </div>

                    <div className="flex-1">

                      <p className="text-sm font-medium text-slate-600">
                        Points Per Scan
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Reward per classification
                      </p>

                    </div>

                    <span className="text-xl font-bold text-amber-600">
                      +{POINTS_PER_SCAN}
                    </span>

                  </div>

                </div>

                {/* Scan Waste Action */}
                <button
                  type="button"
                  onClick={() => navigate("/ai")}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-800"
                >

                  <ScanLine size={19} />

                  {completed
                    ? "Continue Recycling"
                    : "Scan Waste"}

                  <ArrowRight size={18} />

                </button>

              </section>

            </div>

            {/* Daily Milestones */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">

              <div className="mb-7 flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h3 className="font-bold text-slate-900">
                    Daily Milestones
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Celebrate every step of your progress
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                  <Trophy size={22} />
                </div>

              </div>

              {/* Milestone Progress Bar */}
              <div className="relative mb-7 h-2.5 overflow-hidden rounded-full bg-slate-100">

                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${percent}%`,
                  }}
                  transition={{ duration: 0.8 }}
                  className="h-full rounded-full bg-primary-500"
                />

              </div>

              {/* Milestone Cards */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

                {milestones.map((milestone) => {

                  const achieved =
                    percent >= milestone.percent;

                  const targetPoints = Math.ceil(
                    goal * milestone.percent / 100
                  );

                  return (
                    <motion.div
                      key={milestone.percent}
                      whileHover={{ y: -3 }}
                      className={`rounded-xl border p-4 text-center ${
                        achieved
                          ? "border-primary-200 bg-primary-50"
                          : "border-slate-100 bg-slate-50"
                      }`}
                    >

                      <div
                        className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full ${
                          achieved
                            ? "bg-primary-600 text-white"
                            : "bg-slate-200 text-slate-400"
                        }`}
                      >

                        {achieved ? (
                          <CheckCircle size={22} />
                        ) : (
                          <Target size={22} />
                        )}

                      </div>

                      <h4
                        className={`text-xl font-bold ${
                          achieved
                            ? "text-primary-700"
                            : "text-slate-600"
                        }`}
                      >
                        {milestone.percent}%
                      </h4>

                      <p className="mt-1 text-xs font-medium text-slate-600">
                        {milestone.label}
                      </p>

                      <p className="mt-2 text-xs text-slate-400">
                        {targetPoints} Points
                      </p>

                    </motion.div>
                  );
                })}

              </div>

              {/* Next Milestone Message */}
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-700">

                <Sparkles
                  size={18}
                  className="shrink-0"
                />

                {completed
                  ? "All daily milestones achieved!"
                  : `${nextMilestonePoints} more points to reach your next milestone.`}

              </div>

            </section>

            {/* Data Refresh Information */}
            <div className="flex flex-wrap items-center justify-center gap-2 py-1 text-xs text-slate-400">

              <Clock size={14} />

              {lastUpdated && (
                <span>
                  Last updated:{" "}
                  {lastUpdated.toLocaleTimeString(
                    "en-IN",
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    }
                  )}
                </span>
              )}

              <span>· Auto refresh every 3 seconds</span>

            </div>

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

export default DailyGoal;
