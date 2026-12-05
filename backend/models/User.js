const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    index: {
      unique: true,
      partialFilterExpression: {
        email: { $type: "string" }
      }
    }
  },
  password: { type: String, required: true },
  points: { type: Number, default: 0 },

  // daily tracking
  dailyPoints: { type: Number, default: 0 },
  lastActiveDate: { type: String, default: null }, // 'YYYY-MM-DD'

  // badges - list of awarded badge keys
  badges: { type: [String], default: [] },

  dateJoined: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", userSchema);
