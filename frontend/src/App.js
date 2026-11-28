import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// 🔐 Auth
import AuthPage from "./components/AuthPage";
import ProtectedRoute from "./components/ProtectedRoute";

// 👤 USER
import Dashboard from "./components/Dashboard";
import WasteClassifier from "./components/WasteClassifier";
import Leaderboard from "./components/Leaderboard";
import Badges from "./components/Badges";
import History from "./components/History";
import DailyGoal from "./components/DailyGoal";
import WasteHotspotGraph from "./components/WasteHotspotGraph";

// 🚛 DRIVER
import RouteOptimization from "./components/RouteOptimization";
import RouteMap from "./components/RouteMap";
import DriverDashboard from "./components/DriverDashboard";

// 🛠 ADMIN
import AdminDashboard from "./components/AdminDashboard";

function App() {
  return (
    <Router>
      <Toaster
  position="top-right"
  reverseOrder={false}
  toastOptions={{
    duration: 3500,
    style: {
      background: "#ffffff",
      color: "#0f172a",
      border: "1px solid #e2e8f0",
      borderRadius: "12px",
      padding: "14px 18px",
      fontSize: "14px",
      boxShadow: "0 4px 24px rgba(15, 23, 42, 0.08)",
    },
    success: {
      iconTheme: {
        primary: "#16a34a",
        secondary: "#ffffff",
      },
    },
    error: {
      iconTheme: {
        primary: "#dc2626",
        secondary: "#ffffff",
      },
    },
  }}
/>
      <Routes>

        {/* ================= AUTH ================= */}
        <Route path="/" element={<AuthPage />} />

        {/* ================= USER ================= */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ai"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <WasteClassifier />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <Leaderboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/badges"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <Badges />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <History />
            </ProtectedRoute>
          }
        />

        <Route
          path="/daily"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <DailyGoal />
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytics"
          element={
            <ProtectedRoute allowedRoles={["user"]}>
              <WasteHotspotGraph />
            </ProtectedRoute>
          }
        />

        {/* ================= DRIVER ================= */}
        <Route
          path="/driver"
          element={
            <ProtectedRoute allowedRoles={["driver"]}>
              <DriverDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/route"
          element={
            <ProtectedRoute allowedRoles={["driver"]}>
              <RouteMap />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hotspots"
          element={
            <ProtectedRoute allowedRoles={["driver"]}>
              <RouteOptimization />
            </ProtectedRoute>
          }
        />

        {/* ================= ADMIN ================= */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

      </Routes>
    </Router>
  );
}

export default App;