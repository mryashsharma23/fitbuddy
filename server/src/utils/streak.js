const { LEVEL_NAMES, STAGES } = require("./levels");
const { GOAL_MINUTES, RESTORE_MINUTES } = require("./config");

const STREAK_BADGES = [7, 30, 60, 100, 365];

const dayDiff = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

function addBadge(user, id, date) {
  if (!user.badges.some((b) => b.id === id))
    user.badges.push({ id, earnedAt: date });
}

function resetStreak(user) {
  user.bestStreak = Math.max(user.bestStreak || 0, user.currentStreak || 0);
  user.currentStreak = 0;
  user.levelStreak = 0;
  user.accuracySum = 0;
  // currentLevel is NOT changed: an earned level is never lost
}

// "new" | "active" | "frozen" | "broken"
function getStreakStatus(user, today) {
  if (!user.lastActiveDate) return "new";
  const missed = dayDiff(user.lastActiveDate, today) - 1;
  if (missed <= 0) return "active";
  if (missed <= 3) return "frozen";
  return "broken";
}

// minutes = TOTAL minutes today, accuracy = average accuracy today (0..100)
function recordDay(user, { date, minutes, accuracy }) {
  if (minutes < GOAL_MINUTES) return "not_enough_minutes";
  if (user.lastActiveDate === date) return "already_counted";

  let result = "counted";
  const status = getStreakStatus(user, date);

  if (status === "broken") {
    resetStreak(user);
    result = "streak_reset";
  }

  if (status === "frozen") {
    if (minutes < RESTORE_MINUTES) return "restore_needed";
    const cooldownOk =
      !user.lastRestoreDate || dayDiff(user.lastRestoreDate, date) >= 30;
    if (cooldownOk) {
      user.lastRestoreDate = date;
      result = "restored";
      addBadge(user, "restored-streak", date);
    } else {
      resetStreak(user);
      result = "streak_reset";
    }
  }

  user.currentStreak += 1;
  user.levelStreak += 1;
  user.accuracySum += accuracy;
  user.lastActiveDate = date;
  user.bestStreak = Math.max(user.bestStreak || 0, user.currentStreak);

  if (STREAK_BADGES.includes(user.currentStreak)) {
    addBadge(user, `streak-${user.currentStreak}`, date);
  }

  const stage = STAGES[user.currentLevel];
  if (stage && user.levelStreak >= stage.streakDays) {
    const avgAccuracy = user.accuracySum / user.levelStreak;
    if (avgAccuracy >= stage.minAccuracy) {
      user.currentLevel += 1;
      user.levelStreak = 0;
      user.accuracySum = 0;
      addBadge(
        user,
        `level-${LEVEL_NAMES[user.currentLevel].toLowerCase()}`,
        date,
      );
      result = "level_up";
    }
  }

  return result;
}

module.exports = { recordDay, getStreakStatus, dayDiff };