const mongoose = require("mongoose");

const workoutSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD (app timezone)
    exercise: { type: String, default: "squat" },
    seconds: { type: Number, required: true }, // active exercise time
    reps: { type: Number, default: 0 },
    accuracy: { type: Number, required: true }, // 0..100
  },
  { timestamps: true },
);

workoutSessionSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model("WorkoutSession", workoutSessionSchema);