// backend/scripts/migrateUsers.js
const mongoose = require("mongoose");
const User = require("../models/User");

async function migrate() {
  await mongoose.connect("mongodb://localhost:27017/ecosmart");
  const users = await User.find();
  for (const u of users) {
    if (u.dailyPoints === undefined) u.dailyPoints = 0;
    if (!u.lastActiveDate) u.lastActiveDate = null;
    if (!u.badges) u.badges = [];
    await u.save();
    console.log("Migrated", u.email);
  }
  mongoose.disconnect();
}
migrate().catch(console.error);
