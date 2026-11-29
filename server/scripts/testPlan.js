const { buildPlans } = require("../src/utils/planner");

const base = {
  category: "office",
  age: 22,
  gender: "male",
  heightCm: 175,
  weightKg: 80,
  goal: "fat_loss",
  activity: "light",
  diet: "veg",
  place: "home",
  level: "beginner",
  daysPerWeek: 4,
  minutesPerDay: 30,
  health: {},
};

const show = (label, p) => {
  const r = buildPlans(p);
  console.log(
    label.padEnd(24),
    "| goal:",
    r.diet.goalUsed.padEnd(11),
    "| kcal:",
    r.diet.calories,
    "| P/C/F:",
    r.diet.macros.protein,
    r.diet.macros.carbs,
    r.diet.macros.fat,
    "| BMI:",
    r.diet.bmi,
    "| notes:",
    r.safety.notes.length,
  );
};

show("Adult male, fat loss", base);
show("Age 16 wants fat loss", { ...base, age: 16 });
show("Low BMI wants fat loss", { ...base, weightKg: 50 });
show("Woman 35, stay fit", {
  ...base,
  category: "housewife",
  gender: "female",
  weightKg: 60,
  heightCm: 160,
  goal: "stay_fit",
  age: 35,
});
show("Health flag = yes", { ...base, health: { chestPain: true } });

console.log(
  "\nMonday meals:",
  JSON.stringify(buildPlans(base).diet.meals[0], null, 2),
);
console.log(
  "\nMonday workout:",
  JSON.stringify(buildPlans(base).workout.week[0], null, 2),
);