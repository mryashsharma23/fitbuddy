const WorkoutSession = require("../models/Workoutsession");
const { LEVEL_NAMES, STAGES } = require("./levels");
const { getStreakStatus, dayDiff } = require("./streak");
const { todayStr, shiftDate } = require("./date");
const { GOAL_MINUTES, RESTORE_MINUTES } = require("./config");

async function getTodayTotals(userId, date) {
  const agg = await WorkoutSession.aggregate([
    { $match: { user: userId, date } },
    {
      $group: {
        _id: null,
        seconds: { $sum: "$seconds" },
        weighted: { $sum: { $multiply: ["$accuracy", "$seconds"] } },
      },
    },
  ]);
  const seconds = agg[0]?.seconds || 0;
  const accuracy = seconds ? agg[0].weighted / seconds : 0;
  return { seconds, accuracy };
}

async function buildStats(user) {
  const today = todayStr();
  const status = getStreakStatus(user, today);
  const missed = user.lastActiveDate
    ? dayDiff(user.lastActiveDate, today) - 1
    : 0;
  const broken = status === "broken";

  const currentStreak = broken ? 0 : user.currentStreak;
  const levelStreak = broken ? 0 : user.levelStreak;
  const accSum = broken ? 0 : user.accuracySum;
  const stage = STAGES[user.currentLevel] || null;

  const totals = await getTodayTotals(user._id, today);

  // last 7 days (minutes per day)
  const from = shiftDate(today, -6);
  const rows = await WorkoutSession.aggregate([
    { $match: { user: user._id, date: { $gte: from, $lte: today } } },
    { $group: { _id: "$date", seconds: { $sum: "$seconds" } } },
  ]);
  const byDate = Object.fromEntries(rows.map((r) => [r._id, r.seconds]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(from, i);
    return { date, minutes: Math.round(((byDate[date] || 0) / 60) * 10) / 10 };
  });

  return {
    name: user.name,
    level: user.currentLevel,
    levelName: LEVEL_NAMES[user.currentLevel],
    nextLevelName: stage ? stage.to : null,
    streak: {
      current: currentStreak,
      best: Math.max(user.bestStreak || 0, currentStreak),
      status, // new | active | frozen | broken
      daysLeftToRestore: status === "frozen" ? 4 - missed : 0,
      todayDone: user.lastActiveDate === today,
    },
    levelProgress: stage
      ? {
          streakDays: levelStreak,
          requiredDays: stage.streakDays,
          avgAccuracy: levelStreak ? Math.round(accSum / levelStreak) : 0,
          requiredAccuracy: stage.minAccuracy,
        }
      : null,
    fitScore: user.fitScore,
    badges: user.badges,
    today: {
      minutes: Math.round((totals.seconds / 60) * 10) / 10,
      accuracy: Math.round(totals.accuracy),
      goalMinutes: GOAL_MINUTES,
      restoreMinutes: RESTORE_MINUTES,
    },
    week,
  };
}

module.exports = { buildStats, getTodayTotals };
