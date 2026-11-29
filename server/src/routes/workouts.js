const router = require("express").Router();
const auth = require("../middleware/auth");
const WorkoutSession = require("../models/Workoutsession");
const { recordDay } = require("../utils/streak");
const { todayStr } = require("../utils/date");
const { buildStats, getTodayTotals } = require("../utils/stats");

const DAY_BONUS = 50;
const LEVEL_UP_BONUS = 200;
const DAY_COUNTED = ["counted", "restored", "streak_reset", "level_up"];

router.post("/", auth, async (req, res) => {
  try {
    const exercise = String(req.body.exercise || "squat").slice(0, 30);
    const seconds = Math.min(Math.round(Number(req.body.seconds)), 3600);
    const reps = Math.max(0, Math.round(Number(req.body.reps) || 0));
    const accuracy = Number(req.body.accuracy);

    if (!Number.isFinite(seconds) || seconds < 20) {
      return res.status(400).json({
        message: "Workout too short to save (minimum 20 seconds of exercise)",
      });
    }
    if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
      return res.status(400).json({ message: "Invalid accuracy" });
    }

    const user = req.user;
    const date = todayStr();

    await WorkoutSession.create({
      user: user._id,
      date,
      exercise,
      seconds,
      reps,
      accuracy: Math.round(accuracy),
    });

    // today's total across all sessions
    const totals = await getTodayTotals(user._id, date);
    const result = recordDay(user, {
      date,
      minutes: totals.seconds / 60,
      accuracy: totals.accuracy,
    });

    let points = Math.round((seconds / 60) * (accuracy / 100) * 10);
    if (DAY_COUNTED.includes(result)) points += DAY_BONUS;
    if (result === "level_up") points += LEVEL_UP_BONUS;
    user.fitScore += points;

    await user.save();

    res.status(201).json({ result, points, stats: await buildStats(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
