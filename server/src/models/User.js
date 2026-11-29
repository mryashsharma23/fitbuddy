const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    category: {
      type: String,
      enum: ["school", "college", "office", "housewife", "other"],
      default: "other",
    },

    currentLevel: { type: Number, default: 0 },
    levelStreak: { type: Number, default: 0 },
    accuracySum: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: null },
    lastRestoreDate: { type: String, default: null },
    fitScore: { type: Number, default: 0 },
    badges: [{ id: String, earnedAt: String }],

    // fit profile (used for diet and workout plans) - PRIVATE, never expose publicly
    profile: {
      completed: { type: Boolean, default: false },
      age: Number,
      gender: { type: String, enum: ["male", "female", "other"] },
      heightCm: Number,
      weightKg: Number,
      goal: { type: String, enum: ["fat_loss", "muscle_gain", "stay_fit"] },
      activity: {
        type: String,
        enum: ["sedentary", "light", "moderate", "active"],
      },
      diet: { type: String, enum: ["veg", "egg", "nonveg"] },
      place: { type: String, enum: ["home", "gym"] },
      level: { type: String, enum: ["beginner", "intermediate", "advanced"] },
      daysPerWeek: Number,
      minutesPerDay: Number,
      health: {
        heartCondition: { type: Boolean, default: false },
        chestPain: { type: Boolean, default: false },
        dizziness: { type: Boolean, default: false },
        jointProblem: { type: Boolean, default: false },
        surgeryOrPregnancy: { type: Boolean, default: false },
      },
    },

    privacy: {
      score: {
        type: String,
        enum: ["public", "friends", "private"],
        default: "public",
      },
      chart: {
        type: String,
        enum: ["public", "friends", "private"],
        default: "public",
      },
      posts: {
        type: String,
        enum: ["public", "friends", "private"],
        default: "public",
      },
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model("User", userSchema);