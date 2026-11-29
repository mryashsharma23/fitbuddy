const { MEALS, DIET_ALLOWS } = require("./foods");
const { POOLS, YOGA } = require("./exercises");

const ACTIVITY = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};
const SPLIT = { breakfast: 0.25, lunch: 0.35, snack: 0.15, dinner: 0.25 };
const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const round = (n, step = 1) => Math.round(n / step) * step;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/* ---------------- DIET ---------------- */
function calcDiet(p) {
  const notes = [];
  const minor = p.age < 18;
  const bmi = p.weightKg / Math.pow(p.heightCm / 100, 2);
  const sexTerm = p.gender === "male" ? 5 : p.gender === "female" ? -161 : -78;
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + sexTerm; // Mifflin-St Jeor
  const tdee = bmr * ACTIVITY[p.activity];

  let goal = p.goal;
  if (minor && goal !== "stay_fit") {
    notes.push(
      "Under 18: FITBUDDY gives a healthy-growth plan, not weight loss or weight gain targets. Please talk to a parent and a doctor about body weight goals.",
    );
    goal = "stay_fit";
  }
  if (!minor && goal === "fat_loss" && bmi < 18.5) {
    notes.push(
      "Your BMI is below the healthy range, so FITBUDDY will not give a weight-loss plan. You got a maintenance plan. Please talk to a doctor if you want to change your weight.",
    );
    goal = "stay_fit";
  }

  const factor = { fat_loss: 0.85, muscle_gain: 1.1, stay_fit: 1 }[goal];
  let calories = tdee * factor;
  if (goal === "fat_loss") {
    const floor = p.gender === "male" ? 1500 : 1200;
    calories = Math.min(Math.max(calories, floor), tdee); // never above maintenance
  }
  calories = round(calories, 10);

  const perKg = minor
    ? 1.0
    : goal === "muscle_gain"
      ? 1.8
      : goal === "fat_loss"
        ? 1.6
        : 1.2;
  let protein = round(p.weightKg * perKg);
  protein = Math.min(protein, Math.round((calories * 0.35) / 4));
  const fat = round((calories * 0.25) / 9);
  const carbs = Math.max(0, round((calories - protein * 4 - fat * 9) / 4));

  // 7-day meal plan
  const allowed = DIET_ALLOWS[p.diet];
  const slots = Object.keys(SPLIT);
  const pools = {};
  slots.forEach(
    (s) => (pools[s] = MEALS[s].filter((m) => allowed.includes(m.type))),
  );

  const meals = DAYS.map((day, i) => {
    const items = slots.map((slot, s) => {
      const pool = pools[slot];
      const food = pool[(i + s) % pool.length];
      const portion =
        Math.round(clamp((calories * SPLIT[slot]) / food.kcal, 0.7, 1.5) * 4) /
        4;
      return {
        slot,
        name: food.name,
        portion,
        kcal: Math.round(food.kcal * portion),
        protein: Math.round(food.protein * portion),
      };
    });
    return {
      day,
      items,
      totalKcal: items.reduce((a, b) => a + b.kcal, 0),
      totalProtein: items.reduce((a, b) => a + b.protein, 0),
    };
  });

  return {
    notes,
    diet: {
      goalUsed: goal,
      bmi: Math.round(bmi * 10) / 10,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      calories,
      macros: { protein, carbs, fat },
      waterLitres: clamp(Math.round(p.weightKg * 0.033 * 10) / 10, 1.5, 4),
      meals,
      tips: [
        "Include a protein source in every meal (dal, paneer, curd, eggs, chicken, soya, sprouts).",
        "Drink water through the day, and limit sugary drinks and fried snacks.",
        "Portion shows how much of the listed serving to eat (1 = the serving written).",
        "Calories are estimates. Adjust slowly based on your energy and progress.",
      ],
    },
  };
}

/* ---------------- WORKOUT ---------------- */
const POSITIONS = {
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

const LAYOUTS = {
  3: [
    { title: "Full body A", groups: ["lower", "push", "core", "cardio"] },
    { title: "Full body B", groups: ["lower", "pull", "core", "cardio"] },
    { title: "Full body C", groups: ["lower", "push", "pull", "core"] },
  ],
  4: [
    { title: "Lower body + core", groups: ["lower", "core", "lower"] },
    { title: "Upper body", groups: ["push", "pull", "push", "core"] },
    { title: "Cardio + core", groups: ["cardio", "core", "cardio", "lower"] },
    { title: "Full body", groups: ["lower", "push", "pull", "core"] },
  ],
  5: [
    { title: "Lower body", groups: ["lower", "core", "lower"] },
    { title: "Push + core", groups: ["push", "core", "push"] },
    { title: "Cardio", groups: ["cardio", "core", "cardio"] },
    { title: "Pull + lower", groups: ["pull", "lower", "pull"] },
    { title: "Full body", groups: ["lower", "push", "pull", "core"] },
  ],
  6: [
    { title: "Lower body", groups: ["lower", "core", "lower"] },
    { title: "Push", groups: ["push", "core", "push"] },
    { title: "Pull + core", groups: ["pull", "core", "pull"] },
    { title: "Cardio", groups: ["cardio", "core", "cardio"] },
    { title: "Lower body 2", groups: ["lower", "cardio", "lower"] },
    { title: "Full body", groups: ["lower", "push", "pull", "core"] },
  ],
};

function pickExercises(groups, pool, count, offset) {
  const used = {};
  const out = [];
  for (let g = 0; out.length < count && g < count * 4; g++) {
    const grp = groups[g % groups.length];
    const list = pool[grp];
    const idx = used[grp] || 0;
    used[grp] = idx + 1;
    const ex = list[(idx + offset) % list.length];
    if (!out.some((e) => e.id === ex.id)) out.push(ex);
  }
  return out;
}

function prescribe(ex, level, goal, place) {
  const sets = level === "beginner" ? 2 : level === "intermediate" ? 3 : 4;
  if (ex.kind === "time") {
    const sec = level === "beginner" ? 20 : level === "intermediate" ? 30 : 45;
    return `${sets} x ${sec} sec`;
  }
  if (ex.kind === "minutes") {
    const min =
      (level === "beginner" ? 8 : level === "intermediate" ? 10 : 12) +
      (goal === "fat_loss" ? 2 : 0);
    return `${min} min`;
  }
  let reps = level === "beginner" ? 10 : level === "intermediate" ? 12 : 15;
  if (place === "gym" && goal === "muscle_gain") reps = 10;
  return `${sets} x ${reps}`;
}

function calcWorkout(p, level, goal) {
  const days = clamp(Math.round(p.daysPerWeek), 3, 6);
  const count = clamp(Math.floor((p.minutesPerDay - 10) / 6), 3, 7);
  const pool = POOLS[p.place];
  const positions = POSITIONS[days];
  const layout = LAYOUTS[days];

  const week = DAYS.map((day, i) => {
    const slot = positions.indexOf(i);
    if (slot === -1) {
      if (i === 6)
        return {
          day,
          type: "rest",
          title: "Full rest",
          minutes: 0,
          exercises: [],
          note: "Sleep well and walk a little if you feel like it.",
        };
      return {
        day,
        type: "yoga",
        title: "Active rest: light yoga",
        minutes: 15,
        exercises: [],
        note: "Do a yoga routine from the Yoga tab. Keep it gentle.",
      };
    }
    const d = layout[slot];
    const exercises = pickExercises(d.groups, pool, count, slot).map((ex) => ({
      id: ex.id,
      name: ex.name,
      prescription: prescribe(ex, level, goal, p.place),
      tracked: !!ex.tracked,
    }));
    return {
      day,
      type: "workout",
      title: d.title,
      minutes: p.minutesPerDay,
      warmup: "5 min: march on the spot, arm circles, hip circles, leg swings",
      exercises,
      cooldown:
        "5 min stretching: hamstrings, quads, chest, shoulders. Rest 30 to 60 seconds between sets.",
    };
  });

  const yoga = [...YOGA].sort((a, b) =>
    p.category === "office"
      ? (a.id === "desk" ? -1 : 0) - (b.id === "desk" ? -1 : 0)
      : (a.id === "desk" ? 1 : 0) - (b.id === "desk" ? 1 : 0),
  );

  const tipsByCategory = {
    school:
      "Mix these workouts with outdoor play and sports. Sleep 8 to 10 hours.",
    college:
      "Fix one regular time slot (even 20 minutes) so the habit survives exam weeks.",
    office:
      "Stand up and stretch every 45 to 60 minutes. Use the desk yoga routine at work.",
    housewife:
      "Pick a time slot that suits your day. Even a short session counts toward your streak.",
    other:
      "Consistency beats intensity. Show up daily, even for a short session.",
  };

  return {
    level,
    goal,
    daysPerWeek: days,
    week,
    yoga,
    tip: tipsByCategory[p.category] || tipsByCategory.other,
  };
}

/* ---------------- MAIN ---------------- */
function buildPlans(p) {
  const needsDoctor = Object.values(p.health || {}).some(Boolean);
  const { diet, notes } = calcDiet(p);
  const level = needsDoctor ? "beginner" : p.level;
  const workout = calcWorkout(p, level, diet.goalUsed);

  const all = [...notes];
  if (needsDoctor) {
    all.unshift(
      "You answered YES to a health question. Please talk to a doctor before starting. Your workout plan uses beginner intensity.",
    );
  }
  if (p.age < 18) {
    all.push(
      "Under 18: use light weights, focus on correct form, and never train to exhaustion.",
    );
  }
  all.push(
    "FITBUDDY gives general guidance, not medical advice. Stop and rest if you feel pain, dizziness or breathlessness.",
  );

  return { safety: { needsDoctor, notes: all }, diet, workout };
}

module.exports = { buildPlans };