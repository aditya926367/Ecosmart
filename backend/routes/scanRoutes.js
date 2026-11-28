const express = require("express");
const router = express.Router();
const Scan = require("../models/Scan");

router.post("/add", async (req, res) => {
  try {
    const { waste_type, lat, lng } = req.body;
    const scan = new Scan({ waste_type, lat, lng });
    await scan.save();
    res.json({ message: "Scan saved successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to save scan" });
  }
});

module.exports = router;
