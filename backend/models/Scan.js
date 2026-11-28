const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema({
  waste_type: String,
  lat: Number,
  lng: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Scan", scanSchema);
