const { recordDay, getStreakStatus } = require("../src/utils/streak");
const { LEVEL_NAMES } = require("../src/utils/levels");

const user = {
  currentLevel: 0,
  levelStreak: 0,
  accuracySum: 0,
  currentStreak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  lastRestoreDate: null,
  badges: [],
};

const addDays = (d, n) => {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

let day = "2026-01-01";
const show = (label) =>
  console.log(
    label.padEnd(30),
    "| level:",
    LEVEL_NAMES[user.currentLevel],
    "| levelStreak:",
    user.levelStreak,
    "| streak:",
    user.currentStreak,
    "| best:",
    user.bestStreak,
  );

for (let i = 1; i <= 30; i++) {
  const r = recordDay(user, { date: day, minutes: 25, accuracy: 70 });
  if (r === "level_up") console.log("Day", i, "->", r);
  day = addDays(day, 1);
}
show("After 30 days");

for (let i = 1; i <= 45; i++) {
  recordDay(user, { date: day, minutes: 25, accuracy: 75 });
  day = addDays(day, 1);
}
show("Day 75");

day = addDays(day, 5); // miss 5 days
console.log("Status after 5 missed days:", getStreakStatus(user, day));
console.log(
  "Workout result:",
  recordDay(user, { date: day, minutes: 25, accuracy: 75 }),
);
show("After restart");

day = addDays(day, 3); // miss 2 days -> frozen
console.log("Status after 2 missed days:", getStreakStatus(user, day));
console.log(
  "25 min workout:",
  recordDay(user, { date: day, minutes: 25, accuracy: 75 }),
);
console.log(
  "30 min workout:",
  recordDay(user, { date: day, minutes: 30, accuracy: 75 }),
);
show("After restore");
console.log("Badges:", user.badges.map((b) => b.id).join(", "));