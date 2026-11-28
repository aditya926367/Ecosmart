const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Scan = require("../models/Scan");

// Points mapping
const pointsMap = {
  plastic: 10,
  paper: 8,
  metal: 12,
  glass: 8,
  cardboard: 7,
  organic: 5,
  e_waste: 15,
  trash: 1,
};

// Normalize model outputs
const normalize = {
  plastic_bottle: "plastic",
  plastic: "plastic",
  metal_can: "metal",
  metal: "metal",
  cardboard_box: "cardboard",
  cardboard: "cardboard",
  glass_bottle: "glass",
  glass: "glass",
  organic_waste: "organic",
  organic: "organic",
  ewaste: "e_waste",
  e_waste: "e_waste",
  trash: "trash",
};

// Badges thresholds
const badgeThresholds = [
  { key: "bronze", title: "Bronze Recycler", points: 50 },
  { key: "silver", title: "Silver Recycler", points: 150 },
  { key: "gold", title: "Gold Recycler", points: 300 },
  { key: "eco_master", title: "Eco Master", points: 1000 },
];

// helper
function todayDateString() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exist = await User.findOne({ email });
    if (exist) return res.status(400).json({ message: "User already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      password: hashed,
      points: 0,
      dailyPoints: 0,
      lastActiveDate: null,
      badges: [],
    });
    await user.save();
    return res.json({ message: "User registered successfully", user });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user)
      return res.status(400).json({
        message: "User not found"
      });

    const match = await bcrypt.compare(password, user.password);

    if (!match)
      return res.status(400).json({
        message: "Invalid password"
      });

    // Generate JWT using environment variable
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.json({
      message: "Login successful",
      token,
      user: {
        name: user.name,
        email: user.email,
        points: user.points,
        badges: user.badges
      },
    });

  } catch (err) {
    return res.status(500).json({
      message: err.message
    });
  }
});
    

// AWARD (score + history + badges + daily)
router.post("/award", async (req, res) => {
  try {
    const { email, waste_type, confidence } = req.body;
    if (!email || !waste_type) return res.status(400).json({ message: "Missing fields" });

    const rawType = waste_type.toString().toLowerCase();
    const finalType = normalize[rawType] || "trash";
    const addPoints = pointsMap[finalType] || 0;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // reset daily if date changed
    const today = todayDateString();
    let newDaily = user.dailyPoints || 0;
    if (user.lastActiveDate !== today) newDaily = 0;
    newDaily += addPoints;

    user.points = (user.points || 0) + addPoints;
    user.dailyPoints = newDaily;
    user.lastActiveDate = today;

    // award badges
    const newlyAwarded = [];
    for (const b of badgeThresholds) {
      if (user.points >= b.points && !user.badges.includes(b.key)) {
        user.badges.push(b.key);
        newlyAwarded.push(b.key);
      }
    }

    await user.save();

    // record scan
const scan = new Scan({
  email,
  waste_type: finalType,
  points: addPoints,
  confidence: confidence || 0,
  location: req.body.location || null
});
await scan.save();


    return res.json({
      message: "Points awarded",
      added: addPoints,
      user,
      newBadges: newlyAwarded,
    });
  } catch (err) {
    console.error("Award error:", err);
    return res.status(500).json({ message: err.message });
  }
});

// GET USER (points + user)
router.get("/:email", async (req, res) => {
  try {
    const email = req.params.email;
    const user = await User.findOne({ email }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ rewardPoints: user.points, user });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// HISTORY
router.get("/history/:email", async (req, res) => {
  try {
    const email = req.params.email;
    const limit = parseInt(req.query.limit) || 50;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;
    const history = await Scan.find({ email }).sort({ createdAt: -1 }).skip(skip).limit(limit);
    const total = await Scan.countDocuments({ email });
    return res.json({ total, page, limit, history });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// LEADERBOARD
router.get("/leaderboard/top/:n", async (req, res) => {
  try {
    const n = parseInt(req.params.n) || 10;
    const top = await User.find().sort({ points: -1 }).limit(n).select("name email points badges");
    return res.json({ top });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// BADGES
router.get("/badges/:email", async (req, res) => {
  try {
    const email = req.params.email;
    const user = await User.findOne({ email }).select("badges points");
    if (!user) return res.status(404).json({ message: "User not found" });

    const badges = badgeThresholds.map(b => ({
      key: b.key,
      title: b.title,
      required: b.points,
      awarded: user.badges.includes(b.key)
    }));

    return res.json({ badges, points: user.points });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// DAILY
router.get("/daily/:email", async (req, res) => {
  try {
    const email = req.params.email;
    const user = await User.findOne({ email }).select("dailyPoints lastActiveDate points");
    if (!user) return res.status(404).json({ message: "User not found" });

    const dailyGoal = 50;
    return res.json({
      dailyPoints: user.dailyPoints || 0,
      lastActiveDate: user.lastActiveDate,
      dailyGoal,
      percent: Math.min(100, Math.round(((user.dailyPoints || 0) / dailyGoal) * 100))
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});


module.exports = router;
