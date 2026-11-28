import React, { useEffect, useState } from "react";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";

function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [drivers, setDrivers] = useState([]);

  // =========================
  // FETCH ALL DATA
  // =========================
  useEffect(() => {
    fetchStats();
    fetchUsers();
    fetchAnalytics();
    fetchHotspots();
    fetchDriverStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await axios.get("http://localhost:8000/admin/stats");
      setStats(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get("http://localhost:8000/admin/users");
      setUsers(res.data.users || []);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get("http://localhost:8000/stats/wastecounts");
      setAnalytics(res.data.counts || []);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchHotspots = async () => {
    try {
      const res = await axios.get("http://localhost:8000/stats/hotspots");
      setHotspots(res.data.hotspots || []);
    } catch (err) {
      console.log(err);
    }
  };
  
  const fetchDriverStats = async () => {
  try {
    const res = await axios.get("http://localhost:8000/admin/driver-stats");
    setDrivers(res.data.drivers || []);
  } catch (err) {
    console.log(err);
  }
};

  // =========================
  // DELETE USER
  // =========================
  const deleteUser = async (email) => {
    try {
      await axios.delete(`http://localhost:8000/admin/delete/${email}`);
      fetchUsers(); // refresh
    } catch (err) {
      console.log(err);
    }
  };

  // =========================
  // UI
  // =========================
  return (
    <DashboardLayout title="🛠 Admin Dashboard">

      {/* ================= STATS ================= */}
      <div style={styles.grid}>
        <div style={styles.card}>
          <h3>👥 Total Users</h3>
          <h2>{stats.totalUsers || 0}</h2>
        </div>

        <div style={styles.card}>
          <h3>📊 Total Predictions</h3>
          <h2>{stats.totalPredictions || 0}</h2>
        </div>

        <div style={styles.card}>
          <h3>📍 Hotspots</h3>
          <h2>{hotspots.length}</h2>
        </div>
      </div>

      {/* ================= ANALYTICS ================= */}
      <div style={styles.card}>
        <h3>📈 Waste Analytics</h3>

        {analytics.length === 0 ? (
          <p>No data available</p>
        ) : (
          analytics.map((a, i) => (
            <div key={i} style={styles.analyticsRow}>
              <span>{a.waste_type}</span>
              <span>{a.count}</span>
            </div>
          ))
        )}
      </div>

      {/* ================= USERS ================= */}
      <div style={styles.card}>
        <h3>👥 User Management</h3>

        {users.length === 0 ? (
          <p>No users found</p>
        ) : (
          users.map((u, i) => (
            <div key={i} style={styles.userRow}>
              <div>
                <b>{u.name}</b> ({u.role})
                <br />
                <span style={{ fontSize: 12 }}>{u.email}</span>
              </div>

              <button
                style={styles.deleteBtn}
                onClick={() => deleteUser(u.email)}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      {/* ================= HOTSPOTS ================= */}
      <div style={styles.card}>
        <h3>📍 Top Hotspots</h3>

        {hotspots.map((h, i) => (
          <div key={i} style={styles.hotspot}>
            📍 {h.lat.toFixed(3)}, {h.lng.toFixed(3)} — 🗑 {h.count}
          </div>
        ))}
      </div>
       {/* ================= DRIVERS ================= */}
              <div style={styles.card}>
          <h3>🚛 Driver Performance</h3>

          {drivers.length === 0 ? (
            <p>No driver data</p>
          ) : (
            drivers.map((d, i) => (
              <div key={i} style={styles.driverRow}>
                <div>
                  <b>{d.driver}</b>
                </div>

                <div>
                  ✔ Collected: {d.collected}
                </div>
              </div>
            ))
          )}
        </div>
    </DashboardLayout>
  );
}

export default AdminDashboard;


// 🎨 MODERN STYLES
const styles = {
  grid: {
    display: "flex",
    gap: "20px",
    marginBottom: "20px"
  },

  card: {
    background: "rgba(255,255,255,0.7)",
    backdropFilter: "blur(10px)",
    padding: "20px",
    borderRadius: "15px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
    flex: 1,
    marginBottom: "20px"
  },

  analyticsRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "8px 0",
    borderBottom: "1px solid #eee"
  },

  userRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px",
    borderBottom: "1px solid #eee"
  },

  deleteBtn: {
    background: "#e53935",
    color: "white",
    border: "none",
    padding: "6px 12px",
    borderRadius: "8px",
    cursor: "pointer"
  },

  hotspot: {
    padding: "8px",
    borderBottom: "1px solid #eee"
  },

  driverRow: {
  display: "flex",
  justifyContent: "space-between",
  padding: "10px",
  borderBottom: "1px solid #eee"
}
};