const router = require("express").Router();
const auth = require("../middleware/auth");

const GENDERS = ["male", "female", "other"];
const GOALS = ["fat_loss", "muscle_gain", "stay_fit"];
const ACTIVITIES = ["sedentary", "light", "moderate", "active"];
const DIETS = ["veg", "egg", "nonveg"];
const PLACES = ["home", "gym"];
const LEVELS = ["beginner", "intermediate", "advanced"];
const CATEGORIES = ["school", "college", "office", "housewife", "other"];

router.get("/", auth, (req, res) => {
  const u = req.user.toObject();
  res.json({ profile: u.profile, category: u.category });
});

router.put("/", auth, async (req, res) => {
  try {
    const b = req.body;
    const age = Math.round(Number(b.age));
    const heightCm = Number(b.heightCm);
    const weightKg = Number(b.weightKg);
    const daysPerWeek = Math.round(Number(b.daysPerWeek));
    const minutesPerDay = Math.round(Number(b.minutesPerDay));

    const bad = (msg) => res.status(400).json({ message: msg });
    if (!(age >= 10 && age <= 90)) return bad("Age must be between 10 and 90");
    if (!(heightCm >= 100 && heightCm <= 230))
      return bad("Height must be between 100 and 230 cm");
    if (!(weightKg >= 25 && weightKg <= 250))
      return bad("Weight must be between 25 and 250 kg");
    if (!(daysPerWeek >= 3 && daysPerWeek <= 6))
      return bad("Workout days must be between 3 and 6");
    if (!(minutesPerDay >= 20 && minutesPerDay <= 90))
      return bad("Minutes per day must be between 20 and 90");
    if (!GENDERS.includes(b.gender)) return bad("Choose a gender option");
    if (!GOALS.includes(b.goal)) return bad("Choose a goal");
    if (!ACTIVITIES.includes(b.activity))
      return bad("Choose an activity level");
    if (!DIETS.includes(b.diet)) return bad("Choose a diet type");
    if (!PLACES.includes(b.place)) return bad("Choose home or gym");
    if (!LEVELS.includes(b.level)) return bad("Choose a fitness level");

    const h = b.health || {};
    req.user.profile = {
      completed: true,
      age,
      gender: b.gender,
      heightCm,
      weightKg,
      goal: b.goal,
      activity: b.activity,
      diet: b.diet,
      place: b.place,
      level: b.level,
      daysPerWeek,
      minutesPerDay,
      health: {
        heartCondition: !!h.heartCondition,
        chestPain: !!h.chestPain,
        dizziness: !!h.dizziness,
        jointProblem: !!h.jointProblem,
        surgeryOrPregnancy: !!h.surgeryOrPregnancy,
      },
    };
    if (CATEGORIES.includes(b.category)) req.user.category = b.category;

    await req.user.save();
    res.json({ message: "Profile saved" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;