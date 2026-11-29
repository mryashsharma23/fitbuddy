const LEVEL_NAMES = [
  "Newcomer",
  "Beginner",
  "Intermediate",
  "Advance",
  "Pro",
  "Legendary",
];

// STAGES[currentLevel] = what the user must finish to reach the NEXT level
const STAGES = [
  { to: "Beginner", streakDays: 30, minAccuracy: 60 },
  { to: "Intermediate", streakDays: 60, minAccuracy: 70 },
  { to: "Advance", streakDays: 120, minAccuracy: 80 },
  { to: "Pro", streakDays: 150, minAccuracy: 90 },
  { to: "Legendary", streakDays: 365, minAccuracy: 95 },
];

module.exports = { LEVEL_NAMES, STAGES };