const express = require("express");
const router = express.Router();
const Scan = require("../models/Scan");

// ===============================
// Distance using Haversine
// ===============================
function haversine(a, b) {
  const R = 6371; // km
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * Math.PI / 180) *
    Math.cos(b.lat * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// ===============================
// Nearest Neighbor Algorithm
// ===============================
function buildRoute(points, start) {
  const remaining = [...points];
  const route = [];
  let current = start;

  while (remaining.length) {
    let nearestIndex = 0;
    let nearestDist = haversine(current, remaining[0]);

    for (let i = 1; i < remaining.length; i++) {
      const d = haversine(current, remaining[i]);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIndex = i;
      }
    }

    current = remaining.splice(nearestIndex, 1)[0];
    route.push(current);
  }

  return route;
}

// ===============================
// API: Optimize Route
// ===============================
router.get("/optimize", async (req, res) => {
  try {
    const scans = await Scan.find({});

    if (!scans.length) {
      return res.json({ start: null, route: [] });
    }

    const points = scans.map(s => ({
      lat: s.lat,
      lng: s.lng
    }));

    const start = points[0];
    const route = buildRoute(points.slice(1), start);

    res.json({ start, route });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Route optimization failed" });
  }
});

module.exports = router;
