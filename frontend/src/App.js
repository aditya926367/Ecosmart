import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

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