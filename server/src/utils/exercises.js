// kind: "reps" | "time" | "minutes". tracked = FITBUDDY camera trainer exists for it
const POOLS = {
  home: {
    lower: [
      { id: "squat", name: "Bodyweight squat", kind: "reps", tracked: true },
      { id: "lunge", name: "Reverse lunge (each leg)", kind: "reps" },
      { id: "glute-bridge", name: "Glute bridge", kind: "reps" },
      { id: "wall-sit", name: "Wall sit", kind: "time" },
    ],
    push: [
      { id: "pushup", name: "Push-up (knees down if needed)", kind: "reps" },
      { id: "tricep-dip", name: "Chair tricep dip", kind: "reps" },
      { id: "pike-pushup", name: "Pike push-up", kind: "reps" },
    ],
    pull: [
      { id: "superman", name: "Superman hold", kind: "time" },
      { id: "bird-dog", name: "Bird-dog (each side)", kind: "reps" },
      { id: "snow-angel", name: "Reverse snow angel", kind: "reps" },
    ],
    core: [
      { id: "plank", name: "Plank", kind: "time" },
      { id: "bicycle-crunch", name: "Bicycle crunch", kind: "reps" },
      { id: "leg-raise", name: "Lying leg raise", kind: "reps" },
      { id: "mountain-climber", name: "Mountain climber", kind: "time" },
    ],
    cardio: [
      { id: "jumping-jack", name: "Jumping jacks", kind: "time" },
      { id: "high-knees", name: "High knees", kind: "time" },
      { id: "skater-hop", name: "Skater hops", kind: "time" },
      { id: "burpee", name: "Burpees (slow and controlled)", kind: "reps" },
    ],
  },
  gym: {
    lower: [
      {
        id: "squat",
        name: "Bodyweight squat (warm-up sets)",
        kind: "reps",
        tracked: true,
      },
      {
        id: "goblet-squat",
        name: "Goblet squat (light dumbbell)",
        kind: "reps",
      },
      { id: "leg-press", name: "Leg press", kind: "reps" },
      { id: "rdl", name: "Romanian deadlift (light)", kind: "reps" },
      { id: "walking-lunge", name: "Walking lunge", kind: "reps" },
    ],
    push: [
      { id: "db-bench", name: "Dumbbell bench press", kind: "reps" },
      { id: "shoulder-press", name: "Dumbbell shoulder press", kind: "reps" },
      { id: "pushdown", name: "Tricep pushdown", kind: "reps" },
      { id: "pushup", name: "Push-up", kind: "reps" },
    ],
    pull: [
      { id: "lat-pulldown", name: "Lat pulldown", kind: "reps" },
      { id: "seated-row", name: "Seated cable row", kind: "reps" },
      { id: "db-row", name: "One-arm dumbbell row", kind: "reps" },
      { id: "bicep-curl", name: "Dumbbell bicep curl", kind: "reps" },
    ],
    core: [
      { id: "plank", name: "Plank", kind: "time" },
      { id: "knee-raise", name: "Hanging or lying knee raise", kind: "reps" },
      { id: "russian-twist", name: "Russian twist", kind: "reps" },
    ],
    cardio: [
      {
        id: "treadmill",
        name: "Brisk walk or incline treadmill",
        kind: "minutes",
      },
      { id: "bike", name: "Stationary bike", kind: "minutes" },
      { id: "rower", name: "Rowing machine (easy pace)", kind: "minutes" },
    ],
  },
};

const YOGA = [
  {
    id: "desk",
    title: "Desk yoga",
    minutes: 7,
    poses: [
      "Neck rolls",
      "Shoulder shrugs and rolls",
      "Seated spinal twist",
      "Wrist and finger stretches",
      "Eye palming",
    ],
  },
  {
    id: "morning",
    title: "Morning energiser",
    minutes: 15,
    poses: [
      "Tadasana (mountain pose)",
      "Surya Namaskar x 3 rounds",
      "Bhujangasana (cobra)",
      "Balasana (child's pose)",
    ],
  },
  {
    id: "relax",
    title: "Evening relax",
    minutes: 15,
    poses: [
      "Marjaryasana-Bitilasana (cat-cow)",
      "Vrikshasana (tree pose)",
      "Paschimottanasana (seated forward bend)",
      "Viparita Karani (legs up the wall)",
      "Savasana (relaxation)",
    ],
  },
];

module.exports = { POOLS, YOGA };