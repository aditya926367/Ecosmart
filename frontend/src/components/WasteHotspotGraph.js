import React, { useEffect, useState } from "react";
import axios from "axios";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import "./WasteHotspotGraph.css";

const COLORS = [
  "#4CAF50",
  "#2196F3",
  "#FFC107",
  "#FF5722",
  "#9C27B0",
  "#00BCD4",
  "#8BC34A",
  "#E91E63"
];

function WasteHotspotGraph() {
  const [counts, setCounts] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [user] = useState(() =>
    JSON.parse(localStorage.getItem("user"))
  );

  useEffect(() => {
    if (!user || !user.name) return;

    const fetchData = async () => {
      try {
        setLoading(true);

        const countRes = await axios.get(
          `http://localhost:8000/stats/user-wastecounts/${user.name}`
        );

        const hotspotRes = await axios.get(
          `http://localhost:8000/stats/user-hotspots/${user.name}`
        );

        setCounts(countRes.data.counts || []);
        setHotspots(hotspotRes.data.hotspots || []);
      } catch (err) {
        console.error("Analytics Error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  return (
    <div className="analytics-container">
      <h1 className="analytics-title">
        ♻️ My Waste Analytics Dashboard
      </h1>

      {loading ? (
        <div className="loading">
          Loading analytics...
        </div>
      ) : (
        <div className="analytics-grid">

          {/* Pie Chart */}
          <div className="analytics-card">
            <h2>📊 Waste Distribution</h2>

            {counts.length === 0 ? (
              <p>No waste data available.</p>
            ) : (
              <PieChart width={400} height={320}>
                <Pie
                  data={counts}
                  dataKey="count"
                  nameKey="waste_type"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {counts.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            )}
          </div>

          {/* Hotspots */}
          <div className="analytics-card">
            <h2>📍 Waste Hotspots</h2>

            {hotspots.length === 0 ? (
              <p>No hotspot data available.</p>
            ) : (
              hotspots.map((h, i) => (
                <div className="hotspot-item" key={i}>
                  <div className="rank-badge">
                    #{i + 1}
                  </div>

                  <p>
                    <strong>Location:</strong><br />
                    {h.lat.toFixed(3)}, {h.lng.toFixed(3)}
                  </p>

                  <p>
                    <strong>Scans:</strong> {h.count}
                  </p>
                </div>
              ))
            )}
          </div>

        </div>
      )}
    </div>
  );
}

export default WasteHotspotGraph;