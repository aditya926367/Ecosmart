import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { useNavigate } from "react-router-dom";


function Dashboard() {
  const [user, setUser] = useState(null);
  const [points, setPoints] = useState(0);
  const [chartData, setChartData] = useState([]);
  const navigate = useNavigate();

  // =========================
  // LOAD USER + FETCH DATA
  // =========================
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));

    if (!storedUser) {
      navigate("/");
      return;
    }

    setUser(storedUser);

    fetchPoints(storedUser.name);

    // 🔥 AUTO REFRESH
    const interval = setInterval(() => {
      fetchPoints(storedUser.name);
    }, 3000);

    return () => clearInterval(interval);

  }, [navigate]);

  // =========================
  // FETCH POINTS
  // =========================
  const fetchPoints = async (username) => {
    try {
      const res = await axios.get("http://localhost:8000/leaderboard");

      const foundUser = res.data.find(
        (u) =>
          (u.username || u.name)?.trim() === username.trim()
      );

      setPoints(foundUser ? foundUser.points : 0);

      // 🔥 STATIC CHART (can replace with dynamic later)
      setChartData([
        { waste: "Plastic", points: 10 },
        { waste: "Paper", points: 8 },
        { waste: "Metal", points: 12 },
        { waste: "Glass", points: 8 },
      ]);

    } catch (err) {
      console.log("Error fetching:", err);
    }
  };

  // =========================
  // LOGOUT
  // =========================
  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  // =========================
  // UI
  // =========================
  return (
    <div style={styles.container}>
      <h2 style={styles.title}>🌍 EcoSmart Dashboard</h2>

      {user && (
        <>
          {/* USER INFO */}
          <div style={styles.card}>
            <p><b>👤 Username:</b> {user.name}</p>
            <h3 style={styles.points}>🏆 Total Points: {points}</h3>
            <p style={{ fontSize: "12px" }}>🔄 Auto updating...</p>
          </div>

          {/* NAVIGATION */}
          <div style={styles.nav}>
            <button onClick={() => navigate("/ai")} style={styles.btn}>🤖 AI</button>
            <button onClick={() => navigate("/leaderboard")} style={styles.btn}>🏆 Leaderboard</button>
            <button onClick={() => navigate("/analytics")} style={styles.btn}>📊 Analytics</button>
            <button onClick={() => navigate("/daily")} style={styles.btn}>🎯 Goal</button>
            <button onClick={() => navigate("/history")} style={styles.btn}>📜 History</button>
          
          </div>

          {/* CHART */}
          <div style={styles.chartCard}>
            <h3>♻️ Waste Category Points</h3>

            <BarChart width={450} height={300} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="waste" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="points" fill="#4CAF50" />
            </BarChart>
          </div>

          
         <div>
          {/* LOGOUT */}
          <button onClick={logout} style={styles.logout}>
            Logout
          </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;


// =========================
// STYLES
// =========================
const styles = {
  container: {
    textAlign: "center",
    padding: "20px",
    minHeight: "100vh",
    background: "linear-gradient(to right, #4CAF50, #81C784)",
    color: "white",
  },

  title: {
    marginBottom: "20px",
  },

  card: {
    background: "orange",
    color: "black",
    padding: "15px",
    borderRadius: "12px",
    margin: "10px auto",
    width: "300px",
    boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
  },

  points: {
    color: "green",
  },

  nav: {
    marginTop: "20px",
  },

  btn: {
    margin: "8px",
    padding: "10px 15px",
    borderRadius: "8px",
    border: "none",
    background: "#2E7D32",
    color: "white",
    cursor: "pointer",
  },

  chartCard: {
    background: "white",
    color: "black",
    marginTop: "30px",
    padding: "5px",
    borderRadius: "12px",
    display: "inline-block",
    boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
  },

  logout: {
    marginTop: "20px",
    padding: "10px 20px",
    borderRadius: "8px",
    border: "none",
    background: "magenta",
    color: "white",
    cursor: "pointer",
  },
};