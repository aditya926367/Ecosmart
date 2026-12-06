
import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Leaf,
  Award,
  Medal,
  Trophy,
  Crown,
  Target,
  Lock,
  CheckCircle,
  Sparkles,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ScanLine,
  ArrowRight,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";

const API_URL = "http://localhost:5000";

// Visual styles only.
// Actual badge requirements come from the backend.
const badgeStyles = {
  bronze: {
    icon: Medal,
    color: "text-orange-700",
    background: "bg-orange-50",
    border: "border-orange-200",
    gradient: "from-orange-100 to-orange-200",
    progress: "bg-orange-500",
  },

  silver: {
    icon: Medal,
    color: "text-slate-600",
    background: "bg-slate-100",
    border: "border-slate-300",
    gradient: "from-slate-100 to-slate-200",
    progress: "bg-slate-500",
  },

  gold: {
    icon: Trophy,
    color: "text-amber-600",
    background: "bg-amber-50",
    border: "border-amber-200",
    gradient: "from-amber-100 to-yellow-200",
    progress: "bg-amber-500",
  },

  eco_master: {
    icon: Crown,
    color: "text-primary-700",
    background: "bg-primary-50",
    border: "border-primary-200",
    gradient: "from-primary-100 to-primary-200",
    progress: "bg-primary-600",
  },
};

const defaultStyle = {
  icon: Award,
  color: "text-primary-700",
  background: "bg-primary-50",
  border: "border-primary-200",
  gradient: "from-primary-100 to-primary-200",
  progress: "bg-primary-500",
};

const getBadgeStyle = (key) => {
  const normalized = String(key || "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");

  return badgeStyles[normalized] || defaultStyle;
};

const getProgress = (points, required) =>
  required > 0
    ? Math.min(
        100,
        Math.max(0, Math.floor((points / required) * 100))
      )
    : 100;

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

// Individual achievement card
function BadgeCard({ badge, points, index }) {
  const style = getBadgeStyle(badge.key);

  const Icon = style.icon;

  const awarded = badge.awarded === true;

  const progress = getProgress(
    points,
    badge.required
  );

  const remaining = Math.max(
    0,
    badge.required - points
  );

  const eligible = !awarded && remaining === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      whileHover={{ y: -4 }}
      className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-card sm:p-6 ${
        awarded
          ? style.border
          : "border-slate-200"
      }`}
    >
      {/* Achievement Status */}
      <div className="mb-5 flex items-center justify-between">

        {awarded ? (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-700">

            <CheckCircle size={17} />

            Awarded
          </div>
        ) : eligible ? (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">

            <AlertCircle size={16} />

            Award Pending
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">

            <Lock size={15} />

            Locked
          </div>
        )}

        {awarded && (
          <Sparkles
            size={20}
            className={style.color}
          />
        )}

      </div>

      {/* Badge Illustration */}
      <div className="flex flex-col items-center text-center">

        <motion.div
          whileHover={{ scale: 1.06 }}
          className={`relative mb-5 flex h-28 w-28 items-center justify-center rounded-full border-4 bg-gradient-to-br ${style.gradient} ${style.border} ${
            awarded ? "" : "opacity-60"
          }`}
        >

          <div
            className={`flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/70 ${style.color}`}
          >
            <Icon
              size={43}
              strokeWidth={1.8}
            />
          </div>

          {awarded ? (
            <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary-600 text-white">

              <CheckCircle size={17} />

            </span>
          ) : (
            <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-slate-500">

              <Lock size={15} />

            </span>
          )}

        </motion.div>

        <h3 className="text-xl font-bold text-slate-900">
          {badge.title}
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          {badge.required.toLocaleString()} points required
        </p>

      </div>

      {/* Badge Progress */}
      <div className="mt-7">

        <div className="mb-2 flex items-center justify-between text-xs">

          <span className="font-medium text-slate-500">
            Points progress
          </span>

          <span className={`font-semibold ${style.color}`}>
            {progress}%
          </span>

        </div>

        <div
          role="progressbar"
          aria-label={`${badge.title} points progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-2.5 overflow-hidden rounded-full bg-slate-100"
        >

          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8 }}
            className={`h-full rounded-full ${style.progress}`}
          />

        </div>

        <div
          className={`mt-5 rounded-xl px-3 py-3 text-center text-xs font-medium ${
            awarded
              ? "bg-primary-50 text-primary-700"
              : eligible
              ? "bg-amber-50 text-amber-700"
              : "bg-slate-50 text-slate-500"
          }`}
        >

          {awarded
            ? "Achievement unlocked!"
            : eligible
            ? "Points reached. Waiting for award."
            : `${remaining.toLocaleString()} more points to unlock`}

        </div>

      </div>

    </motion.div>
  );
}

function Badges() {
  const navigate = useNavigate();

  const [badges, setBadges] = useState([]);
  const [points, setPoints] = useState(0);

  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [user] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("user")
      );
    } catch {
      return null;
    }
  });

  // Fetch badge data from Node.js backend
  useEffect(() => {
    if (!user?.email) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    let active = true;

    const controller = new AbortController();

    const fetchBadges = async () => {
      setRefreshing(true);

      try {
        const email = encodeURIComponent(user.email);

        const response = await axios.get(
          `${API_URL}/users/badges/${email}`,
          {
            signal: controller.signal,
            timeout: 10000,
          }
        );

        if (!active) return;

        const data = response.data;

        if (
          !Array.isArray(data?.badges) ||
          data?.points == null ||
          !Number.isFinite(Number(data.points)) ||
          Number(data.points) < 0
        ) {
          throw new Error("Invalid badge response");
        }

        const normalizedBadges = data.badges
          .filter(
            (item) =>
              item &&
              item.key &&
              item.required != null &&
              Number.isFinite(Number(item.required)) &&
              Number(item.required) >= 0
          )
          .map((item) => ({
            ...item,
            key: String(item.key),
            title: String(item.title || item.key),
            required: Number(item.required),
            awarded: item.awarded === true,
          }))
          .sort((a, b) => a.required - b.required);

        setBadges(normalizedBadges);

        setPoints(Number(data.points));

        setError("");

      } catch (err) {
        if (!active || axios.isCancel(err)) {
          return;
        }

        console.error("Badges API Error:", err);

        setError(
          "Unable to load achievements. Check your Node.js backend on port 5000."
        );

      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchBadges();

    return () => {
      active = false;
      controller.abort();
    };

  }, [user, refreshKey]);

  // Achievement summary
  const awardedBadges = badges.filter(
    (badge) => badge.awarded
  );

  const lockedBadges = badges.filter(
    (badge) => !badge.awarded
  );

  const pendingAwards = lockedBadges.filter(
    (badge) => points >= badge.required
  );

  const nextBadge = lockedBadges.find(
    (badge) => badge.required > points
  );

  const collectionPercent =
    badges.length > 0
      ? Math.round(
          (awardedBadges.length / badges.length) * 100
        )
      : 0;

  const filteredBadges =
    filter === "awarded"
      ? awardedBadges
      : filter === "locked"
      ? lockedBadges
      : badges;

  const nextStyle = nextBadge
    ? getBadgeStyle(nextBadge.key)
    : defaultStyle;

  const NextIcon = nextStyle.icon;

  const nextProgress = nextBadge
    ? getProgress(points, nextBadge.required)
    : 0;

  return (
    <DashboardLayout title="Badges">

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

              <Award size={17} />

              Your achievements

            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Badges & Rewards
            </h2>

            <p className="mt-3 text-sm text-primary-100/70">
              Celebrate your recycling journey.
            </p>

          </div>

        </motion.section>

        {/* Overview Header */}
        <div className="flex items-center justify-between gap-3">

          <div>

            <h2 className="text-xl font-bold text-slate-900">
              Achievement Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Earn points and unlock new achievements.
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

        {/* Loading State */}
        {loading ? (

          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">

            <div className="flex items-center gap-3 text-sm text-slate-500">

              <LoaderCircle
                size={24}
                className="animate-spin text-primary-600"
              />

              Loading achievements...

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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

              <StatCard
                icon={Trophy}
                title="Total Points"
                value={points.toLocaleString()}
                subtitle="Your reward points"
                color="text-amber-600"
                background="bg-amber-50"
              />

              <StatCard
                icon={Award}
                title="Badges Earned"
                value={`${awardedBadges.length} / ${badges.length}`}
                subtitle={`${collectionPercent}% of collection completed`}
                color="text-primary-600"
                background="bg-primary-50"
              />

              <StatCard
                icon={Target}
                title="Next Milestone"
                value={
                  nextBadge
                    ? nextBadge.required.toLocaleString()
                    : "—"
                }
                subtitle={
                  nextBadge
                    ? nextBadge.title
                    : badges.length === 0
                    ? "No milestones available"
                    : pendingAwards.length > 0
                    ? "Awaiting badge awards"
                    : "All milestones achieved"
                }
                color="text-blue-600"
                background="bg-blue-50"
              />

            </div>

            {/* Pending Award Warning */}
            {pendingAwards.length > 0 && (

              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
              >

                <AlertCircle
                  size={20}
                  className="mt-0.5 shrink-0"
                />

                <div>

                  <p className="font-semibold">
                    Achievement update pending
                  </p>

                  <p className="mt-1 text-xs">
                    You have enough points for{" "}
                    {pendingAwards
                      .map((badge) => badge.title)
                      .join(", ")}
                    , but the backend has not awarded
                    these badges yet.
                  </p>

                </div>

              </div>

            )}

            {/* Next Achievement */}
            {nextBadge && (

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">

                <div className="flex flex-wrap items-center gap-4">

                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${nextStyle.background} ${nextStyle.color}`}
                  >
                    <NextIcon size={32} />
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Next Achievement
                    </p>

                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      {nextBadge.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">

                      {Math.max(
                        0,
                        nextBadge.required - points
                      ).toLocaleString()} more points required

                    </p>

                  </div>

                  <div className="text-right">

                    <p className="text-3xl font-bold text-primary-700">
                      {nextProgress}%
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Completed
                    </p>

                  </div>

                </div>

                <div
                  role="progressbar"
                  aria-label="Next achievement progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={nextProgress}
                  className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100"
                >

                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${nextProgress}%`,
                    }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-primary-500"
                  />

                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">

                  <span>
                    {points.toLocaleString()} points
                  </span>

                  <span>
                    {nextBadge.required.toLocaleString()} points
                  </span>

                </div>

              </section>

            )}

            {/* All Achievements Completed */}
            {badges.length > 0 &&
              awardedBadges.length === badges.length && (

                <section className="rounded-2xl border border-primary-200 bg-primary-50 p-6">

                  <div className="flex items-center gap-4">

                    <div className="rounded-2xl bg-primary-100 p-4 text-primary-700">

                      <Crown size={32} />

                    </div>

                    <div>

                      <h3 className="font-bold text-primary-950">
                        Collection Completed!
                      </h3>

                      <p className="mt-1 text-sm text-primary-700">
                        You have earned every available badge.
                      </p>

                    </div>

                  </div>

                </section>

            )}

            {/* Achievement Collection Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <h2 className="text-xl font-bold text-slate-900">
                  Achievement Collection
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Explore your recycling milestones.
                </p>

              </div>

              {/* Badge Filters */}
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">

                {[
                  {
                    key: "all",
                    label: "All",
                    count: badges.length,
                  },
                  {
                    key: "awarded",
                    label: "Awarded",
                    count: awardedBadges.length,
                  },
                  {
                    key: "locked",
                    label: "Not Awarded",
                    count: lockedBadges.length,
                  },
                ].map((item) => (

                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={filter === item.key}
                    onClick={() =>
                      setFilter(item.key)
                    }
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      filter === item.key
                        ? "bg-primary-700 text-white"
                        : "text-slate-500 hover:bg-slate-50"
                    }`}
                  >

                    {item.label} ({item.count})

                  </button>

                ))}

              </div>

            </div>

            {/* Badge Cards */}
            {filteredBadges.length > 0 ? (

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                {filteredBadges.map((badge, index) => (

                  <BadgeCard
                    key={badge.key}
                    badge={badge}
                    points={points}
                    index={index}
                  />

                ))}

              </div>

            ) : (

              /* Empty State */
              <section className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">

                <div className="mb-4 rounded-3xl bg-primary-50 p-5 text-primary-400">

                  <Award size={38} />

                </div>

                <h3 className="font-semibold text-slate-800">

                  {filter === "awarded"
                    ? "No awarded badges yet"
                    : filter === "locked"
                    ? "No pending badges"
                    : "No achievements available"}

                </h3>

                <p className="mt-2 text-sm text-slate-500">

                  {filter === "awarded"
                    ? "Keep recycling to unlock your first achievement."
                    : filter === "locked"
                    ? "You have no unawarded badges in this collection."
                    : "Achievement records are currently unavailable."}

                </p>

                {filter !== "all" && (

                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className="mt-5 rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-800"
                  >
                    View All Badges
                  </button>

                )}

              </section>

            )}

            {/* Collection Completion */}
            {badges.length > 0 && (

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">

                <div className="flex items-center justify-between gap-4">

                  <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-primary-50 p-3 text-primary-600">

                      <Award size={24} />

                    </div>

                    <div>

                      <h3 className="font-bold text-slate-900">
                        Collection Progress
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {awardedBadges.length} of {badges.length} achievements awarded
                      </p>

                    </div>

                  </div>

                  <span className="text-2xl font-bold text-primary-700">
                    {collectionPercent}%
                  </span>

                </div>

                <div
                  role="progressbar"
                  aria-label="Badge collection completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={collectionPercent}
                  className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100"
                >

                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${collectionPercent}%`,
                    }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-primary-500"
                  />

                </div>

              </section>

            )}

            {/* Scan Waste CTA */}
            <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-primary-100 bg-primary-50 p-6">

              <div className="flex items-center gap-4">

                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-primary-700">

                  <Sparkles size={27} />

                </div>

                <div>

                  <h3 className="font-bold text-primary-950">
                    Unlock your next achievement
                  </h3>

                  <p className="mt-1 text-sm text-primary-700">
                    Keep scanning. Keep making a difference.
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

export default Badges;
