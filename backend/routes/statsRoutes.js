// backend/routes/statsRoutes.js
const express = require("express");
const router = express.Router();
const Scan = require("../models/Scan");

// 1) Counts per waste_type
// GET /stats/wastecounts
router.get("/wastecounts", async (req, res) => {
  try {
    const agg = await Scan.aggregate([
      { $group: { _id: "$waste_type", count: { $sum: 1 } } },
      { $project: { waste_type: "$_id", count: 1, _id: 0 } },
      { $sort: { count: -1 } }
    ]);
    res.json({ counts: agg });
  } catch (err) {
    console.error("wastecounts error:", err);
    res.status(500).json({ message: err.message });
  }
});

// 2) Hotspots by rounded coordinates (3 decimals ~ 100m)
 // GET /stats/hotspots
router.get("/hotspots", async (req, res) => {
  try {
    const agg = await Scan.aggregate([
      { $match: { "location.lat": { $exists: true }, "location.lng": { $exists: true } } },
      { $addFields: {
          latRound: { $round: ["$location.lat", 3] },
          lngRound: { $round: ["$location.lng", 3] }
      }},
      { $group: { _id: { lat: "$latRound", lng: "$lngRound" }, count: { $sum: 1 } } },
      { $project: { lat: "$_id.lat", lng: "$_id.lng", count: 1, _id: 0 } },
      { $sort: { count: -1 } },
      { $limit: 50 }
    ]);
    res.json({ hotspots: agg });
  } catch (err) {
    console.error("hotspots error:", err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
