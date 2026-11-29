require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");
const setupSocket = require("./socket");

const app = express();

app.use(helmet());
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());
app.use(cors({ origin: allowedOrigins }));

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", app: "FITBUDDY" }),
);
app.use("/api/auth", require("./routes/auth"));
app.use("/api/workouts", require("./routes/workouts"));
app.use("/api/stats", require("./routes/stats"));
app.use("/api/profile", require("./routes/profile"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/users", require("./routes/users"));

const server = http.createServer(app);
setupSocket(server, allowedOrigins);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });