import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// FIX 1: require() breaks in Vite/ESM builds — use URL imports instead
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// FIX 2: Custom colored icons for start, stop, and numbered waypoints
const makeIcon = (color, label) =>
  L.divIcon({
    className: "",
    html: `<div style="
      background:${color};
      color:#fff;
      width:28px;height:28px;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      border:2px solid #fff;
      box-shadow:0 1px 4px rgba(0,0,0,.3);
      display:flex;align-items:center;justify-content:center;
    ">
      <span style="transform:rotate(45deg);font-size:11px;font-weight:600">${label}</span>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -30],
  });

// FIX 3: MapContainer center is NOT reactive — use this inner component to update view
function FlyToRoute({ route }) {
  const map = useMap();
  useEffect(() => {
    if (route.length > 1) {
      map.fitBounds(route);
    }
  }, [route, map]);
  return null;
}

// FIX 4: OSRM has a URL length limit — chunk large point sets
const MAX_OSRM_WAYPOINTS = 100;

function RouteMap() {
  const [route, setRoute] = useState([]);
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [totalDistance, setTotalDistance] = useState(null);
  const [totalDuration, setTotalDuration] = useState(null);

  const fetchRoute = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Step 1: Get optimized bin points from backend
      const res = await axios.get("http://localhost:8000/route");
      const backendPoints = res.data.route;

      if (!backendPoints || backendPoints.length === 0) {
        setError("No route points returned from server.");
        return;
      }

      // FIX 5: Single point — just show the marker, skip OSRM
      if (backendPoints.length < 2) {
        setPoints(backendPoints);
        setError("Only one point available — no route to draw.");
        return;
      }

      setPoints(backendPoints);

      // FIX 6: Clamp to OSRM waypoint limit
      const clipped = backendPoints.slice(0, MAX_OSRM_WAYPOINTS);
      if (backendPoints.length > MAX_OSRM_WAYPOINTS) {
        console.warn(`Clipped to ${MAX_OSRM_WAYPOINTS} waypoints for OSRM.`);
      }

      // Step 2: Build OSRM coordinate string (lng,lat order)
      const coords = clipped.map((p) => `${p.lng},${p.lat}`).join(";");

      // Step 3: Fetch real road route from OSRM
      const osrmRes = await axios.get(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`
      );

      // FIX 7: Validate OSRM response shape before destructuring
      const osrmRoute = osrmRes.data?.routes?.[0];
      if (!osrmRoute) {
        setError("OSRM returned no route. Check if coordinates are on routable roads.");
        return;
      }

      const routeCoords = osrmRoute.geometry.coordinates;

      // Step 4: Convert [lng, lat] → [lat, lng] for Leaflet
      const formattedRoute = routeCoords.map((c) => [c[1], c[0]]);
      setRoute(formattedRoute);

      // FIX 8: Expose distance and duration for display
      setTotalDistance((osrmRoute.distance / 1000).toFixed(2));   // km
      setTotalDuration(Math.round(osrmRoute.duration / 60));       // minutes

    } catch (err) {
      // FIX 9: Distinguish network errors from server errors
      if (err.response) {
        setError(`Server error ${err.response.status}: ${err.response.data?.message || "Unknown"}`);
      } else if (err.request) {
        setError("Cannot reach server. Is localhost:8000 running?");
      } else {
        setError(`Error: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoute();
  }, [fetchRoute]);

  // FIX 10: Default center near Patna (matching your GPS location)
  const defaultCenter = [25.6, 85.1];

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h2 style={{ textAlign: "center", marginBottom: 8 }}>
        Smart Waste Collection Route
      </h2>

      {/* Stats bar */}
      {totalDistance && (
        <div style={{
          display: "flex", justifyContent: "center", gap: 24,
          marginBottom: 12, fontSize: 14, color: "#555"
        }}>
          <span>Distance: <strong>{totalDistance} km</strong></span>
          <span>Est. time: <strong>{totalDuration} min</strong></span>
          <span>Stops: <strong>{points.length}</strong></span>
        </div>
      )}

      {/* Status messages */}
      {loading && (
        <p style={{ textAlign: "center", color: "#4CAF50" }}>Loading route...</p>
      )}
      {error && (
        <p style={{ textAlign: "center", color: "#c0392b" }}>{error}</p>
      )}

      <MapContainer
        // FIX 11: center and zoom are initial values only — FlyToRoute handles updates
        center={defaultCenter}
        zoom={13}
        style={{ height: "500px", width: "100%", borderRadius: 12 }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
        />

        {/* Auto-fit map bounds when route loads */}
        {route.length > 1 && <FlyToRoute route={route} />}

        {/* Numbered markers for each bin stop */}
        {points.map((p, i) => {
          const isFirst = i === 0;
          const isLast = i === points.length - 1;
          const color = isFirst ? "#4CAF50" : isLast ? "#f44336" : "#2196F3";
          const label = isFirst ? "S" : isLast ? "E" : i;

          return (
            <Marker
              key={i}
              position={[p.lat, p.lng]}
              icon={makeIcon(color, label)}
            >
              {/* FIX 12: Add popups so driver can see stop details */}
              <Popup>
                <strong>Stop {i + 1}</strong><br />
                {p.address || `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}<br />
                {p.waste_type && <span>Type: {p.waste_type}</span>}
              </Popup>
            </Marker>
          );
        })}

        {/* Road-following route polyline */}
        {route.length > 1 && (
          <Polyline
            positions={route}
            color="#4CAF50"
            weight={4}
            opacity={0.8}
          />
        )}
      </MapContainer>

      {/* Refresh button */}
      <div style={{ textAlign: "center", marginTop: 12 }}>
        <button
          onClick={fetchRoute}
          disabled={loading}
          style={{
            padding: "10px 24px",
            background: "#4CAF50",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "bold",
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? "Refreshing..." : "Refresh Route"}
        </button>
      </div>
    </div>
  );
}

export default RouteMap;