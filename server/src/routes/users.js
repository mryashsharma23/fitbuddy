const router = require("express").Router();
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const User = require("../models/User");
const WorkoutSession = require("../models/WorkoutSession");
const { LEVEL_NAMES } = require("../utils/levels");
const { canSee } = require("../utils/privacy");
const { todayStr, shiftDate } = require("../utils/date");
const { getStreakStatus } = require("../utils/streak");
const { GOAL_MINUTES } = require("../utils/config");

const PRIVACY_VALUES = ["public", "friends", "private"];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// search people by name
router.get("/search", auth, async (req, res) => {
  try {
    const q = String(req.query.q || "")
      .trim()
      .slice(0, 40);
    if (q.length < 2) return res.json({ users: [] });
    const users = await User.find({
      name: new RegExp(escapeRegex(q), "i"),
      _id: { $ne: req.user._id },
    })
      .select("name category currentLevel")
      .limit(20);
    res.json({
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        category: u.category,
        levelName: LEVEL_NAMES[u.currentLevel],
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// change my privacy settings
router.put("/me/privacy", auth, async (req, res) => {
  try {
    for (const key of ["score", "chart", "posts"]) {
      const value = req.body[key];
      if (value === undefined) continue;
      if (!PRIVACY_VALUES.includes(value)) {
        return res.status(400).json({ message: "Invalid privacy value" });
      }
      req.user.privacy[key] = value;
    }
    await req.user.save();
    res.json({ privacy: req.user.toObject().privacy });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// public profile (respects privacy). Never returns email or the private fit profile.
router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "User not found" });
    }
    const owner = await User.findById(req.params.id);
    if (!owner) return res.status(404).json({ message: "User not found" });

    const viewer = req.user;
    const isMe = owner._id.equals(viewer._id);
    const showScore = await canSee(owner.privacy.score, viewer, owner);
    const showChart = await canSee(owner.privacy.chart, viewer, owner);

    const broken = getStreakStatus(owner, todayStr()) === "broken";
    const streakNow = broken ? 0 : owner.currentStreak;

    res.json({
      id: owner._id,
      name: owner.name,
      category: owner.category,
      level: owner.currentLevel,
      levelName: LEVEL_NAMES[owner.currentLevel],
      streak: {
        current: streakNow,
        best: Math.max(owner.bestStreak || 0, streakNow),
      },
      badges: owner.badges.map((b) => ({ id: b.id, earnedAt: b.earnedAt })),
      memberSince: owner.createdAt,
      isMe,
      fitScore: showScore ? owner.fitScore : null,
      canSeeScore: showScore,
      canSeeChart: showChart,
      privacy: isMe ? owner.toObject().privacy : undefined,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// progress chart data (respects privacy)
router.get("/:id/chart", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "User not found" });
    }
    const owner = await User.findById(req.params.id);
    if (!owner) return res.status(404).json({ message: "User not found" });

    if (!(await canSee(owner.privacy.chart, req.user, owner))) {
      return res
        .status(403)
        .json({
          message: "This user keeps their progress private",
          code: "PRIVATE",
        });
    }

    const requested = Number(req.query.days);
    const days = [7, 30, 90].includes(requested) ? requested : 30;
    const today = todayStr();
    const from = shiftDate(today, -(days - 1));

    const rows = await WorkoutSession.aggregate([
      { $match: { user: owner._id, date: { $gte: from, $lte: today } } },
      {
        $group: {
          _id: "$date",
          seconds: { $sum: "$seconds" },
          weighted: { $sum: { $multiply: ["$accuracy", "$seconds"] } },
        },
      },
    ]);
    const byDate = Object.fromEntries(rows.map((r) => [r._id, r]));

    let totalSeconds = 0;
    let totalWeighted = 0;
    const series = Array.from({ length: days }, (_, i) => {
      const date = shiftDate(from, i);
      const r = byDate[date];
      if (!r) return { date, minutes: 0, accuracy: null };
      totalSeconds += r.seconds;
      totalWeighted += r.weighted;
      return {
        date,
        minutes: Math.round((r.seconds / 60) * 10) / 10,
        accuracy: Math.round(r.weighted / r.seconds),
      };
    });

    res.json({
      days,
      goalMinutes: GOAL_MINUTES,
      series,
      summary: {
        activeDays: rows.length,
        totalMinutes: Math.round(totalSeconds / 60),
        avgAccuracy: totalSeconds
          ? Math.round(totalWeighted / totalSeconds)
          : 0,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;