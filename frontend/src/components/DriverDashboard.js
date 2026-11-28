import React, { useEffect, useState } from "react";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import { useNavigate } from "react-router-dom";

function DriverDashboard() {
  const [hotspots, setHotspots] = useState([]);
  const [collected, setCollected] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  // =========================
  // FETCH HOTSPOTS
  // =========================
  useEffect(() => {
    fetchHotspots();
  }, []);

  const fetchHotspots = async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://localhost:8000/stats/hotspots");
      setHotspots(res.data.hotspots || []);
    } catch (err) {
      console.error("Hotspot error:", err);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // MARK AS COLLECTED
  // =========================
 const markCollected = async (h, index) => {
  setCollected((prev) => [...prev, index]);

  try {
    await axios.post("http://localhost:8000/driver/collect", {
      username: user.name,
      lat: h.lat,
      lng: h.lng
    });
  } catch (err) {
    console.log(err);
  }
};
  // =========================
  // UI
  // =========================
  return (
    <DashboardLayout title="🚛 Driver Dashboard">

      {/* DRIVER INFO */}
      <div style={styles.card}>
        <h3>👋 Welcome, {user?.name}</h3>
        <p>Assigned Role: 🚛 Driver</p>
      </div>

      {/* ROUTE SECTION */}
      <div style={styles.card}>
        <h3>🗺 Route Navigation</h3>
        <button
          style={styles.routeBtn}
          onClick={() => navigate("/route")}
        >
          🚀 Open Route Map
        </button>
      </div>

      {/* HOTSPOTS LIST */}
      <div style={styles.card}>
        <h3>📍 Hotspots</h3>

        {loading ? (
          <p>Loading hotspots...</p>
        ) : hotspots.length === 0 ? (
          <p>No hotspots available</p>
        ) : (
          hotspots.map((h, i) => (
            <div key={i} style={styles.hotspot}>
              <div>
                📍 {h.lat.toFixed(3)}, {h.lng.toFixed(3)}
                <br />
                🗑 {h.count} scans
              </div>

              <button
                style={{
                  ...styles.collectBtn,
                  background: collected.includes(i) ? "#9e9e9e" : "#4CAF50"
                }}
                disabled={collected.includes(i)}
                onClick={() => markCollected(h,i)}
              >
                {collected.includes(i) ? "✔ Collected" : "Collect"}
              </button>
            </div>
          ))
        )}
      </div>

      {/* STATS */}
      <div style={styles.card}>
        <h3>📊 Today Stats</h3>
        <p>✔ Locations Collected: {collected.length}</p>
      </div>

    </DashboardLayout>
  );
}

export default DriverDashboard;


// 🎨 STYLES (MODERN GLASS UI)
const styles = {
  card: {
    background: "rgba(255,255,255,0.7)",
    backdropFilter: "blur(10px)",
    padding: "20px",
    borderRadius: "15px",
    marginBottom: "20px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.1)"
  },

  hotspot: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px",
    borderBottom: "1px solid #eee"
  },

  collectBtn: {
    padding: "8px 14px",
    border: "none",
    borderRadius: "8px",
    color: "white",
    cursor: "pointer",
    transition: "0.3s"
  },

  routeBtn: {
    padding: "12px 18px",
    background: "linear-gradient(45deg, #2196F3, #42A5F5)",
    color: "white",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "0.3s"
  }
};