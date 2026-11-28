import React from "react";
import { useNavigate } from "react-router-dom";
import "./DashboardLayout.css";

function DashboardLayout({ title, children }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="dashboard-container">

      {/* Sidebar */}
      <div className="sidebar">

        <div className="logo">
          🌍 EcoSmart
        </div>

        <div className="user-card">
          <div className="avatar">👤</div>

          <h3>{user?.name}</h3>

          <p>{user?.role?.toUpperCase()}</p>
        </div>

        {/* USER */}
        {user?.role === "user" && (
          <>
            <button onClick={() => navigate("/dashboard")}>
              🏠 Dashboard
            </button>

            <button onClick={() => navigate("/ai")}>
              🤖 AI Scan
            </button>

            <button onClick={() => navigate("/analytics")}>
              📊 Analytics
            </button>

            <button onClick={() => navigate("/history")}>
              📜 History
            </button>

            <button onClick={() => navigate("/daily")}>
              🎯 Daily Goal
            </button>

            <button onClick={() => navigate("/leaderboard")}>
              🏆 Leaderboard
            </button>
          </>
        )}

        {/* DRIVER */}
        {user?.role === "driver" && (
          <>
            <button onClick={() => navigate("/driver")}>
              🚛 Dashboard
            </button>

            <button onClick={() => navigate("/route")}>
              🗺 Route Map
            </button>

            <button onClick={() => navigate("/hotspots")}>
              📍 Hotspots
            </button>
          </>
        )}

        {/* ADMIN */}
        {user?.role === "admin" && (
          <>
            <button onClick={() => navigate("/admin")}>
              ⚙ Admin Panel
            </button>
          </>
        )}

        <button
          className="logout-btn"
          onClick={logout}
        >
          🚪 Logout
        </button>

      </div>

      {/* Main Content */}
      <div className="main-content">

        <div className="page-header">
          <h1>{title}</h1>
        </div>

        {children}

      </div>

    </div>
  );
}

export default DashboardLayout;