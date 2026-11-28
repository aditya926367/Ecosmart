require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();

// Middlewares
app.use(cors());
app.use(bodyParser.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.error("MongoDB Error:", err));

// Base route
app.get("/", (req, res) => {
  res.send("EcoSmart Backend Running 🚀");
});

// Routes
app.use("/users", require("./routes/userRoutes"));
app.use("/stats", require("./routes/statsRoutes"));
app.use("/route", require("./routes/routeRoutes"));
app.use("/scan", require("./routes/scanRoutes"));

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});