import React, { useEffect, useState } from "react";
import axios from "axios";

function RouteOptimization() {
  const [route, setRoute] = useState([]);
  const [start, setStart] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRoute();
  }, []);

  const fetchRoute = async () => {
    try {
      const res = await axios.get("http://localhost:5000/route/optimize");
      setRoute(res.data.route || []);
      setStart(res.data.start || null);
      setLoading(false);
    } catch (err) {
      console.error("Route error:", err);
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>🚛 Route Optimization</h2>

      {loading && <p>Loading route...</p>}

      {!loading && !start && <p>No hotspot data found.</p>}

      {!loading && start && (
        <>
          <p><b>Start Point:</b> {start.lat.toFixed(4)}, {start.lng.toFixed(4)}</p>

          <h3>Optimized Route Order:</h3>
          {route.length === 0 ? (
            <p>No additional stops.</p>
          ) : (
            route.map((p, i) => (
              <div key={i}>
                {i + 1}. {p.lat.toFixed(4)}, {p.lng.toFixed(4)}
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}

export default RouteOptimization;
