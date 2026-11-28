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

    // streak + level system (used from Step 3)
    currentLevel: { type: Number, default: 0 }, // 0 Newcomer ... 5 Legendary
    levelStreak: { type: Number, default: 0 },
    accuracySum: { type: Number, default: 0 },
    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: null }, // "YYYY-MM-DD"
    lastRestoreDate: { type: String, default: null },
    fitScore: { type: Number, default: 0 },
    badges: [{ id: String, earnedAt: String }],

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